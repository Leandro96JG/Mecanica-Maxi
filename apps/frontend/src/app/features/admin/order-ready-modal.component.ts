import {
  Component,
  ChangeDetectionStrategy,
  computed,
  effect,
  input,
  output,
  signal,
  OnDestroy,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OrderCard } from '../../core/models/workshop.models';
import {
  buildClientWhatsAppUrl,
  buildOrderReadyMessage,
  normalizeArgentinaWhatsAppPhone,
} from '../../core/utils/whatsapp.utils';
import { AppModalShellComponent } from '../common/modal-shell.component';

@Component({
  selector: 'app-order-ready-modal',
  standalone: true,
  imports: [FormsModule, AppModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell
      titleId="order-ready-modal-title"
      maxWidthClass="max-w-lg"
      (closed)="close.emit()"
    >
      <div class="p-5 sm:p-6 space-y-5">
        <!-- Header -->
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="h-11 w-11 shrink-0 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <i class="bx bx-check-double text-2xl"></i>
            </div>
            <div>
              <span class="font-tech text-[10px] font-bold uppercase tracking-widest text-emerald-500">
                Listo para retirar
              </span>
              <h2
                id="order-ready-modal-title"
                class="font-display text-lg font-bold text-primary leading-tight"
              >
                {{ vehicleLabel() }}
              </h2>
              <p class="text-xs text-muted">
                Cliente: <strong class="text-secondary">{{ order().cliente?.nombre || 'Sin nombre' }}</strong>
                @if (order().cliente?.telefono) {
                  · {{ order().cliente?.telefono }}
                }
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar"
            class="h-9 w-9 rounded-full bg-elevated hover:bg-border-subtle text-primary flex items-center justify-center cursor-pointer"
          >
            <i class="bx bx-x text-xl"></i>
          </button>
        </div>

        <!-- Aviso si falta teléfono -->
        @if (!hasValidPhone()) {
          <div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
            <i class="bx bx-info-circle text-base shrink-0 mt-0.5"></i>
            <span>Este cliente no tiene un teléfono válido cargado. Igual podés copiar el link o editar el mensaje antes de abrir WhatsApp.</span>
          </div>
        }

        <!-- Mensaje editable -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label for="ready-wa-message" class="text-xs font-tech font-bold uppercase tracking-wider text-secondary">
              Mensaje para WhatsApp
            </label>
            <button
              type="button"
              (click)="resetMessage()"
              class="text-[11px] font-semibold text-volt hover:underline cursor-pointer"
            >
              Restablecer texto
            </button>
          </div>
          <textarea
            id="ready-wa-message"
            rows="4"
            [ngModel]="messageText()"
            (ngModelChange)="messageText.set($event)"
            class="w-full rounded-2xl bg-elevated border border-border-subtle px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt resize-none leading-relaxed"
          ></textarea>
          <p class="text-[11px] text-muted">
            Podés agregar el horario de retiro o alguna aclaración. El link lleva al cliente a ver su orden
            @if ((order().evidencias?.length ?? 0) > 0) {
              con las {{ order().evidencias?.length }} {{ order().evidencias?.length === 1 ? 'foto' : 'fotos' }} subidas.
            } @else {
              y el resumen del trabajo.
            }
          </p>
        </div>

        <!-- Acciones principales WhatsApp -->
        <div class="space-y-2.5">
          <a
            [href]="waUrl()"
            target="_blank"
            rel="noopener"
            class="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-tech text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <i class="bx bxl-whatsapp text-2xl"></i>
            <span>Abrir WhatsApp y enviar</span>
          </a>

          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="copyOrderLink()"
              class="h-10 rounded-xl bg-elevated hover:bg-border-subtle border border-border-subtle text-xs font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <i class="bx text-base" [class.bx-check]="copied()" [class.bx-copy]="!copied()"></i>
              <span>{{ copied() ? 'Link copiado' : 'Copiar link' }}</span>
            </button>
            <button
              type="button"
              (click)="close.emit()"
              class="h-10 rounded-xl bg-elevated hover:bg-border-subtle border border-border-subtle text-xs font-semibold text-secondary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Cerrar</span>
            </button>
          </div>
        </div>

        <!-- Bloque opcional: publicar en galería pública -->
        <div class="pt-4 border-t border-border-subtle">
          <div class="rounded-2xl bg-surface border border-border-subtle p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-tech font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <i class="bx bx-images text-volt text-base"></i>
                <span>¿Sumar a la galería pública?</span>
              </p>
              <p class="text-[11px] text-muted mt-0.5">
                Mostrá este arreglo en la web (sin patente, nombre ni precios).
              </p>
            </div>
            <button
              type="button"
              (click)="publishToGallery.emit(order())"
              class="shrink-0 h-9 px-3.5 rounded-xl bg-volt/15 hover:bg-volt text-volt hover:text-white border border-volt/30 text-xs font-tech font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Publicar
            </button>
          </div>
        </div>
      </div>
    </app-modal-shell>
  `,
})
export class OrderReadyModalComponent implements OnDestroy {
  order = input.required<OrderCard>();
  close = output<void>();
  publishToGallery = output<OrderCard>();

  readonly messageText = signal('');
  readonly copied = signal(false);

  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  readonly vehicleLabel = computed(() => {
    const v = this.order().vehiculo;
    const base = [v?.marca, v?.modelo].filter(Boolean).join(' ').trim();
    return base ? `${base}${v?.patente ? ' · ' + v.patente : ''}` : this.order().codigoOrden;
  });

  readonly hasValidPhone = computed(() =>
    Boolean(normalizeArgentinaWhatsAppPhone(this.order().cliente?.telefono))
  );

  readonly waUrl = computed(() =>
    buildClientWhatsAppUrl(this.order().cliente?.telefono, this.messageText())
  );

  constructor() {
    effect(() => {
      const current = this.order();
      this.messageText.set(buildOrderReadyMessage(current));
    });
  }

  ngOnDestroy(): void {
    if (this.copyTimer) clearTimeout(this.copyTimer);
  }

  resetMessage(): void {
    this.messageText.set(buildOrderReadyMessage(this.order()));
  }

  async copyOrderLink(): Promise<void> {
    const link = `${window.location.origin}/orden/${this.order().hashToken}`;
    try {
      await navigator.clipboard.writeText(link);
      this.copied.set(true);
      if (this.copyTimer) clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.copied.set(false);
    }
  }
}
