import { Component, ChangeDetectionStrategy, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';

@Component({
  selector: 'app-route-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <div
        role="progressbar"
        aria-label="Cargando página"
        aria-valuetext="Cargando"
        class="fixed inset-x-0 top-0 z-[90] h-[3px] pointer-events-none overflow-hidden bg-volt/15"
      >
        <div
          class="h-full bg-volt shadow-[0_0_12px_rgba(239,26,45,0.85)] transition-all duration-300 ease-out"
          [style.width.%]="progress()"
        ></div>
      </div>
    }
  `,
})
export class RouteProgressBarComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly visible = signal(false);
  readonly progress = signal(0);

  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.router.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.onStart();
        } else if (
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError
        ) {
          this.onFinish();
        }
      });

    this.destroyRef.onDestroy(() => {
      this.clearTimers();
    });
  }

  private onStart(): void {
    this.clearTimers();
    this.showTimer = setTimeout(() => {
      this.visible.set(true);
      this.progress.set(68);
    }, 90);
  }

  private onFinish(): void {
    if (this.showTimer) {
      clearTimeout(this.showTimer);
      this.showTimer = null;
    }
    if (!this.visible()) {
      this.progress.set(0);
      return;
    }
    this.progress.set(100);
    this.hideTimer = setTimeout(() => {
      this.visible.set(false);
      this.progress.set(0);
    }, 220);
  }

  private clearTimers(): void {
    if (this.showTimer) {
      clearTimeout(this.showTimer);
      this.showTimer = null;
    }
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }
}
