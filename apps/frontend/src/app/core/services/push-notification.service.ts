import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PushPublicConfig, PushStats } from '../models/anuncio.models';
import { PwaService } from './pwa.service';

export type PushSubscriptionStatus =
  | 'unsupported'
  | 'ios-needs-pwa'
  | 'dev-disabled'
  | 'prompt'
  | 'subscribed'
  | 'denied'
  | 'busy';

@Injectable({
  providedIn: 'root',
})
export class PushNotificationService {
  private readonly swPush = inject(SwPush, { optional: true });
  private readonly http = inject(HttpClient, { optional: true });
  private readonly pwaService = inject(PwaService);
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly baseUrl = `${environment.apiUrl}/push`;

  private currentSubscription: PushSubscription | null = null;
  private initialized = false;

  readonly status = signal<PushSubscriptionStatus>('unsupported');
  readonly errorMessage = signal<string | null>(null);
  readonly isSubscribed = computed(() => this.status() === 'subscribed');

  constructor() {
    this.init();
  }

  init(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    if (typeof window === 'undefined') {
      this.status.set('unsupported');
      return;
    }

    if (this.pwaService.isIosManualInstall()) {
      this.status.set('ios-needs-pwa');
      return;
    }

    const hasBrowserPush =
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;

    if (!hasBrowserPush) {
      this.status.set('unsupported');
      return;
    }

    if (!this.swPush?.isEnabled) {
      this.status.set('dev-disabled');
      return;
    }

    if (Notification.permission === 'denied') {
      this.status.set('denied');
    } else {
      this.status.set('prompt');
    }

    this.swPush.subscription
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((sub) => {
        this.currentSubscription = sub;
        if (sub) {
          this.status.set('subscribed');
          return;
        }
        if (Notification.permission === 'denied') {
          this.status.set('denied');
        } else if (this.status() !== 'busy') {
          this.status.set('prompt');
        }
      });

    this.swPush.pushSubscriptionChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((change) => {
        void this.syncSubscriptionChange(change.oldSubscription, change.newSubscription);
      });

    this.swPush.notificationClicks
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        const data = event.notification?.data as { anuncioId?: unknown; url?: unknown } | undefined;
        const anuncioId = typeof data?.anuncioId === 'string' ? data.anuncioId : null;
        if (anuncioId) {
          void this.router?.navigate(['/'], { queryParams: { anuncio: anuncioId } });
          return;
        }
        if (typeof data?.url === 'string' && data.url.startsWith('/')) {
          void this.router?.navigateByUrl(data.url);
        }
      });
  }

  async subscribe(): Promise<boolean> {
    this.errorMessage.set(null);

    if (!this.swPush?.isEnabled || !this.http) {
      this.errorMessage.set(
        'Las notificaciones Push requieren el Service Worker activo en producción.',
      );
      return false;
    }

    this.status.set('busy');

    try {
      const config = await firstValueFrom(
        this.http.get<PushPublicConfig>(`${this.baseUrl}/vapid-public-key`),
      );

      if (!config.enabled || !config.publicKey) {
        this.status.set('prompt');
        this.errorMessage.set('El servidor aún no tiene habilitadas las claves de notificación.');
        return false;
      }

      const sub = await this.swPush.requestSubscription({
        serverPublicKey: config.publicKey,
      });

      const payload = this.serializeSubscription(sub);
      if (!payload) {
        this.status.set('prompt');
        this.errorMessage.set('No se pudieron leer las credenciales Push del navegador.');
        return false;
      }

      await firstValueFrom(this.http.post(`${this.baseUrl}/subscribe`, payload));
      this.currentSubscription = sub;
      this.status.set('subscribed');
      return true;
    } catch {
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
        this.status.set('denied');
        this.errorMessage.set(
          'Permiso bloqueado en el navegador. Habilitalo desde el candado de la barra de direcciones.',
        );
      } else {
        this.status.set('prompt');
        this.errorMessage.set('No pudimos activar las notificaciones en este dispositivo.');
      }
      return false;
    }
  }

  async unsubscribe(): Promise<boolean> {
    this.errorMessage.set(null);
    const activeSub = this.currentSubscription;
    this.status.set('busy');

    try {
      if (activeSub?.endpoint && this.http) {
        await firstValueFrom(
          this.http.post(`${this.baseUrl}/unsubscribe`, { endpoint: activeSub.endpoint }),
        );
      }

      if (this.swPush?.isEnabled && activeSub) {
        await this.swPush.unsubscribe();
      }

      this.currentSubscription = null;
      this.status.set(
        typeof Notification !== 'undefined' && Notification.permission === 'denied'
          ? 'denied'
          : 'prompt',
      );
      return true;
    } catch {
      this.status.set(this.currentSubscription ? 'subscribed' : 'prompt');
      this.errorMessage.set('No se pudo desactivar la suscripción en este momento.');
      return false;
    }
  }

  getAdminStats(): Observable<PushStats> {
    if (!this.http) {
      throw new Error('HttpClient no está disponible.');
    }
    return this.http.get<PushStats>(`${this.baseUrl}/stats`);
  }

  private async syncSubscriptionChange(
    oldSub: PushSubscription | null,
    newSub: PushSubscription | null,
  ): Promise<void> {
    if (!this.http) {
      return;
    }
    try {
      if (oldSub?.endpoint && oldSub.endpoint !== newSub?.endpoint) {
        await firstValueFrom(
          this.http.post(`${this.baseUrl}/unsubscribe`, { endpoint: oldSub.endpoint }),
        );
      }
      if (newSub) {
        const serialized = this.serializeSubscription(newSub);
        if (serialized) {
          await firstValueFrom(this.http.post(`${this.baseUrl}/subscribe`, serialized));
          this.currentSubscription = newSub;
          this.status.set('subscribed');
        }
      } else {
        this.currentSubscription = null;
        this.status.set('prompt');
      }
    } catch {
      // Silencioso en background para no interrumpir la navegación
    }
  }

  private serializeSubscription(sub: PushSubscription): {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  } | null {
    const json = typeof sub.toJSON === 'function' ? sub.toJSON() : null;
    const endpoint = json?.endpoint ?? sub.endpoint;
    const p256dh = json?.keys?.['p256dh'];
    const auth = json?.keys?.['auth'];
    if (!endpoint || !p256dh || !auth) {
      return null;
    }
    return {
      endpoint,
      keys: { p256dh, auth },
    };
  }
}
