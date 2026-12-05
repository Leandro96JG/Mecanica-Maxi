import { TestBed } from '@angular/core/testing';
import { NavigationEnd, NavigationStart, Router, Event as RouterEvent } from '@angular/router';
import { Subject } from 'rxjs';
import { RouteProgressBarComponent } from './route-progress-bar.component';

describe('RouteProgressBarComponent', () => {
  let events$: Subject<RouterEvent>;

  beforeEach(async () => {
    events$ = new Subject<RouterEvent>();
    await TestBed.configureTestingModule({
      imports: [RouteProgressBarComponent],
      providers: [
        {
          provide: Router,
          useValue: { events: events$.asObservable() },
        },
      ],
    }).compileComponents();
  });

  it('should show progress bar on slow navigation and hide after NavigationEnd', async () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(RouteProgressBarComponent);
      const comp = fixture.componentInstance;
      fixture.detectChanges();

      expect(comp.visible()).toBe(false);

      events$.next(new NavigationStart(1, '/admin'));
      vi.advanceTimersByTime(100);
      fixture.detectChanges();

      expect(comp.visible()).toBe(true);
      expect(comp.progress()).toBe(68);

      events$.next(new NavigationEnd(1, '/admin', '/admin'));
      expect(comp.progress()).toBe(100);

      vi.advanceTimersByTime(250);
      expect(comp.visible()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
