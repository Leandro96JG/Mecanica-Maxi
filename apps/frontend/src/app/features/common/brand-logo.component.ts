import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { LOGO_PATHS, LOGO_VIEWBOX } from './brand-logo.paths';

export type BrandLogoVariant = 'auto' | 'dark' | 'light';
export type BrandLogoSize = 'sm' | 'md' | 'lg' | 'xl';

/**
 * Logo oficial de Mecánica Gordillo.
 * La silueta del auto proviene de `publics/logos/logo-auto-maxi.svg` y usa `currentColor`,
 * por lo que se adapta sola a modo oscuro / claro.
 */
@Component({
  selector: 'app-brand-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (compact()) {
      <div class="flex items-center gap-2 sm:gap-2.5 select-none min-w-0" [class.cursor-pointer]="clickable()">
        <svg
          [attr.viewBox]="viewBox"
          class="h-4 w-auto shrink-0 sm:h-6"
          [class]="carColorClass()"
          fill="currentColor"
          fill-rule="evenodd"
          aria-hidden="true"
        >
          @for (d of paths; track $index) {
            <path [attr.d]="d" />
          }
        </svg>
        <div class="flex flex-col leading-none min-w-0">
          <span class="font-display text-[9.5px] sm:text-xs tracking-[0.08em] sm:tracking-[0.12em] whitespace-nowrap">
            <span [class]="textColorClass()">MECÁNICA</span>
            <span class="text-volt"> GORDILLO</span>
          </span>
          @if (showSubtitle()) {
            <span class="mt-1 font-tech text-[8px] font-semibold uppercase tracking-[0.25em] text-volt">
              Servicios &amp; Mantenimiento
            </span>
          }
        </div>
      </div>
    } @else {
      <div
        class="flex flex-col items-center text-center select-none"
        [class]="wrapperSizeClass()"
        [class.cursor-pointer]="clickable()"
      >
        <svg
          [attr.viewBox]="viewBox"
          class="logo-car w-full h-auto"
          [class]="carColorClass()"
          fill="currentColor"
          fill-rule="evenodd"
          role="img"
          aria-label="Mecánica Gordillo"
        >
          @for (d of paths; track $index) {
            <path [attr.d]="d" />
          }
        </svg>
        <div class="mt-3 font-display uppercase leading-none tracking-[0.12em]" [class]="titleSizeClass()">
          <span [class]="textColorClass()">MECÁNICA</span>
          <span class="text-volt"> GORDILLO</span>
        </div>
        @if (showSubtitle()) {
          <p class="mt-2 font-tech font-semibold uppercase tracking-[0.3em] text-volt text-[10px] sm:text-xs">
            Servicios &amp; Mantenimiento Automotriz
          </p>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: inline-block; }
  `],
})
export class BrandLogoComponent {
  readonly compact = input<boolean>(false);
  readonly showSubtitle = input<boolean>(true);
  readonly variant = input<BrandLogoVariant>('auto');
  readonly size = input<BrandLogoSize>('md');
  readonly clickable = input<boolean>(false);

  protected readonly paths = LOGO_PATHS;
  protected readonly viewBox = LOGO_VIEWBOX;

  readonly textColorClass = computed(() => {
    switch (this.variant()) {
      case 'dark': return 'text-white';
      case 'light': return 'text-carbon';
      default: return 'text-primary';
    }
  });

  readonly carColorClass = computed(() => {
    switch (this.variant()) {
      case 'dark': return 'text-white';
      case 'light': return 'text-carbon';
      default: return 'text-primary';
    }
  });

  readonly wrapperSizeClass = computed(() => {
    switch (this.size()) {
      case 'sm': return 'w-[200px]';
      case 'lg': return 'w-[300px] sm:w-[420px]';
      case 'xl': return 'w-[300px] sm:w-[520px]';
      default: return 'w-[260px] sm:w-[320px]';
    }
  });

  readonly titleSizeClass = computed(() => {
    switch (this.size()) {
      case 'sm': return 'text-sm';
      case 'lg': return 'text-lg sm:text-2xl';
      case 'xl': return 'text-xl sm:text-3xl';
      default: return 'text-base sm:text-lg';
    }
  });
}
