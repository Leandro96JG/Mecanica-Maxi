import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type BrandLogoVariant = 'auto' | 'dark' | 'light';
export type BrandLogoSize = 'sm' | 'md' | 'lg' | 'xl';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="inline-flex flex-col items-center select-none transition-all duration-200"
      [class.cursor-pointer]="clickable()"
    >
      @if (compact()) {
        <!-- ==========================================
             VARIANTE COMPACTA (NAVBAR / CABECERAS)
             ========================================== -->
        <div class="flex items-center gap-2.5">
          <!-- Monograma Deportivo con Silueta Mini -->
          <div
            class="h-9 w-9 rounded-xl bg-carbon border border-zinc-800 flex items-center justify-center shrink-0 shadow-sm relative overflow-hidden group"
          >
            <!-- Resplandor Rojo Competición -->
            <div class="absolute inset-0 bg-gradient-to-tr from-[#EF1A2D]/20 via-transparent to-transparent opacity-80"></div>
            <!-- Car Silhouette Micro SVG -->
            <svg
              viewBox="0 0 100 40"
              class="w-6 h-auto"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <!-- Silueta Coupé Micro -->
              <path
                d="M 12 28 C 18 20 28 14 42 12 C 55 10 65 14 74 20 C 82 22 92 24 96 28 L 90 29 C 78 26 70 24 64 22 C 50 18 36 22 24 28 Z"
                fill="#FFFFFF"
              />
              <path
                d="M 50 16 C 58 13 65 16 68 20 C 60 20 53 20 48 21 C 47 18 48 17 50 16 Z"
                fill="#EF1A2D"
              />
              <path
                d="M 16 30 C 17 33 22 34 26 31 C 28 29 27 28 24 28 C 21 28 18 29 16 30 Z"
                fill="#FFFFFF"
              />
              <path
                d="M 68 30 C 70 34 76 34 80 31 C 82 29 81 28 78 28 C 74 28 71 29 68 30 Z"
                fill="#FFFFFF"
              />
            </svg>
          </div>

          <!-- Texto Tipográfico Compacto -->
          <div class="flex flex-col leading-none text-left">
            <div class="flex items-baseline gap-1.5 font-display font-black italic tracking-wider">
              <span [class]="primaryTextClass()">MECÁNICA</span>
              <span class="text-[#EF1A2D]">GORDILLO</span>
            </div>
            @if (showSubtitle()) {
              <span class="text-[8px] font-mono tracking-[0.2em] text-[#EF1A2D] font-bold mt-0.5 uppercase">
                SERVICIOS & MANTENIMIENTO
              </span>
            }
          </div>
        </div>
      } @else {
        <!-- ==========================================
             VARIANTE COMPLETA (HERO / FOOTER / LOGIN)
             ========================================== -->
        <div class="flex flex-col items-center text-center" [class]="containerSizeClass()">
          
          <!-- SVG Silueta Deportiva Oficial de Mecánica Gordillo -->
          <svg
            [attr.viewBox]="'0 0 460 125'"
            class="w-full h-auto max-w-[340px] sm:max-w-[420px] mb-1"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <!-- 1. Silueta Coupé: Línea de Techo Fluyente y Carrocería Superior -->
            <path
              d="M 78 88 
                 C 86 76, 102 62, 126 54 
                 C 158 43, 206 27, 248 26 
                 C 285 25, 308 34, 334 52 
                 C 362 55, 408 58, 442 64 
                 C 455 67, 458 72, 452 74 
                 C 432 70, 386 66, 350 63 
                 C 322 61, 305 52, 286 48 
                 C 252 44, 218 48, 186 54 
                 C 152 61, 122 72, 98 84 
                 C 88 88, 80 91, 78 88 Z"
              [attr.fill]="silhouetteFillColor()"
            />

            <!-- 2. Ventanilla Lateral / Curva de Vidrio y Pilar A -->
            <path
              d="M 215 45 
                 C 240 37, 268 36, 292 38 
                 C 304 43, 314 50, 322 58 
                 C 292 60, 256 62, 226 66 
                 C 218 59, 214 51, 215 45 Z"
              [attr.fill]="silhouetteFillColor()"
            />

            <!-- 3. Detalle Interior Cabina / Respaldo Deportivo -->
            <path
              d="M 248 48 
                 C 264 43, 282 44, 288 48 
                 C 278 52, 260 54, 248 54 
                 C 245 52, 246 49, 248 48 Z"
              fill="#EF1A2D"
              opacity="0.85"
            />

            <!-- 4. Óptica / Faro Delantero Elongado (Look Competición) -->
            <path
              d="M 346 58 
                 C 365 60, 395 64, 412 70 
                 C 390 72, 362 70, 345 66 
                 C 338 64, 339 59, 346 58 Z"
              fill="#EF1A2D"
            />

            <!-- 5. Paso de Rueda Trasero y Alerón Ducktail -->
            <path
              d="M 76 92 
                 C 74 100, 78 112, 94 116 
                 C 106 119, 118 114, 124 104 
                 L 134 104 
                 C 126 118, 108 125, 90 121 
                 C 72 116, 68 98, 72 87 Z"
              [attr.fill]="silhouetteFillColor()"
            />

            <!-- 6. Línea Inferior Zócalo y Paso de Rueda Delantero Muscular -->
            <path
              d="M 142 102 
                 L 248 102 
                 C 252 112, 262 121, 278 123 
                 C 296 125, 312 118, 318 104 
                 L 396 102 
                 C 408 102, 434 98, 448 90 
                 L 440 87 
                 C 418 94, 395 97, 382 97 
                 L 322 97 
                 C 316 86, 302 78, 282 78 
                 C 262 78, 248 88, 244 97 
                 L 142 97 Z"
              [attr.fill]="silhouetteFillColor()"
            />
          </svg>

          <!-- Bloque Tipográfico Principal: MECÁNICA GORDILLO -->
          <div class="flex items-baseline justify-center gap-2 font-display font-black italic tracking-wide uppercase leading-none">
            <span
              [class]="mainTitleClass()"
              [style.color]="primaryTextColor()"
            >
              MECÁNICA
            </span>
            <span
              [class]="mainTitleClass()"
              class="text-[#EF1A2D]"
            >
              GORDILLO
            </span>
          </div>

          <!-- Subtítulo Oficial -->
          @if (showSubtitle()) {
            <p
              class="font-tech font-bold uppercase tracking-[0.26em] text-[#EF1A2D] mt-1.5 sm:mt-2 text-[10px] sm:text-xs"
            >
              SERVICIOS & MANTENIMIENTO AUTOMOTRIZ
            </p>
          }

        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: inline-block;
    }
  `],
})
export class BrandLogoComponent {
  readonly compact = input<boolean>(false);
  readonly showSubtitle = input<boolean>(true);
  readonly variant = input<BrandLogoVariant>('auto');
  readonly size = input<BrandLogoSize>('md');
  readonly clickable = input<boolean>(false);

  readonly silhouetteFillColor = computed(() => {
    const v = this.variant();
    if (v === 'dark') return '#FFFFFF';
    if (v === 'light') return '#111315';
    // Modo automático: en dark mode es blanco, en light mode es carbon
    return 'currentColor';
  });

  readonly primaryTextColor = computed(() => {
    const v = this.variant();
    if (v === 'dark') return '#FFFFFF';
    if (v === 'light') return '#111315';
    return undefined; // se delega a las clases de Tailwind
  });

  readonly primaryTextClass = computed(() => {
    const v = this.variant();
    if (v === 'dark') return 'text-white';
    if (v === 'light') return 'text-carbon';
    return 'text-carbon dark:text-white';
  });

  readonly containerSizeClass = computed(() => {
    const s = this.size();
    switch (s) {
      case 'sm': return 'max-w-[260px] text-lg';
      case 'lg': return 'max-w-[460px] text-3xl sm:text-4xl';
      case 'xl': return 'max-w-[540px] text-4xl sm:text-5xl';
      case 'md':
      default:
        return 'max-w-[380px] text-2xl sm:text-3xl';
    }
  });

  readonly mainTitleClass = computed(() => {
    const s = this.size();
    switch (s) {
      case 'sm': return 'text-lg sm:text-xl';
      case 'lg': return 'text-3xl sm:text-4xl';
      case 'xl': return 'text-4xl sm:text-5xl';
      case 'md':
      default:
        return 'text-2xl sm:text-3xl';
    }
  });
}
