import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import { PushService } from './push.service';
import { assertSafePushEndpoint } from './utils/push-endpoint.validator';

jest.mock('web-push', () => {
  class MockWebPushError extends Error {
    constructor(
      message: string,
      public readonly statusCode: number,
    ) {
      super(message);
      this.name = 'WebPushError';
    }
  }
  return {
    setVapidDetails: jest.fn(),
    sendNotification: jest.fn(),
    WebPushError: MockWebPushError,
  };
});

describe('PushService & Endpoint Validator', () => {
  const mockedWebpush = webpush as jest.Mocked<typeof webpush>;

  function buildConfigMock(values: Record<string, string | undefined>): ConfigService {
    return {
      get: jest.fn((key: string) => values[key]),
    } as unknown as ConfigService;
  }

  function buildPrismaMock() {
    return {
      pushSuscripcion: {
        upsert: jest.fn().mockResolvedValue({ id: 'sub-1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        count: jest.fn().mockResolvedValue(3),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('assertSafePushEndpoint (Anti-SSRF)', () => {
    it('acepta endpoints HTTPS públicos legítimos de FCM/Mozilla/Apple', () => {
      const fcm = 'https://fcm.googleapis.com/fcm/send/abc123';
      const mozilla = 'https://updates.push.services.mozilla.com/wpush/v2/xyz';
      const apple = 'https://web.push.apple.com/QAbc123';

      expect(assertSafePushEndpoint(fcm)).toBe(fcm);
      expect(assertSafePushEndpoint(mozilla)).toBe(mozilla);
      expect(assertSafePushEndpoint(apple)).toBe(apple);
    });

    it.each([
      'http://fcm.googleapis.com/fcm/send/abc',
      'https://localhost/push',
      'https://127.0.0.1/push',
      'https://10.0.0.5/push',
      'https://192.168.1.50/push',
      'https://172.16.0.10/push',
      'https://169.254.169.254/latest/meta-data',
      'https://[::1]/push',
      'https://user:pass@fcm.googleapis.com/push',
      'https://fcm.googleapis.com:8443/push',
      'https://internal.service.local/push',
      'not-a-url',
    ])('rechaza endpoint inseguro o privado: %s', (badUrl) => {
      expect(() => assertSafePushEndpoint(badUrl)).toThrow(BadRequestException);
    });
  });

  it('degrada de forma segura cuando faltan claves VAPID o subject usa localhost', () => {
    const prisma = buildPrismaMock();
    const serviceMissing = new PushService(buildConfigMock({}), prisma as never);
    expect(serviceMissing.isConfigured()).toBe(false);
    expect(serviceMissing.getPublicConfig()).toEqual({ enabled: false, publicKey: null });

    const serviceLocalhost = new PushService(
      buildConfigMock({
        VAPID_PUBLIC_KEY: 'pub_test',
        VAPID_PRIVATE_KEY: 'priv_test',
        VAPID_SUBJECT: 'https://localhost:3000',
      }),
      prisma as never,
    );
    expect(serviceLocalhost.isConfigured()).toBe(false);
    expect(mockedWebpush.setVapidDetails).not.toHaveBeenCalled();
  });

  it('configura VAPID correctamente y expone solo publicKey al cliente', () => {
    const prisma = buildPrismaMock();
    const service = new PushService(
      buildConfigMock({
        VAPID_PUBLIC_KEY: ' "BPubKey123" ',
        VAPID_PRIVATE_KEY: 'PrivKey123',
        VAPID_SUBJECT: 'mailto:maxi@mecanicagordillo.com',
      }),
      prisma as never,
    );

    expect(service.isConfigured()).toBe(true);
    expect(mockedWebpush.setVapidDetails).toHaveBeenCalledWith(
      'mailto:maxi@mecanicagordillo.com',
      'BPubKey123',
      'PrivKey123',
    );
    expect(service.getPublicConfig()).toEqual({
      enabled: true,
      publicKey: 'BPubKey123',
    });
  });

  it('hace upsert al suscribir y marca activa=false al desuscribir', async () => {
    const prisma = buildPrismaMock();
    const service = new PushService(buildConfigMock({}), prisma as never);

    await service.subscribe(
      {
        endpoint: 'https://fcm.googleapis.com/fcm/send/token-1',
        keys: { p256dh: 'p256-val', auth: 'auth-val' },
      },
      'Mozilla/5.0',
    );

    expect(prisma.pushSuscripcion.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { endpoint: 'https://fcm.googleapis.com/fcm/send/token-1' },
        create: expect.objectContaining({ activa: true, p256dh: 'p256-val', auth: 'auth-val' }),
        update: expect.objectContaining({ activa: true, lastErrorAt: null }),
      }),
    );

    await service.unsubscribe('https://fcm.googleapis.com/fcm/send/token-1');
    expect(prisma.pushSuscripcion.updateMany).toHaveBeenCalledWith({
      where: { endpoint: 'https://fcm.googleapis.com/fcm/send/token-1' },
      data: { activa: false },
    });
  });

  it('desactiva automáticamente suscripciones con error 404/410 al enviar broadcast', async () => {
    const prisma = buildPrismaMock();
    prisma.pushSuscripcion.findMany.mockResolvedValue([
      { id: 'sub-ok', endpoint: 'https://fcm.googleapis.com/1', p256dh: 'k1', auth: 'a1' },
      { id: 'sub-410', endpoint: 'https://fcm.googleapis.com/2', p256dh: 'k2', auth: 'a2' },
      { id: 'sub-500', endpoint: 'https://fcm.googleapis.com/3', p256dh: 'k3', auth: 'a3' },
    ]);

    mockedWebpush.sendNotification
      .mockResolvedValueOnce({ statusCode: 201, body: '', headers: {} })
      .mockRejectedValueOnce(
        new mockedWebpush.WebPushError('Gone', 410, {}, '', 'https://fcm.googleapis.com/2'),
      )
      .mockRejectedValueOnce(
        new mockedWebpush.WebPushError(
          'Temp error',
          503,
          {},
          '',
          'https://fcm.googleapis.com/3',
        ),
      );

    const service = new PushService(
      buildConfigMock({
        VAPID_PUBLIC_KEY: 'BPubKey123',
        VAPID_PRIVATE_KEY: 'PrivKey123',
        VAPID_SUBJECT: 'mailto:maxi@mecanicagordillo.com',
      }),
      prisma as never,
    );

    const summary = await service.broadcastAnuncio({
      id: 'anuncio-1',
      titulo: 'Promo Frenos',
      mensaje: '20% OFF esta semana',
    });

    expect(summary).toEqual({
      enviados: 1,
      fallidos: 2,
      desactivados: 1,
      totalDestinatarios: 3,
    });

    const sentPayload = JSON.parse(
      mockedWebpush.sendNotification.mock.calls[0][1] as string,
    );
    expect(sentPayload.notification.data.onActionClick.default).toEqual({
      operation: 'navigateLastFocusedOrOpen',
      url: '/?anuncio=anuncio-1',
    });

    expect(prisma.pushSuscripcion.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['sub-ok'] } },
        data: expect.objectContaining({ lastSuccessAt: expect.any(Date) }),
      }),
    );
    expect(prisma.pushSuscripcion.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['sub-410'] } },
        data: expect.objectContaining({ activa: false, lastErrorAt: expect.any(Date) }),
      }),
    );
    expect(prisma.pushSuscripcion.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['sub-500'] } },
        data: expect.objectContaining({ lastErrorAt: expect.any(Date) }),
      }),
    );
  });
});
