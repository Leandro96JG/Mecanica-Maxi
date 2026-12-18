import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import { PrismaService } from '../prisma/prisma.service';
import { SubscribePushDto } from './dto/push.dto';
import { assertSafePushEndpoint } from './utils/push-endpoint.validator';

export interface PushBroadcastSummary {
  enviados: number;
  fallidos: number;
  desactivados: number;
  totalDestinatarios: number;
}

export interface BroadcastAnuncioInput {
  id: string;
  titulo: string;
  mensaje: string;
}

const PUSH_BATCH_CONCURRENCY = 15;
const PUSH_TTL_SECONDS = 86400;
const PUSH_TIMEOUT_MS = 8000;

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private configured = false;
  private publicKey: string | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const cleanEnv = (val?: string): string =>
      (val ?? '').trim().replace(/^['"]|['"]$/g, '').trim();

    const publicKey = cleanEnv(this.configService.get<string>('VAPID_PUBLIC_KEY'));
    const privateKey = cleanEnv(this.configService.get<string>('VAPID_PRIVATE_KEY'));
    const subject =
      cleanEnv(this.configService.get<string>('VAPID_SUBJECT')) ||
      'mailto:maxi@mecanicagordillo.com';

    if (!publicKey || !privateKey) {
      this.logger.warn(
        'VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY no están configuradas. El envío Web Push quedará deshabilitado.',
      );
      return;
    }

    if (subject.toLowerCase().includes('localhost')) {
      this.logger.warn(
        'VAPID_SUBJECT apunta a localhost (rechazado por Apple Push Service). El envío Web Push quedará deshabilitado.',
      );
      return;
    }

    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      this.publicKey = publicKey;
      this.configured = true;
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Error desconocido';
      this.logger.warn(`Claves VAPID inválidas; Web Push deshabilitado (${reason}).`);
    }
  }

  isConfigured(): boolean {
    return this.configured;
  }

  getPublicConfig(): { enabled: boolean; publicKey: string | null } {
    return {
      enabled: this.configured,
      publicKey: this.configured ? this.publicKey : null,
    };
  }

  async subscribe(
    dto: SubscribePushDto,
    userAgent?: string,
  ): Promise<{ subscribed: boolean }> {
    const safeEndpoint = assertSafePushEndpoint(dto.endpoint);
    const p256dh = dto.keys.p256dh.trim();
    const auth = dto.keys.auth.trim();
    const cleanUserAgent = userAgent?.trim().slice(0, 300) || null;

    await this.prisma.pushSuscripcion.upsert({
      where: { endpoint: safeEndpoint },
      create: {
        endpoint: safeEndpoint,
        p256dh,
        auth,
        userAgent: cleanUserAgent,
        activa: true,
      },
      update: {
        p256dh,
        auth,
        userAgent: cleanUserAgent,
        activa: true,
        lastErrorAt: null,
      },
    });

    return { subscribed: true };
  }

  async unsubscribe(endpoint: string): Promise<{ unsubscribed: boolean }> {
    const trimmed = endpoint.trim();
    if (!trimmed) {
      return { unsubscribed: true };
    }

    await this.prisma.pushSuscripcion.updateMany({
      where: { endpoint: trimmed },
      data: { activa: false },
    });

    return { unsubscribed: true };
  }

  async getStats(): Promise<{
    configured: boolean;
    activeSubscribers: number;
    totalSubscribers: number;
  }> {
    const [activeSubscribers, totalSubscribers] = await Promise.all([
      this.prisma.pushSuscripcion.count({ where: { activa: true } }),
      this.prisma.pushSuscripcion.count(),
    ]);

    return {
      configured: this.configured,
      activeSubscribers,
      totalSubscribers,
    };
  }

  async broadcastAnuncio(anuncio: BroadcastAnuncioInput): Promise<PushBroadcastSummary> {
    if (!this.configured) {
      return {
        enviados: 0,
        fallidos: 0,
        desactivados: 0,
        totalDestinatarios: 0,
      };
    }

    const subscribers = await this.prisma.pushSuscripcion.findMany({
      where: { activa: true },
      select: {
        id: true,
        endpoint: true,
        p256dh: true,
        auth: true,
      },
    });

    if (subscribers.length === 0) {
      return {
        enviados: 0,
        fallidos: 0,
        desactivados: 0,
        totalDestinatarios: 0,
      };
    }

    const targetUrl = `/?anuncio=${encodeURIComponent(anuncio.id)}`;
    const payload = JSON.stringify({
      notification: {
        title: anuncio.titulo,
        body: anuncio.mensaje.slice(0, 180),
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        tag: `anuncio-${anuncio.id}`,
        renotify: false,
        data: {
          anuncioId: anuncio.id,
          url: targetUrl,
          onActionClick: {
            default: {
              operation: 'navigateLastFocusedOrOpen',
              url: targetUrl,
            },
          },
        },
      },
    });

    let enviados = 0;
    let fallidos = 0;
    let desactivados = 0;

    for (let i = 0; i < subscribers.length; i += PUSH_BATCH_CONCURRENCY) {
      const batch = subscribers.slice(i, i + PUSH_BATCH_CONCURRENCY);
      const results = await Promise.all(
        batch.map(async (sub) => {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: {
                  p256dh: sub.p256dh,
                  auth: sub.auth,
                },
              },
              payload,
              {
                TTL: PUSH_TTL_SECONDS,
                urgency: 'normal',
                timeout: PUSH_TIMEOUT_MS,
              },
            );
            return { id: sub.id, ok: true as const, expired: false };
          } catch (err) {
            const statusCode = this.extractStatusCode(err);
            const expired = statusCode === 404 || statusCode === 410;
            return { id: sub.id, ok: false as const, expired };
          }
        }),
      );

      const now = new Date();
      const succeededIds = results.filter((r) => r.ok).map((r) => r.id);
      const expiredIds = results.filter((r) => !r.ok && r.expired).map((r) => r.id);
      const transientFailedIds = results.filter((r) => !r.ok && !r.expired).map((r) => r.id);

      enviados += succeededIds.length;
      desactivados += expiredIds.length;
      fallidos += expiredIds.length + transientFailedIds.length;

      if (succeededIds.length > 0) {
        await this.prisma.pushSuscripcion.updateMany({
          where: { id: { in: succeededIds } },
          data: { lastSuccessAt: now },
        });
      }

      if (expiredIds.length > 0) {
        await this.prisma.pushSuscripcion.updateMany({
          where: { id: { in: expiredIds } },
          data: { activa: false, lastErrorAt: now },
        });
      }

      if (transientFailedIds.length > 0) {
        await this.prisma.pushSuscripcion.updateMany({
          where: { id: { in: transientFailedIds } },
          data: { lastErrorAt: now },
        });
      }
    }

    return {
      enviados,
      fallidos,
      desactivados,
      totalDestinatarios: subscribers.length,
    };
  }

  private extractStatusCode(err: unknown): number | null {
    if (err instanceof webpush.WebPushError) {
      return err.statusCode;
    }
    if (
      typeof err === 'object' &&
      err !== null &&
      'statusCode' in err &&
      typeof (err as { statusCode?: unknown }).statusCode === 'number'
    ) {
      return (err as { statusCode: number }).statusCode;
    }
    return null;
  }
}
