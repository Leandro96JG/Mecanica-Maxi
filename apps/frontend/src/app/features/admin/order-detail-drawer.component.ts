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
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { MotivoIngreso, TipoItem } from '../../core/models/order.model';
import {
  AddAdditionalMotivoItemPayload,
  MetodoPago,
  OrderCard,
  metodoPagoLabel,
} from '../../core/models/workshop.models';
import {
  buildClientWhatsAppUrl,
  buildOrderWhatsAppMessage,
} from '../../core/utils/whatsapp.utils';
import { OrderStatusTimelineComponent } from '../common/order-status-timeline.component';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { ConfirmDialogComponent } from '../common/confirm-dialog.component';
import { AdminWorkspaceService } from './admin-workspace.service';

export interface AdditionalMotivoItemDraft {
  tipo: TipoItem;
  descripcion: string;
  precioUnitario: number | null;
  cantidad: number;
}

function createEmptyAdditionalItem(tipo: TipoItem = 'MANO_DE_OBRA'): AdditionalMotivoItemDraft {
  return {
    tipo,
    descripcion: '',
    precioUnitario: null,
    cantidad: 1,
  };
}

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

            <!-- Resumen Financiero & Cobros / Señas -->
            <div class="rounded-2xl bg-card border border-border-subtle p-4 space-y-4">
              <div class="flex items-center justify-between">
                <h3 class="font-tech text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <i class="bx bx-wallet text-volt text-lg"></i>
                  <span>Cobros y Señas</span>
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

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">Presupuestado</span>
                  <span class="font-mono text-sm font-bold text-primary">
                    $ {{ Number(ord.totalCotizado || 0) | number:'1.0-0' }}
                  </span>
                </div>
                <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">Aprobado</span>
                  <span class="font-mono text-sm font-bold text-primary">
                    $ {{ Number(ord.totalAprobado || 0) | number:'1.0-0' }}
                  </span>
                </div>
                <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">
                    Cobrado ({{ paymentCount() }})
                  </span>
                  <span class="font-mono text-sm font-bold text-emerald-500">
                    $ {{ totalCobrado() | number:'1.0-0' }}
                  </span>
                </div>
                <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                  <span class="block text-[10px] font-mono uppercase text-muted">Saldo pendiente</span>
                  <span
                    class="font-mono text-sm font-bold"
                    [class]="saldoPendiente() > 0 ? 'text-amber-500' : 'text-emerald-500'"
                  >
                    $ {{ saldoPendiente() | number:'1.0-0' }}
                  </span>
                </div>
              </div>

              @if (excedenteCobrado() > 0) {
                <div
                  role="alert"
                  class="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2"
                >
                  <i class="bx bx-error-circle text-base shrink-0 mt-0.5 text-amber-500"></i>
                  <span>
                    Cobraste <strong class="font-mono">$ {{ excedenteCobrado() | number:'1.0-0' }}</strong> más de lo aprobado. Revisá abajo si falta aprobar un trabajo o agregar un adicional.
                  </span>
                </div>
              }

              <!-- Lista de pagos registrados -->
              @if ((ord.pagos || []).length > 0) {
                <div class="divide-y divide-border-subtle rounded-xl border border-border-subtle overflow-hidden">
                  @for (p of ord.pagos || []; track p.id) {
                    <div class="px-3 py-2.5 bg-elevated flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-mono font-bold text-emerald-500">$ {{ Number(p.monto) | number:'1.0-0' }}</span>
                          <span class="px-2 py-0.5 rounded bg-card border border-border-subtle text-[10px] font-semibold">
                            {{ metodoLabel(p.metodo) }}
                          </span>
                          @if (p.esSena) {
                            <span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">SEÑA</span>
                          }
                        </div>
                        <p class="text-[11px] text-muted mt-0.5 truncate">
                          {{ p.fechaPago | date:'dd/MM/yyyy HH:mm' }} @if (p.nota) { · {{ p.nota }} }
                        </p>
                      </div>
                      @if (authService.isAdmin()) {
                        <button
                          type="button"
                          (click)="confirmDeletePaymentId.set(p.id)"
                          [disabled]="paymentBusy()"
                          aria-label="Eliminar pago"
                          class="h-10 w-10 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <i class="bx bx-trash text-lg"></i>
                        </button>
                      }
                    </div>
                  }
                </div>
              }

              <!-- Registrar nuevo cobro/seña -->
              @if (ord.estado !== 'CANCELADO') {
                <div class="rounded-xl bg-elevated border border-border-subtle p-3 space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-bold text-primary">Registrar cobro o seña</p>
                    @if (saldoPendiente() > 0) {
                      <button
                        type="button"
                        (click)="fillRemainingBalance()"
                        class="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        Completar saldo ($ {{ saldoPendiente() | number:'1.0-0' }})
                      </button>
                    }
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="number"
                      inputmode="decimal"
                      [ngModel]="newPaymentMonto()"
                      (ngModelChange)="onPaymentMontoChange($event)"
                      placeholder="Monto $"
                      aria-label="Monto del cobro"
                      class="h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                    />
                    <select
                      [ngModel]="newPaymentMetodo()"
                      (ngModelChange)="newPaymentMetodo.set($event)"
                      aria-label="Medio de pago"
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
                      <input
                        type="checkbox"
                        [ngModel]="newPaymentEsSena()"
                        (ngModelChange)="newPaymentEsSena.set($event)"
                        class="h-4 w-4 accent-volt"
                      />
                      <span>Es seña / adelanto</span>
                    </label>
                    <input
                      type="text"
                      [ngModel]="newPaymentNota()"
                      (ngModelChange)="newPaymentNota.set($event)"
                      placeholder="Nota opcional..."
                      aria-label="Nota del cobro"
                      class="flex-1 min-w-[140px] h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                    />
                    <button
                      type="button"
                      [disabled]="paymentBusy() || !canSubmitPayment()"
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
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-tech text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <i class="bx bx-list-check text-volt text-lg"></i>
                  <span>Trabajos ({{ (ord.motivos || []).length }})</span>
                </h3>
                @if (ord.estado !== 'CANCELADO') {
                  <button
                    type="button"
                    (click)="toggleAddMotivoForm()"
                    class="h-8 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    [class]="
                      showAddMotivoForm()
                        ? 'bg-elevated border-border-subtle text-secondary hover:text-primary'
                        : 'bg-volt/15 hover:bg-volt text-volt hover:text-white border-volt/30'
                    "
                  >
                    <i class="bx text-sm" [class.bx-x]="showAddMotivoForm()" [class.bx-plus]="!showAddMotivoForm()"></i>
                    <span>{{ showAddMotivoForm() ? 'Cerrar' : '+ Agregar trabajo adicional' }}</span>
                  </button>
                }
              </div>

              <!-- Formulario colapsable de trabajo adicional -->
              @if (showAddMotivoForm() && ord.estado !== 'CANCELADO') {
                <div class="rounded-xl bg-elevated border border-volt/35 p-3.5 space-y-3">
                  <div>
                    <p class="text-xs font-bold text-primary">Nuevo trabajo adicional</p>
                    <p class="text-[11px] text-muted">Se agrega ya aprobado al presupuesto de la orden.</p>
                  </div>

                  <div class="space-y-2">
                    <input
                      type="text"
                      [ngModel]="additionalTitulo()"
                      (ngModelChange)="additionalTitulo.set($event); additionalError.set('')"
                      placeholder="Título del trabajo (ej: Cambio de lámpara trasera) *"
                      aria-label="Título del trabajo adicional"
                      class="w-full h-10 px-3 rounded-lg bg-canvas border border-border-subtle text-xs font-semibold text-primary focus:outline-none focus:border-volt"
                    />
                    <input
                      type="text"
                      [ngModel]="additionalDiagnostico()"
                      (ngModelChange)="additionalDiagnostico.set($event)"
                      placeholder="Detalle o aclaración (opcional)"
                      aria-label="Detalle del trabajo adicional"
                      class="w-full h-9 px-3 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                    />
                  </div>

                  <div class="space-y-2">
                    @for (item of additionalItems(); track $index; let idx = $index) {
                      <div class="rounded-lg bg-card border border-border-subtle p-2.5 space-y-2">
                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <select
                            [ngModel]="item.tipo"
                            (ngModelChange)="updateAdditionalItem(idx, { tipo: $event })"
                            aria-label="Tipo de ítem"
                            class="sm:col-span-5 h-9 px-2 rounded-lg bg-canvas border border-border-subtle text-xs font-semibold text-primary focus:outline-none focus:border-volt"
                          >
                            <option value="MANO_DE_OBRA">Mano de obra</option>
                            <option value="REPUESTO">Repuesto</option>
                          </select>
                          <input
                            type="text"
                            [ngModel]="item.descripcion"
                            (ngModelChange)="updateAdditionalItem(idx, { descripcion: $event })"
                            placeholder="Descripción *"
                            aria-label="Descripción del ítem"
                            class="sm:col-span-7 h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                          />
                        </div>
                        <div class="grid grid-cols-12 gap-2 items-center">
                          <input
                            type="number"
                            inputmode="decimal"
                            [ngModel]="item.precioUnitario"
                            (ngModelChange)="updateAdditionalItemMonto(idx, $event)"
                            placeholder="Monto $"
                            aria-label="Monto unitario"
                            class="col-span-6 h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-primary focus:outline-none focus:border-volt"
                          />
                          <input
                            type="number"
                            inputmode="numeric"
                            min="1"
                            [ngModel]="item.cantidad"
                            (ngModelChange)="updateAdditionalItemCantidad(idx, $event)"
                            placeholder="Cant."
                            aria-label="Cantidad"
                            class="col-span-4 h-9 px-2 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-center text-primary focus:outline-none focus:border-volt"
                          />
                          <div class="col-span-2 flex justify-end">
                            @if (additionalItems().length > 1) {
                              <button
                                type="button"
                                (click)="removeAdditionalItem(idx)"
                                aria-label="Quitar ítem"
                                class="h-9 w-9 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                              >
                                <i class="bx bx-x text-lg"></i>
                              </button>
                            }
                          </div>
                        </div>
                      </div>
                    }
                  </div>

                  @if (additionalError()) {
                    <p class="text-xs text-rose-500 font-semibold">{{ additionalError() }}</p>
                  }

                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      (click)="addAdditionalItemRow()"
                      class="h-8 px-2.5 rounded-lg text-xs font-bold text-volt hover:bg-volt/10 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <i class="bx bx-plus text-sm"></i>
                      <span>Otro ítem</span>
                    </button>

                    <div class="flex items-center gap-2 ml-auto">
                      <span class="font-mono text-xs font-bold text-primary">
                        $ {{ additionalDraftTotal() | number:'1.0-0' }}
                      </span>
                      <button
                        type="button"
                        [disabled]="additionalBusy() || !canSubmitAdditionalMotivo()"
                        (click)="submitAdditionalMotivo()"
                        class="h-9 px-4 rounded-lg bg-volt hover:bg-volt-hover text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        {{ additionalBusy() ? 'Guardando...' : 'Guardar adicional' }}
                      </button>
                    </div>
                  </div>
                </div>
              }

              @for (m of ord.motivos || []; track m.id) {
                <div class="rounded-xl bg-elevated border border-border-subtle p-3 space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                      <span class="font-bold text-xs uppercase text-primary block">{{ m.titulo }}</span>
                      @if (m.diagnostico) {
                        <span class="text-[11px] text-muted block">{{ m.diagnostico }}</span>
                      }
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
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
                        {{ motivoEstadoLabel(m.estado) }}
                      </span>

                      @if (ord.estado !== 'CANCELADO') {
                        @if (m.estado === 'APROBADO') {
                          <button
                            type="button"
                            [disabled]="busyMotivoId() === m.id"
                            (click)="toggleMotivoEstado(m, 'RECHAZADO')"
                            class="h-7 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[11px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {{ busyMotivoId() === m.id ? '...' : 'Quitar' }}
                          </button>
                        } @else {
                          <button
                            type="button"
                            [disabled]="busyMotivoId() === m.id"
                            (click)="toggleMotivoEstado(m, 'APROBADO')"
                            class="h-7 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-400 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {{ busyMotivoId() === m.id ? '...' : 'Aprobar trabajo' }}
                          </button>
                        }
                      }
                    </div>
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

            <!-- Firma del cliente -->
            @if (ord.firma) {
              <div class="rounded-2xl bg-card border border-emerald-500/30 p-4 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-emerald-500 uppercase">Firma del cliente</span>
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
  readonly authService = inject(AuthService);
  protected readonly Number = Number;

  orderId = input.required<string>();
  close = output<void>();
  orderUpdated = output<OrderCard>();

  readonly detail = signal<OrderCard | null>(null);
  readonly isLoading = signal(true);
  readonly errorMsg = signal('');
  readonly paymentBusy = signal(false);
  readonly confirmDeletePaymentId = signal<string | null>(null);

  // Payment form signals
  readonly newPaymentMonto = signal<number | null>(null);
  readonly newPaymentMetodo = signal<MetodoPago>('EFECTIVO');
  readonly newPaymentEsSena = signal<boolean>(false);
  readonly newPaymentNota = signal<string>('');

  // Post-signature motivo management signals
  readonly busyMotivoId = signal<string | null>(null);
  readonly showAddMotivoForm = signal(false);
  readonly additionalTitulo = signal('');
  readonly additionalDiagnostico = signal('');
  readonly additionalItems = signal<AdditionalMotivoItemDraft[]>([createEmptyAdditionalItem()]);
  readonly additionalBusy = signal(false);
  readonly additionalError = signal('');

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

  readonly paymentCount = computed(() => (this.detail()?.pagos || []).length);

  readonly saldoPendiente = computed(() => Math.max(0, this.totalObjetivo() - this.totalCobrado()));

  readonly excedenteCobrado = computed(() =>
    Math.max(0, this.totalCobrado() - this.totalObjetivo())
  );

  readonly canSubmitPayment = computed(() => {
    const monto = this.newPaymentMonto();
    return monto !== null && Number.isFinite(monto) && monto > 0;
  });

  readonly additionalDraftTotal = computed(() =>
    this.additionalItems().reduce((acc, it) => {
      const price = Math.max(0, Number(it.precioUnitario) || 0);
      const qty = Math.max(1, Number(it.cantidad) || 1);
      return acc + price * qty;
    }, 0)
  );

  readonly canSubmitAdditionalMotivo = computed(() => {
    if (this.additionalTitulo().trim().length < 2) return false;
    return this.additionalItems().some(
      (it) =>
        it.descripcion.trim().length > 0 &&
        it.precioUnitario !== null &&
        Number.isFinite(Number(it.precioUnitario)) &&
        Number(it.precioUnitario) >= 0 &&
        Number(it.cantidad) >= 1
    );
  });

  constructor() {
    effect(() => {
      const id = this.orderId();
      if (id) {
        untracked(() => {
          this.resetForms();
          void this.loadDetail(id);
        });
      }
    });
  }

  private resetForms(): void {
    this.newPaymentMonto.set(null);
    this.newPaymentMetodo.set('EFECTIVO');
    this.newPaymentEsSena.set(false);
    this.newPaymentNota.set('');
    this.confirmDeletePaymentId.set(null);
    this.resetAdditionalMotivoForm();
    this.showAddMotivoForm.set(false);
  }

  private resetAdditionalMotivoForm(): void {
    this.additionalTitulo.set('');
    this.additionalDiagnostico.set('');
    this.additionalItems.set([createEmptyAdditionalItem()]);
    this.additionalError.set('');
  }

  metodoLabel(metodo: MetodoPago): string {
    return metodoPagoLabel(metodo);
  }

  motivoEstadoLabel(estado: MotivoIngreso['estado']): string {
    switch (estado) {
      case 'APROBADO':
        return 'Aprobado';
      case 'RECHAZADO':
        return 'Rechazado';
      case 'PENDIENTE':
      default:
        return 'Pendiente';
    }
  }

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

  onEscape(): void {
    if (this.confirmDeletePaymentId()) {
      this.confirmDeletePaymentId.set(null);
      return;
    }
    this.close.emit();
  }

  onPaymentMontoChange(val: number | string | null): void {
    if (val === '' || val === null || val === undefined) {
      this.newPaymentMonto.set(null);
      return;
    }
    const parsed = Number(val);
    this.newPaymentMonto.set(Number.isFinite(parsed) ? parsed : null);
  }

  fillRemainingBalance(): void {
    const saldo = this.saldoPendiente();
    if (saldo <= 0) return;
    this.newPaymentMonto.set(saldo);
    this.newPaymentEsSena.set(false);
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
    const monto = this.newPaymentMonto();
    if (!ord || monto === null || monto <= 0) return;

    this.paymentBusy.set(true);
    try {
      const updated = await firstValueFrom(
        this.ordersService.addOrderPayment(ord.id, {
          monto: Number(monto),
          metodo: this.newPaymentMetodo(),
          esSena: this.newPaymentEsSena(),
          nota: this.newPaymentNota().trim() || undefined,
        })
      );
      this.detail.set(updated);
      this.orderUpdated.emit(updated);
      this.newPaymentMonto.set(null);
      this.newPaymentEsSena.set(false);
      this.newPaymentNota.set('');
      this.ws.showToast('Cobro registrado');
    } catch {
      this.ws.showToast('No se pudo registrar el cobro');
    } finally {
      this.paymentBusy.set(false);
    }
  }

  async deletePayment(paymentId: string): Promise<void> {
    const ord = this.detail();
    if (!ord || !this.authService.isAdmin()) return;

    this.paymentBusy.set(true);
    try {
      const updated = await firstValueFrom(
        this.ordersService.deleteOrderPayment(ord.id, paymentId)
      );
      this.detail.set(updated);
      this.orderUpdated.emit(updated);
      this.confirmDeletePaymentId.set(null);
      this.ws.showToast('Cobro eliminado');
    } catch {
      this.ws.showToast('No se pudo eliminar el cobro');
    } finally {
      this.paymentBusy.set(false);
    }
  }

  async toggleMotivoEstado(
    motivo: MotivoIngreso,
    nextEstado: 'APROBADO' | 'RECHAZADO'
  ): Promise<void> {
    const ord = this.detail();
    if (!ord || ord.estado === 'CANCELADO') return;

    this.busyMotivoId.set(motivo.id);
    try {
      const updated = await firstValueFrom(
        this.ordersService.updateMotivoEstado(ord.id, motivo.id, nextEstado)
      );
      this.detail.set(updated);
      this.orderUpdated.emit(updated);
      this.ws.showToast(
        nextEstado === 'APROBADO' ? 'Trabajo aprobado' : 'Trabajo quitado del presupuesto'
      );
    } catch {
      this.ws.showToast('No se pudo actualizar el trabajo');
    } finally {
      this.busyMotivoId.set(null);
    }
  }

  toggleAddMotivoForm(): void {
    const next = !this.showAddMotivoForm();
    this.showAddMotivoForm.set(next);
    if (!next) {
      this.resetAdditionalMotivoForm();
    }
  }

  addAdditionalItemRow(): void {
    this.additionalItems.update((list) => [...list, createEmptyAdditionalItem('REPUESTO')]);
  }

  removeAdditionalItem(index: number): void {
    this.additionalItems.update((list) =>
      list.length > 1 ? list.filter((_, i) => i !== index) : list
    );
  }

  updateAdditionalItem(index: number, patch: Partial<AdditionalMotivoItemDraft>): void {
    this.additionalError.set('');
    this.additionalItems.update((list) =>
      list.map((it, i) => (i === index ? { ...it, ...patch } : it))
    );
  }

  updateAdditionalItemMonto(index: number, val: number | string | null): void {
    const parsed = val === '' || val === null || val === undefined ? null : Number(val);
    this.updateAdditionalItem(index, {
      precioUnitario: parsed !== null && Number.isFinite(parsed) ? parsed : null,
    });
  }

  updateAdditionalItemCantidad(index: number, val: number | string | null): void {
    const parsed = Math.max(1, Math.trunc(Number(val) || 1));
    this.updateAdditionalItem(index, { cantidad: parsed });
  }

  async submitAdditionalMotivo(): Promise<void> {
    const ord = this.detail();
    if (!ord || ord.estado === 'CANCELADO') return;

    const titulo = this.additionalTitulo().trim();
    const validItems: AddAdditionalMotivoItemPayload[] = this.additionalItems()
      .filter(
        (it) =>
          it.descripcion.trim().length > 0 &&
          it.precioUnitario !== null &&
          Number.isFinite(Number(it.precioUnitario)) &&
          Number(it.precioUnitario) >= 0
      )
      .map((it) => ({
        tipo: it.tipo,
        descripcion: it.descripcion.trim(),
        precioUnitario: Number(it.precioUnitario),
        cantidad: Math.max(1, Math.trunc(Number(it.cantidad) || 1)),
      }));

    if (titulo.length < 2 || validItems.length === 0) {
      this.additionalError.set('Completá el título (mínimo 2 letras) y al menos un ítem con descripción y monto.');
      return;
    }

    this.additionalBusy.set(true);
    this.additionalError.set('');
    try {
      const updated = await firstValueFrom(
        this.ordersService.addAdditionalMotivo(ord.id, {
          titulo,
          diagnostico: this.additionalDiagnostico().trim() || undefined,
          items: validItems,
        })
      );
      this.detail.set(updated);
      this.orderUpdated.emit(updated);
      this.resetAdditionalMotivoForm();
      this.showAddMotivoForm.set(false);
      this.ws.showToast('Trabajo adicional agregado');
    } catch {
      this.additionalError.set('No se pudo agregar el trabajo adicional. Probá de nuevo.');
      this.ws.showToast('No se pudo agregar el trabajo adicional');
    } finally {
      this.additionalBusy.set(false);
    }
  }
}
