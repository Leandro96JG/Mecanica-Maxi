import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { BehaviorSubject, Subject } from 'rxjs';
import { PushNotificationService } from './push-notification.service';
import { PwaService } from './pwa.service';

describe('PushNotificationService', () => {
  let subscription$: BehaviorSubject<PushSubscription | null>;
  let notificationClicks$: Subject<{
    action: string;
    notification: NotificationOptions & { title: string };
  }>;
  let pushSubscriptionChanges$: Subject<{
    oldSubscription: PushSubscription | null;
    newSubscription: PushSubscription | null;
  }>;
  let swPushMock: {
    isEnabled: boolean;
    subscription: BehaviorSubject<PushSubscription | null>;
    notificationClicks: Subject<{
      action: string;
      notification: NotificationOptions & { title: string };
    }>;
    pushSubscriptionChanges: Subject<{
      oldSubscription: PushSubscription | null;
      newSubscription: PushSubscription | null;
    }>;
    requestSubscription: ReturnType<typeof vi.fn>;
    unsubscribe: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
    navigateByUrl: ReturnType<typeof vi.fn>;
  };
  let pwaMock: {
    isIosManualInstall: ReturnType<typeof signal<boolean>>;
  };
  let httpMock: HttpTestingController;

  function stubBrowserPushApis(permission: NotificationPermission = 'default') {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {},
    });
    Object.defineProperty(window, 'PushManager', {
      configurable: true,
      value: class {},
    });
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: { permission },
    });
  }

  beforeEach(() => {
    subscription$ = new BehaviorSubject<PushSubscription | null>(null);
    notificationClicks$ = new Subject();
    pushSubscriptionChanges$ = new Subject();

    swPushMock = {
      isEnabled: true,
      subscription: subscription$,
      notificationClicks: notificationClicks$,
      pushSubscriptionChanges: pushSubscriptionChanges$,
      requestSubscription: vi.fn(),
      unsubscribe: vi.fn().mockResolvedValue(undefined),
    };

    routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
      navigateByUrl: vi.fn().mockResolvedValue(true),
    };

    pwaMock = {
      isIosManualInstall: signal(false),
    };

    stubBrowserPushApis('default');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        PushNotificationService,
        { provide: SwPush, useValue: swPushMock },
        { provide: Router, useValue: routerMock },
        { provide: PwaService, useValue: pwaMock },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('detecta iOS fuera de standalone como ios-needs-pwa', () => {
    pwaMock.isIosManualInstall.set(true);
    const service = TestBed.inject(PushNotificationService);
    expect(service.status()).toBe('ios-needs-pwa');
  });

  it('detecta dev-disabled cuando SwPush.isEnabled es false', () => {
    swPushMock.isEnabled = false;
    const service = TestBed.inject(PushNotificationService);
    expect(service.status()).toBe('dev-disabled');
  });

  it('suscribe al usuario solicitando clave VAPID, enviando al backend y pasando a subscribed', async () => {
    const fakeSub = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/sub-123',
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/sub-123',
        keys: { p256dh: 'pub-k', auth: 'auth-k' },
      }),
    } as unknown as PushSubscription;

    swPushMock.requestSubscription.mockResolvedValue(fakeSub);

    const service = TestBed.inject(PushNotificationService);
    expect(service.status()).toBe('prompt');

    const promise = service.subscribe();

    const vapidReq = httpMock.expectOne('/api/push/vapid-public-key');
    expect(vapidReq.request.method).toBe('GET');
    vapidReq.flush({ enabled: true, publicKey: 'VAPID_PUBLIC_TEST' });

    await Promise.resolve();
    await Promise.resolve();

    const subReq = httpMock.expectOne('/api/push/subscribe');
    expect(subReq.request.method).toBe('POST');
    expect(subReq.request.body).toEqual({
      endpoint: 'https://fcm.googleapis.com/fcm/send/sub-123',
      keys: { p256dh: 'pub-k', auth: 'auth-k' },
    });
    subReq.flush({ subscribed: true });

    const ok = await promise;
    expect(ok).toBe(true);
    expect(service.status()).toBe('subscribed');
    expect(service.isSubscribed()).toBe(true);
  });

  it('desuscribe notificando al backend y llamando a SwPush.unsubscribe()', async () => {
    const fakeSub = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/sub-999',
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/sub-999',
        keys: { p256dh: 'k', auth: 'a' },
      }),
    } as unknown as PushSubscription;

    const service = TestBed.inject(PushNotificationService);
    subscription$.next(fakeSub);
    expect(service.status()).toBe('subscribed');

    const promise = service.unsubscribe();

    const unsubReq = httpMock.expectOne('/api/push/unsubscribe');
    expect(unsubReq.request.body).toEqual({
      endpoint: 'https://fcm.googleapis.com/fcm/send/sub-999',
    });
    unsubReq.flush({ unsubscribed: true });

    const ok = await promise;
    expect(ok).toBe(true);
    expect(swPushMock.unsubscribe).toHaveBeenCalledTimes(1);
    expect(service.status()).toBe('prompt');
  });

  it('navega a /?anuncio=<id> al recibir notificationClicks', () => {
    TestBed.inject(PushNotificationService);

    notificationClicks$.next({
      action: '',
      notification: {
        title: 'Promo Frenos',
        data: { anuncioId: 'anuncio-42' },
      },
    });

    expect(routerMock.navigate).toHaveBeenCalledWith(['/'], {
      queryParams: { anuncio: 'anuncio-42' },
    });
  });
});
