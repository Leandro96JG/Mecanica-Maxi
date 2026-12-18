import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  input,
  output,
} from '@angular/core';
import { whatsappLink } from '../../core/config/taller.config';
import { PublicAnuncio, TipoAnuncio } from '../../core/models/anuncio.models';
import { PushOptinCardComponent } from '../common/push-optin-card.component';

@Component({
  selector: 'app-announcements-drawer',
  standalone: true,
  imports: [CommonModule, PushOptinCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-[75] flex justify-end bg-black/70 backdrop-blur-sm"
      (click)="closed.emit()"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="novedades-drawer-title"
        class="relative w-full max-w-md h-full bg-surface text-primary border-l border-border-subtle shadow-2xl flex flex-col overflow-hidden"
        (click)="$event.stopPropagation()"
      >
        <header
          class="px-5 py-4 bg-carbon text-white flex items-center justify-between border-b border-border-dark shrink-0"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="h-10 w-10 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow shrink-0"
            >
              <i class="bx bxs-megaphone"></i>
            </div>
            <div class="min-w-0">
              <h2
                id="novedades-drawer-title"
                class="font-display text-sm sm:text-base font-bold uppercase tracking-wider truncate"
              >
                Novedades del Taller
              </h2>
              <p class="text-xs text-zinc-300 truncate">
                Promos, horarios y avisos vigentes
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            aria-label="Cerrar novedades"
            class="h-10 w-10 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <app-push-optin-card variant="panel" />

          @if (loading()) {
            <div class="space-y-3">
              <div class="h-28 rounded-2xl bg-card border border-border-subtle animate-pulse"></div>
              <div class="h-28 rounded-2xl bg-card border border-border-subtle animate-pulse"></div>
            </div>
          } @else if (anuncios().length === 0) {
            <div
              class="rounded-3xl bg-card border border-border-subtle p-6 text-center space-y-2"
            >
              <div
                class="h-12 w-12 mx-auto rounded-2xl bg-elevated border border-border-subtle text-muted flex items-center justify-center text-2xl"
              >
                <i class="bx bx-news"></i>
              </div>
              <p class="font-tech text-sm font-bold uppercase tracking-wider text-primary">
                Sin anuncios vigentes
              </p>
              <p class="text-xs text-muted leading-relaxed">
                No hay promos ni avisos publicados en este momento. Activá las notificaciones arriba para enterarte primero.
              </p>
            </div>
          } @else {
            <div class="space-y-3">
              @for (item of anuncios(); track item.id) {
                <article
                  [class]="
                    highlightedId() === item.id
                      ? 'rounded-2xl bg-card border-2 border-volt p-4 shadow-volt-glow space-y-3'
                      : 'rounded-2xl bg-card border border-border-subtle p-4 space-y-3'
                  "
                >
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-tech text-[11px] font-bold uppercase tracking-wider"
                      [class]="badgeClasses(item.tipo)"
                    >
                      <i class="bx" [class]="badgeIcon(item.tipo)"></i>
                      {{ item.tipo }}
                    </span>

                    @if (item.vigenteHasta) {
                      <span class="text-[11px] font-mono text-muted">
                        Hasta {{ item.vigenteHasta | date : 'dd/MM/yyyy' }}
                      </span>
                    }
                  </div>

                  <div class="space-y-1">
                    <h3 class="font-tech text-base font-bold text-primary leading-snug">
                      {{ item.titulo }}
                    </h3>
                    <p class="text-sm text-secondary whitespace-pre-line leading-relaxed">
                      {{ item.mensaje }}
                    </p>
                  </div>

                  @if (item.ctaTipo === 'PEDIR_TURNO') {
                    <div class="pt-1">
                      <button
                        type="button"
                        (click)="onRequestTurno(item)"
                        class="w-full h-11 rounded-xl bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider shadow-volt-glow inline-flex items-center justify-center gap-2 cursor-pointer transition"
                      >
                        <i class="bx bx-calendar-plus text-lg"></i>
                        <span>{{ item.ctaTexto || 'Pedir turno ahora' }}</span>
                      </button>
                    </div>
                  } @else if (item.ctaTipo === 'WHATSAPP') {
                    <div class="pt-1">
                      <a
                        [href]="buildWhatsAppUrl(item)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-tech text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition"
                      >
                        <i class="bx bxl-whatsapp text-xl"></i>
                        <span>{{ item.ctaTexto || 'Consultar por WhatsApp' }}</span>
                      </a>
                    </div>
                  }
                </article>
              }
            </div>
          }
        </div>
      </aside>
    </div>
  `,
})
export class AnnouncementsDrawerComponent {
  anuncios = input.required<PublicAnuncio[]>();
  loading = input<boolean>(false);
  highlightedId = input<string | null>(null);

  closed = output<void>();
  requestTurno = output<string>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  onRequestTurno(item: PublicAnuncio): void {
    this.requestTurno.emit(`Consulta por anuncio: ${item.titulo}`);
  }

  buildWhatsAppUrl(item: PublicAnuncio): string {
    return whatsappLink(
      `Hola Maxi! Vi el anuncio "${item.titulo}" en la web de Mecánica Gordillo y quería consultar.`,
    );
  }

  badgeClasses(tipo: TipoAnuncio): string {
    if (tipo === 'PROMO') {
      return 'bg-volt/15 text-volt border-volt/30';
    }
    if (tipo === 'HORARIO') {
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    }
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
  }

  badgeIcon(tipo: TipoAnuncio): string {
    if (tipo === 'PROMO') return 'bxs-discount';
    if (tipo === 'HORARIO') return 'bx-time-five';
    return 'bx-info-circle';
  }
}
