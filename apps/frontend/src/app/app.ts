import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ThemeService } from './core/services/theme.service';
import { RouteProgressBarComponent } from './features/common/route-progress-bar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouteProgressBarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly meta = inject(Meta);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  protected readonly title = signal('frontend');

  private splashDismissed = false;

  constructor() {
    this.router.events
      .pipe(
        filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        let current: ActivatedRoute | null = this.activatedRoute;
        while (current?.firstChild) current = current.firstChild;
        const robots = (current?.snapshot.data['robots'] as string | undefined) || 'index, follow';
        this.meta.updateTag({ name: 'robots', content: robots });
        this.dismissSplash();
      });

    afterNextRender(() => {
      this.dismissSplash();
    });
  }

  private dismissSplash(): void {
    if (this.splashDismissed) return;
    this.splashDismissed = true;

    const splash = this.document.getElementById('app-splash');
    if (!splash) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      splash.remove();
      return;
    }

    splash.classList.add('splash-leave');
    setTimeout(() => {
      splash.remove();
    }, 260);
  }
}
