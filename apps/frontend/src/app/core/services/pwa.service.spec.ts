import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { BeforeInstallPromptEvent, PwaService } from './pwa.service';

describe('PwaService', () => {
  let versionUpdates$: Subject<VersionEvent>;
  let swUpdateMock: {
    isEnabled: boolean;
    versionUpdates: Subject<VersionEvent>;
    activateUpdate: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    versionUpdates$ = new Subject<VersionEvent>();
    swUpdateMock = {
      isEnabled: true,
      versionUpdates: versionUpdates$,
      activateUpdate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        PwaService,
        { provide: SwUpdate, useValue: swUpdateMock },
      ],
    });
  });

  it('captura beforeinstallprompt y permite disparar promptInstall()', async () => {
    const service = TestBed.inject(PwaService);
    expect(service.canInstall()).toBe(false);

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const ev = new Event('beforeinstallprompt', { cancelable: true }) as BeforeInstallPromptEvent;
    Object.defineProperty(ev, 'prompt', { value: promptMock });
    Object.defineProperty(ev, 'userChoice', {
      value: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
    });

    window.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(service.canInstall()).toBe(true);

    const outcome = await service.promptInstall();
    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    expect(service.canInstall()).toBe(false);
    expect(service.isInstalled()).toBe(true);
  });

  it('activa updateAvailable al recibir VERSION_READY desde SwUpdate', () => {
    const service = TestBed.inject(PwaService);
    expect(service.updateAvailable()).toBe(false);

    versionUpdates$.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'v1' },
      latestVersion: { hash: 'v2' },
    });

    expect(service.updateAvailable()).toBe(true);
  });
});
