import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

@Injectable({
  providedIn: 'root',
})
export class PwaService {
  private readonly swUpdate = inject(SwUpdate, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  readonly canInstall = signal(false);
  readonly isInstalled = signal(false);
  readonly updateAvailable = signal(false);
  readonly isIosManualInstall = signal(false);

  constructor() {
    if (typeof window !== 'undefined') {
      this.detectInstalledState();
      this.listenInstallEvents();
    }

    if (this.swUpdate?.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((ev: VersionEvent) => {
          if (ev.type === 'VERSION_READY') {
            this.updateAvailable.set(true);
          }
        });
    }
  }

  private detectInstalledState(): void {
    const standaloneMatch =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = Boolean((navigator as { standalone?: boolean }).standalone);
    const installed = standaloneMatch || iosStandalone;
    this.isInstalled.set(installed);

    const ua = navigator.userAgent || '';
    const isIos = /iphone|ipad|ipod/i.test(ua);
    this.isIosManualInstall.set(isIos && !installed);
  }

  private listenInstallEvents(): void {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.canInstall.set(true);
    };

    const onAppInstalled = () => {
      this.deferredPrompt = null;
      this.canInstall.set(false);
      this.isInstalled.set(true);
      this.isIosManualInstall.set(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    });
  }

  async promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!this.deferredPrompt) return 'unavailable';
    const promptEv = this.deferredPrompt;
    await promptEv.prompt();
    const choice = await promptEv.userChoice;
    this.deferredPrompt = null;
    this.canInstall.set(false);
    if (choice.outcome === 'accepted') {
      this.isInstalled.set(true);
    }
    return choice.outcome;
  }

  async applyUpdate(): Promise<void> {
    if (this.swUpdate?.isEnabled) {
      await this.swUpdate.activateUpdate();
    }
    if (typeof document !== 'undefined') {
      document.location.reload();
    }
  }
}
