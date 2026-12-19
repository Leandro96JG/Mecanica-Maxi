import {
  Component,
  ChangeDetectionStrategy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { A11yModule } from '@angular/cdk/a11y';
import { firstValueFrom } from 'rxjs';
import { OrdersService } from '../../core/services/orders.service';
import { MetodoPago, OrderCard } from '../../core/models/workshop.models';
import {
  buildClientWhatsAppUrl,
  buildOrderWhatsAppMessage,
} from '../../core/utils/whatsapp.utils';
import { OrderStatusTimelineComponent } from '../common/order-status-timeline.component';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { ConfirmDialogComponent } from '../common/confirm-dialog.component';
import { AdminWorkspaceService } from './admin-workspace.service';

@Component({
  selector: 'app-order-detail-drawer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    A11yModule,
    OrderStatusTimelineComponent,
    SkeletonCardComponent,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown.escape)': 'onEscape()' },
  template: `
    <div
      class="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      (click)="close.emit()"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        class="relative w-full max-w-xl h-full bg-surface border-l border-border-subtle shadow-2xl flex flex-col overflow-hidden"
        (click)="$event.stopPropagation()"
      >
        <header class="px-5 py-4 bg-carbon text-white flex items-center justify-between gap-3 border-b border-border-dark shrink-0">
          <div class="min-w-0">
            <span class="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Ficha interna de orden
            </span>
            <h2 id="drawer-title" class="font-display text-sm sm:text-base font-bold uppercase tracking-wider truncate">
              {{ detail()?.codigoOrden || 'Cargando...' }} · {{ detail()?.vehiculo?.patente || '' }}
            </h2>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar panel"
            class="h-10 w-10 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <div class="flex-1 overflow-y-auto p-5 space-y-5 text-primary">
          @if (isLoading()) {
            <app-skeleton-card variant="public-order" />
          } @else if (errorMsg()) {
            <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
              <span>{{ errorMsg() }}</span>
              <button
                type="button"
                (click)="loadDetail()"
                class="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          } @else if (detail(); as ord) {
            <!-- Vehículo + Cliente + Timeline -->
            <div class="rounded-2xl bg-card border border-border-subtle p-4 space-y-4">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span class="plate-badge text-xs">{{ ord.vehiculo?.patente || 'SIN PATENTE' }}</span>
                  <h3 class="mt-2 font-bold text-base text-primary">
                    {{ ord.vehiculo?.marca }} {{ ord.vehiculo?.modelo }}
                    @if (ord.vehiculo?.anio) { ({{ ord.vehiculo?.anio }}) }
                  </h3>
                  <p class="text-xs text-secondary mt-0.5">
                    Titular: <strong>{{ ord.cliente?.nombre }}</strong> · {{ ord.cliente?.telefono }}
                  </p>
                </div>
                <div class="text-right text-xs font-mono text-muted space-y-1">
                  <p>Ingreso: {{ ord.fechaIngreso | date:'dd/MM/yyyy' }}</p>
                  <p>{{ ord.kilometrajeIngreso | number }} km · Comb. {{ ord.nivelCombustible || '-' }}</p>
                  @if (ord.fechaEstimadaEntrega) {
                    <p class="text-volt font-bold">Entrega est.: {{ ord.fechaEstimadaEntrega | date:'dd/MM/yyyy' }}</p>
                  }
                  @if (ord.mecanico?.nombre) {
                    <p class="text-primary">Mecánico: {{ ord.mecanico?.nombre }}</p>
                  }
                </div>
              </div>

              <app-order-status-timeline [estado]="ord.estado" />

              @if (ord.observacionesRecepcion) {
                <div class="rounded-xl bg-elevated border border-border-subtle p-3 text-xs text-secondary">
                  <span class="font-bold text-primary block mb-0.5">Observaciones de recepción:</span>
                  {{ ord.observacionesRecepcion }}
                </div>
              }

              <div class="pt-2 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-3 gap-2">
                <a
                  [href]="whatsappUrl(ord)"
                  target="_blank"
                  rel="noopener"
                  class="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <i class="bx bxl-whatsapp text-lg"></i>
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  (click)="copyOrderLink(ord)"
                  class="h-10 px-3 rounded-xl bg-elevated hover:bg-border-subtle border border-border-subtle text-xs font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <i class="bx bx-copy text-base text-volt"></i>
                  <span>Copiar link</span>
                </button>
                <button
                  type="button"
                  (click)="publishToGallery(ord)"
                  class="h-10 px-3 rounded-xl bg-volt/10 hover:bg-volt text-volt hover:text-white border border-volt/25 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <i class="bx bx-images text-base"></i>
                  <span>A galería</span>
                </button>
              </div>
            </div>

            <!-- Resumen Financiero & Cobros / Señas (Fase 5) -->
            <div class="rounded-2xl bg-card border border-border-subtle p-4 space-y-4">
              <div class="flex items-center justify-between">
                <h3 class="font-tech text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <i class="bx bx-wallet text-volt text-lg"></i>
                  <span>Finanzas y Cobros / Señas</span>
                </h3>
                <a
                  [routerLink]="'/orden/' + ord.hashToken"
                  target="_blank"
                  class="text-xs font-semibold text-volt hover:underline inline-flex items-center gap-1"
                >
                  <span>Vista cliente</span>
                  <i class="bx bx-link-external"></i>
                </a>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="rounded-xl bg-elevated p-3 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">
                    {{ Number(ord.totalAprobado) > 0 ? 'Aprobado' : 'Cotizado' }}
                  </span>
                  <span class="font-mono text-sm sm:text-base font-bold text-primary">
                    $ {{ totalObjetivo() | number:'1.0-0' }}
                  </span>
                </div>
                <div class="rounded-xl bg-elevated p-3 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">Cobrado</span>
                  <span class="font-mono text-sm sm:text-base font-bold text-emerald-500">
                    $ {{ totalCobrado() | number:'1.0-0' }}
                  </span>
                </div>
                <div class="rounded-xl bg-elevated p-3 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">Saldo</span>
                  <span
                    class="font-mono text-sm sm:text-base font-bold"
                    [class]="saldoPendiente() > 0 ? 'text-amber-500' : 'text-emerald-500'"
                  >
                    $ {{ saldoPendiente() | number:'1.0-0' }}
                  </span>
                </div>
              </div>

              <!-- Lista de pagos registrados -->
              @if ((ord.pagos || []).length > 0) {
                <div class="divide-y divide-border-subtle rounded-xl border border-border-subtle overflow-hidden">
                  @for (p of ord.pagos || []; track p.id) {
                    <div class="px-3 py-2.5 bg-elevated flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="font-mono font-bold text-emerald-500">$ {{ Number(p.monto) | number:'1.0-0' }}</span>
                          <span class="px-2 py-0.5 rounded bg-card border border-border-subtle text-[10px] font-mono">
                            {{ p.metodo }}
                          </span>
                          @if (p.esSena) {
                            <span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">SEÑA</span>
                          }
                        </div>
                        <p class="text-[11px] text-muted mt-0.5 truncate">
                          {{ p.fechaPago | date:'dd/MM/yyyy HH:mm' }} @if (p.nota) { · {{ p.nota }} }
                        </p>
                      </div>
                      <button
                        type="button"
                        (click)="confirmDeletePaymentId.set(p.id)"
                        [disabled]="paymentBusy()"
                        aria-label="Eliminar pago"
                        class="h-10 w-10 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <i class="bx bx-trash text-lg"></i>
                      </button>
                    </div>
                  }
                </div>
              }

              <!-- Registrar nuevo cobro/seña -->
              @if (ord.estado !== 'CANCELADO') {
                <div class="rounded-xl bg-elevated border border-border-subtle p-3 space-y-2.5">
                  <p class="text-xs font-bold text-primary">Registrar cobro o seña</p>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="number"
                      inputmode="decimal"
                      [(ngModel)]="newPaymentMonto"
                      placeholder="Monto $"
                      class="h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                    />
                    <select
                      [(ngModel)]="newPaymentMetodo"
                      class="h-10 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-semibold text-primary focus:outline-none focus:border-volt"
                    >
                      <option value="EFECTIVO">Efectivo</option>
                      <option value="TRANSFERENCIA">Transferencia</option>
                      <option value="MERCADO_PAGO">Mercado Pago</option>
                      <option value="TARJETA_DEBITO">Tarjeta Débito</option>
                      <option value="TARJETA_CREDITO">Tarjeta Crédito</option>
                      <option value="OTRO">Otro</option>
                    </select>
                  </div>
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <label class="inline-flex items-center gap-2 text-xs text-secondary cursor-pointer">
                      <input type="checkbox" [(ngModel)]="newPaymentEsSena" class="h-4 w-4 accent-volt" />
                      <span>Es seña / adelanto</span>
                    </label>
                    <input
                      type="text"
                      [(ngModel)]="newPaymentNota"
                      placeholder="Nota opcional..."
                      class="flex-1 min-w-[140px] h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                    />
                    <button
                      type="button"
                      [disabled]="paymentBusy() || !newPaymentMonto || newPaymentMonto <= 0"
                      (click)="addPayment()"
                      class="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {{ paymentBusy() ? '...' : '+ Registrar' }}
                    </button>
                  </div>
                </div>
              }
            </div>

            <!-- Trabajos y Presupuesto -->
            <div class="rounded-2xl bg-card border border-border-subtle p-4 space-y-3">
              <h3 class="font-tech text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                <i class="bx bx-list-check text-volt text-lg"></i>
                <span>Trabajos ({{ (ord.motivos || []).length }})</span>
              </h3>
              @for (m of ord.motivos || []; track m.id) {
                <div class="rounded-xl bg-elevated border border-border-subtle p-3 space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-xs uppercase text-primary">{{ m.titulo }}</span>
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase"
                      [class]="
                        m.estado === 'APROBADO'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : m.estado === 'RECHAZADO'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      "
                    >
                      {{ m.estado }}
                    </span>
                  </div>
                  @for (it of m.items; track it.id) {
                    <div class="flex items-center justify-between text-xs text-secondary">
                      <span class="truncate">{{ it.cantidad }}x {{ it.descripcion }}</span>
                      <span class="font-mono font-semibold shrink-0 ml-2">$ {{ Number(it.subtotal) | number:'1.0-0' }}</span>
                    </div>
                  }
                </div>
              } @empty {
                <p class="text-xs text-muted">Todavía no se cargó presupuesto.</p>
              }
            </div>

            <!-- Firma digital -->
            @if (ord.firma) {
              <div class="rounded-2xl bg-card border border-emerald-500/30 p-4 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-emerald-500 uppercase">Firma digital certificada</span>
                  <span class="font-mono text-muted">{{ ord.firma.fechaHora | date:'dd/MM/yyyy HH:mm' }}</span>
                </div>
                <div class="rounded-xl bg-white p-3 flex justify-center">
                  <img [src]="ord.firma.firmaUrl" alt="Firma cliente" class="max-h-24 object-contain" />
                </div>
              </div>
            }
          }
        </div>
      </aside>
    </div>

    @if (confirmDeletePaymentId(); as payId) {
      <app-confirm-dialog
        title="¿Eliminar cobro?"
        message="Esta acción quitará el pago registrado del saldo de la orden."
        confirmLabel="Sí, eliminar"
        [busy]="paymentBusy()"
        (confirmed)="deletePayment(payId)"
        (cancelled)="confirmDeletePaymentId.set(null)"
      />
    }
  `,
})
export class OrderDetailDrawerComponent {
  private readonly ordersService = inject(OrdersService);
  private readonly ws = inject(AdminWorkspaceService);
  protected readonly Number = Number;

  orderId = input.required<string>();
  close = output<void>();
  orderUpdated = output<OrderCard>();

  whatsappUrl(ord: OrderCard): string {
    return buildClientWhatsAppUrl(
      ord.cliente?.telefono,
      buildOrderWhatsAppMessage(ord)
    );
  }

  async copyOrderLink(ord: OrderCard): Promise<void> {
    const link = `${window.location.origin}/orden/${ord.hashToken}`;
    try {
      await navigator.clipboard.writeText(link);
      this.ws.showToast('Link de orden copiado');
    } catch {
      this.ws.showToast('No se pudo copiar el link');
    }
  }

  publishToGallery(ord: OrderCard): void {
    this.close.emit();
    this.ws.openCreateTrabajo(ord);
  }

  readonly detail = signal<OrderCard | null>(null);
  readonly isLoading = signal(true);
  readonly errorMsg = signal('');
  readonly paymentBusy = signal(false);
  readonly confirmDeletePaymentId = signal<string | null>(null);

  newPaymentMonto: number | null = null;
  newPaymentMetodo: MetodoPago = 'EFECTIVO';
  newPaymentEsSena = false;
  newPaymentNota = '';

  readonly totalObjetivo = computed(() => {
    const ord = this.detail();
    if (!ord) return 0;
    const apr = Number(ord.totalAprobado || 0);
    return apr > 0 ? apr : Number(ord.totalCotizado || 0);
  });

  readonly totalCobrado = computed(() => {
    const ord = this.detail();
    return (ord?.pagos || []).reduce((acc, p) => acc + Number(p.monto || 0), 0);
  });

  readonly saldoPendiente = computed(() => Math.max(0, this.totalObjetivo() - this.totalCobrado()));

  constructor() {
    effect(() => {
      const id = this.orderId();
      if (id) {
        untracked(() => {
          void this.loadDetail(id);
        });
      }
    });
  }

  onEscape(): void {
    if (this.confirmDeletePaymentId()) {
      this.confirmDeletePaymentId.set(null);
      return;
    }
    this.close.emit();
  }

  async loadDetail(id = this.orderId()): Promise<void> {
    this.isLoading.set(true);
    this.errorMsg.set('');
    try {
      const ord = await firstValueFrom(this.ordersService.getOrderById(id));
      this.detail.set(ord);
    } catch {
      this.errorMsg.set('No se pudo cargar el detalle de la orden.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async addPayment(): Promise<void> {
    const ord = this.detail();
    if (!ord || !this.newPaymentMonto || this.newPaymentMonto <= 0) return;

    this.paymentBusy.set(true);
    try {
      const updated = await firstValueFrom(
        this.ordersService.addOrderPayment(ord.id, {
          monto: Number(this.newPaymentMonto),
          metodo: this.newPaymentMetodo,
          esSena: this.newPaymentEsSena,
          nota: this.newPaymentNota.trim() || undefined,
        })
      );
      this.detail.set(updated);
      this.orderUpdated.emit(updated);
      this.newPaymentMonto = null;
      this.newPaymentEsSena = false;
      this.newPaymentNota = '';
    } catch {
      this.ws.showToast('No se pudo registrar el pago');
    } finally {
      this.paymentBusy.set(false);
    }
  }

  async deletePayment(paymentId: string): Promise<void> {
    const ord = this.detail();
    if (!ord) return;

    this.paymentBusy.set(true);
    try {
      const updated = await firstValueFrom(
        this.ordersService.deleteOrderPayment(ord.id, paymentId)
      );
      this.detail.set(updated);
      this.orderUpdated.emit(updated);
      this.confirmDeletePaymentId.set(null);
    } catch {
      this.ws.showToast('No se pudo eliminar el pago');
    } finally {
      this.paymentBusy.set(false);
    }
  }
}
