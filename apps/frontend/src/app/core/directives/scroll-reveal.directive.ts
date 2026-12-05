import {
  Directive,
  ElementRef,
  OnInit,
  DestroyRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';

export type ScrollRevealStyle = 'fade-up' | 'fade-left' | 'fade-right' | 'zoom';

@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
})
export class ScrollRevealDirective implements OnInit {
  private readonly el = inject(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly destroyRef = inject(DestroyRef);

  readonly delay = input<number>(0);
  readonly revealStyle = input<ScrollRevealStyle>('fade-up');

  private observer: IntersectionObserver | null = null;

  ngOnInit(): void {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      prefersReducedMotion
    ) {
      return;
    }

    const nativeEl = this.el.nativeElement as HTMLElement;

    this.renderer.setStyle(nativeEl, 'opacity', '0');
    this.renderer.setStyle(
      nativeEl,
      'transition',
      `opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)`
    );
    this.renderer.setStyle(nativeEl, 'transition-delay', `${Math.min(this.delay(), 160)}ms`);
    this.renderer.setStyle(nativeEl, 'will-change', 'opacity, transform');

    this.applyInitialTransform(nativeEl);

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this.renderer.setStyle(nativeEl, 'opacity', '1');
            this.renderer.setStyle(nativeEl, 'transform', 'translate3d(0, 0, 0) scale(1)');
            this.renderer.removeStyle(nativeEl, 'will-change');
            this.observer?.unobserve(nativeEl);
          }
        }
      },
      {
        threshold: 0.04,
        rootMargin: '0px 0px 40px 0px',
      }
    );

    this.observer.observe(nativeEl);

    this.destroyRef.onDestroy(() => {
      this.observer?.disconnect();
    });
  }

  private applyInitialTransform(el: HTMLElement): void {
    switch (this.revealStyle()) {
      case 'fade-left':
        this.renderer.setStyle(el, 'transform', 'translate3d(-20px, 0, 0)');
        break;
      case 'fade-right':
        this.renderer.setStyle(el, 'transform', 'translate3d(20px, 0, 0)');
        break;
      case 'zoom':
        this.renderer.setStyle(el, 'transform', 'scale(0.96)');
        break;
      case 'fade-up':
      default:
        this.renderer.setStyle(el, 'transform', 'translate3d(0, 18px, 0)');
        break;
    }
  }
}
