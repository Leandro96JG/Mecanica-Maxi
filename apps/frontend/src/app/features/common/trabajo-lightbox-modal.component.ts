import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
  effect,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { DatePipe } from '@angular/common';
import {
  TrabajoPublico,
  categoriaTrabajoLabel,
  cloudinaryThumbUrl,
  etapaFotoBadgeClass,
  etapaFotoLabel,
} from '../../core/models/trabajo.models';
import { whatsappLink } from '../../core/config/taller.config';
import {
  acquireBodyScrollLock,
  releaseBodyScrollLock,
} from '../../core/utils/body-scroll-lock';

@Component({
  selector: 'app-trabajo-lightbox-modal',
  standalone: true,
  imports: [A11yModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'closed.emit()',
    '(window:keydown.arrowleft)': 'prev()',
    '(window:keydown.arrowright)': 'next()',
  },
  template: `
    <div
      class="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trabajo-lightbox-title"
      (click)="onBackdropClick($event)"
    >
      <div
        cdkTrapFocus
        cdkTrapFocusAutoCapture
        class="relative w-full max-w-4xl rounded-3xl bg-card border border-border-subtle shadow-2xl overflow-hidden my-auto"
      >
        <!-- Header -->
        <div class="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border-subtle">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-tech font-bold uppercase tracking-wider bg-volt/15 text-volt">
                {{ categoriaLabel() }}
              </span>
              @if (trabajo().vehiculo) {
                <span class="inline-flex items-center gap-1 text-xs font-medium text-secondary">
                  <i class="bx bx-car text-sm"></i>
                  {{ trabajo().vehiculo }}
                </span>
              }
              <span class="text-[11px] text-muted">
                {{ trabajo().createdAt | date: 'dd/MM/yyyy' }}
              </span>
            </div>
            <h2
              id="trabajo-lightbox-title"
              class="font-tech text-lg sm:text-2xl font-bold tracking-tight text-primary"
            >
              {{ trabajo().titulo }}
            </h2>
          </div>

          <button
            type="button"
            (click)="closed.emit()"
            aria-label="Cerrar visor"
            class="h-10 w-10 shrink-0 rounded-full bg-elevated text-primary hover:bg-border-subtle flex items-center justify-center transition-colors cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </div>

        <!-- Imagen principal -->
        @if (activePhoto(); as photo) {
          <div class="relative bg-black flex items-center justify-center min-h-[260px] sm:min-h-[400px] max-h-[60vh]">
            <img
              [src]="photo.url"
              [alt]="trabajo().titulo"
              class="max-h-[60vh] w-full object-contain select-none"
            />

            @if (photo.etiqueta) {
              <span
                class="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-tech font-bold uppercase tracking-wider shadow-md"
                [class]="etapaBadgeClass(photo.etiqueta)"
              >
                {{ etapaLabel(photo.etiqueta) }}
              </span>
            }

            <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-mono">
              {{ activeIndex() + 1 }} / {{ trabajo().fotos.length }}
            </span>

            @if (trabajo().fotos.length > 1) {
              <button
                type="button"
                (click)="prev()"
                aria-label="Foto anterior"
                class="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <i class="bx bx-chevron-left text-2xl"></i>
              </button>
              <button
                type="button"
                (click)="next()"
                aria-label="Foto siguiente"
                class="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <i class="bx bx-chevron-right text-2xl"></i>
              </button>
            }
          </div>
        }

        <!-- Tira de miniaturas -->
        @if (trabajo().fotos.length > 1) {
          <div class="flex items-center gap-2 overflow-x-auto px-4 sm:px-6 py-3 bg-surface border-b border-border-subtle">
            @for (foto of trabajo().fotos; track foto.id; let i = $index) {
              <button
                type="button"
                (click)="activeIndex.set(i)"
                [attr.aria-label]="'Ver foto ' + (i + 1)"
                class="relative h-14 w-16 sm:h-16 sm:w-20 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer"
                [class]="i === activeIndex() ? 'border-volt ring-2 ring-volt/30 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'"
              >
                <img
                  [src]="thumb(foto.url)"
                  [alt]="'Miniatura ' + (i + 1)"
                  class="h-full w-full object-cover"
                  loading="lazy"
                />
                @if (foto.etiqueta) {
                  <span
                    class="absolute bottom-0.5 inset-x-0.5 rounded text-[9px] font-bold uppercase text-center truncate px-1"
                    [class]="etapaBadgeClass(foto.etiqueta)"
                  >
                    {{ etapaLabel(foto.etiqueta) }}
                  </span>
                }
              </button>
            }
          </div>
        }

        <!-- Descripción + CTAs -->
        <div class="px-4 sm:px-6 py-4 sm:py-5 space-y-4">
          @if (trabajo().descripcion) {
            <p class="text-sm text-secondary leading-relaxed whitespace-pre-line">
              {{ trabajo().descripcion }}
            </p>
          }

          <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              (click)="copyShareLink()"
              class="min-h-[42px] px-4 rounded-full bg-elevated hover:bg-border-subtle text-primary text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <i class="bx text-base" [class.bx-check]="copied()" [class.bx-share-alt]="!copied()"></i>
              <span>{{ copied() ? 'Link copiado' : 'Copiar link' }}</span>
            </button>

            <a
              [href]="waConsultaUrl()"
              target="_blank"
              rel="noopener"
              class="btn-red min-h-[42px] px-5 rounded-full text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              <i class="bx bxl-whatsapp text-lg"></i>
              <span>Consultar por un trabajo similar</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TrabajoLightboxModalComponent implements OnInit, OnDestroy {
  trabajo = input.required<TrabajoPublico>();
  closed = output<void>();

  readonly activeIndex = signal(0);
  readonly copied = signal(false);

  private copyTimer: ReturnType<typeof setTimeout> | null = null;
  private scrollLocked = false;

  readonly activePhoto = computed(() => {
    const fotos = this.trabajo().fotos;
    if (!fotos.length) return null;
    const idx = Math.min(Math.max(0, this.activeIndex()), fotos.length - 1);
    return fotos[idx];
  });

  readonly categoriaLabel = computed(() => categoriaTrabajoLabel(this.trabajo().categoria));

  readonly waConsultaUrl = computed(() => {
    const t = this.trabajo();
    const vehiculoTxt = t.vehiculo ? ` (${t.vehiculo})` : '';
    return whatsappLink(
      `Hola Maxi! Vi en la galería el trabajo "${t.titulo}"${vehiculoTxt} y quiero consultar por algo similar.`
    );
  });

  constructor() {
    effect(() => {
      this.trabajo();
      this.activeIndex.set(0);
      this.copied.set(false);
    });
  }

  ngOnInit(): void {
    acquireBodyScrollLock();
    this.scrollLocked = true;
  }

  ngOnDestroy(): void {
    if (this.scrollLocked) {
      releaseBodyScrollLock();
      this.scrollLocked = false;
    }
    if (this.copyTimer) clearTimeout(this.copyTimer);
  }

  prev(): void {
    const len = this.trabajo().fotos.length;
    if (len <= 1) return;
    this.activeIndex.update((i) => (i - 1 + len) % len);
  }

  next(): void {
    const len = this.trabajo().fotos.length;
    if (len <= 1) return;
    this.activeIndex.update((i) => (i + 1) % len);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  thumb(url: string): string {
    return cloudinaryThumbUrl(url, 180, 140);
  }

  etapaLabel(etiqueta?: 'ANTES' | 'PROCESO' | 'DESPUES' | null): string {
    return etapaFotoLabel(etiqueta);
  }

  etapaBadgeClass(etiqueta?: 'ANTES' | 'PROCESO' | 'DESPUES' | null): string {
    return etapaFotoBadgeClass(etiqueta);
  }

  async copyShareLink(): Promise<void> {
    const url = `${window.location.origin}/trabajos?trabajo=${this.trabajo().id}`;
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      if (this.copyTimer) clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.copied.set(false);
    }
  }
}
