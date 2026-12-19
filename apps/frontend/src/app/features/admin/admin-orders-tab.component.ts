import { Component, ChangeDetectionStrategy, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { EstadoOrden } from '../../core/models/order.model';
import { OrderCard } from '../../core/models/workshop.models';
import {
  buildClientWhatsAppUrl,
  buildOrderWhatsAppMessage,
} from '../../core/utils/whatsapp.utils';
import { AdminWorkspaceService } from './admin-workspace.service';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { ConfirmDialogComponent } from '../common/confirm-dialog.component';

export type OrderFilter =
  | 'activos'
  | 'sin_presupuesto'
  | 'esperando_firma'
  | 'en_reparacion'
  | 'listos'
  | 'pendientes'
  | 'aprobados'
  | 'entregados'
  | 'cancelados'
  | 'todos';

@Component({
  selector: 'app-admin-orders-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SkeletonCardComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
  template: `
    <section class="fade-up space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-volt telemetry-beacon inline-block"></span>
            <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-volt">Taller hoy</span>
          </div>
          <h1 class="font-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-primary">
            Autos en el <span class="text-volt">Taller</span>
          </h1>
          <p class="text-xs sm:text-sm text-muted">
            {{ ws.ordersList().length }} cargadas
            @if (ws.totalOrdersCount() > ws.ordersList().length) {
              de {{ ws.totalOrdersCount() }} en total
            }
          </p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            (click)="refreshOrders()"
            [disabled]="ws.isLoadingOrders()"
            aria-label="Actualizar lista"
            title="Actualizar lista"
            class="h-11 w-11 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            <i class="bx bx-refresh text-xl" [class.bx-spin]="ws.isLoadingOrders()"></i>
          </button>
        </div>
      </div>

      <!-- Bento Grid Superior: 4 KPIs de Telemetría + Tarjeta Carbon Hero -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div class="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            (click)="toggleKpiFilter('sin_presupuesto')"
            [attr.aria-pressed]="orderFilter() === 'sin_presupuesto'"
            class="rounded-2xl bg-card border p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between"
            [class.border-amber-500]="orderFilter() === 'sin_presupuesto'"
            [class.ring-2]="orderFilter() === 'sin_presupuesto'"
            [class.ring-amber-500/30]="orderFilter() === 'sin_presupuesto'"
            [class.border-border-subtle]="orderFilter() !== 'sin_presupuesto'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-tech uppercase tracking-wider text-muted">Sin presupuesto</span>
              <span class="h-7 w-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm">
                <i class="bx bx-time-five"></i>
              </span>
            </div>
            <span class="mt-2 block font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">{{ cockpitCounts().sinPresupuesto }}</span>
          </button>

          <button
            type="button"
            (click)="toggleKpiFilter('esperando_firma')"
            [attr.aria-pressed]="orderFilter() === 'esperando_firma'"
            class="rounded-2xl bg-card border p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between"
            [class.border-volt]="orderFilter() === 'esperando_firma'"
            [class.ring-2]="orderFilter() === 'esperando_firma'"
            [class.ring-volt/30]="orderFilter() === 'esperando_firma'"
            [class.border-border-subtle]="orderFilter() !== 'esperando_firma'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-tech uppercase tracking-wider text-muted">Esperando firma</span>
              <span class="h-7 w-7 rounded-lg bg-volt/15 text-volt flex items-center justify-center text-sm">
                <i class="bx bx-pen"></i>
              </span>
            </div>
            <span class="mt-2 block font-mono text-2xl font-bold text-volt">{{ cockpitCounts().esperandoFirma }}</span>
          </button>

          <button
            type="button"
            (click)="toggleKpiFilter('en_reparacion')"
            [attr.aria-pressed]="orderFilter() === 'en_reparacion'"
            class="rounded-2xl bg-card border p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between"
            [class.border-sky-500]="orderFilter() === 'en_reparacion'"
            [class.ring-2]="orderFilter() === 'en_reparacion'"
            [class.ring-sky-500/30]="orderFilter() === 'en_reparacion'"
            [class.border-border-subtle]="orderFilter() !== 'en_reparacion'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-tech uppercase tracking-wider text-muted">En reparación</span>
              <span class="h-7 w-7 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center text-sm">
                <i class="bx bx-wrench"></i>
              </span>
            </div>
            <span class="mt-2 block font-mono text-2xl font-bold text-sky-600 dark:text-sky-400">{{ cockpitCounts().enReparacion }}</span>
          </button>

          <button
            type="button"
            (click)="toggleKpiFilter('listos')"
            [attr.aria-pressed]="orderFilter() === 'listos'"
            class="rounded-2xl bg-card border p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between"
            [class.border-emerald-500]="orderFilter() === 'listos'"
            [class.ring-2]="orderFilter() === 'listos'"
            [class.ring-emerald-500/30]="orderFilter() === 'listos'"
            [class.border-border-subtle]="orderFilter() !== 'listos'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-tech uppercase tracking-wider text-muted">Listos retirar</span>
              <span class="h-7 w-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm">
                <i class="bx bx-check-double"></i>
              </span>
            </div>
            <span class="mt-2 block font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">{{ cockpitCounts().listos }}</span>
          </button>
        </div>

        <!-- Tarjeta Carbon Bento Hero: Acción Rápida + Resumen Mensual -->
        <div class="lg:col-span-4 rounded-2xl bg-carbon-grid text-white border border-border-dark p-4 flex flex-col justify-between gap-3 shadow-cockpit-depth">
          <div class="flex items-center justify-between gap-2">
            <div>
              <span class="font-tech text-[10px] uppercase tracking-widest text-zinc-400 block">Resumen de hoy</span>
              <span class="font-mono text-sm font-bold text-white">
                {{ filterCounts().activos }} en curso
              </span>
            </div>
            @if (authService.isAdmin() && ws.monthlyStats(); as stats) {
              <a
                routerLink="/admin/metricas"
                class="text-right group"
                title="Ver Números del mes"
              >
                <span class="block text-[10px] font-tech uppercase tracking-wider text-zinc-400">
                  Cobrado este mes
                </span>
                <span class="block font-mono text-base font-bold text-emerald-400 group-hover:underline">
                  $ {{ stats.resumen.totalCobradoMes | number:'1.0-0' }}
                </span>
                <span class="block text-[10px] font-mono text-zinc-400">
                  Aprobado $ {{ stats.resumen.montoAprobadoTotal | number:'1.0-0' }} · Ver →
                </span>
              </a>
            }
          </div>

          <button
            type="button"
            (click)="ws.openNewOrderModal()"
            class="w-full h-11 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-tech font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-volt-glow active:scale-[0.98] transition-all cursor-pointer"
          >
            <i class="bx bx-plus text-xl"></i>
            <span>Nuevo ingreso</span>
          </button>
        </div>
      </div>

      <!-- Buscador + Filtro por mecánico -->
      <div class="flex flex-col sm:flex-row gap-2.5">
        <div class="relative flex-1">
          <i class="bx bx-search text-lg text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
          <input
            type="text"
            [ngModel]="orderSearchInput()"
            (ngModelChange)="onSearchInput($event)"
            placeholder="Buscar patente, cliente, código o modelo..."
            aria-label="Buscar orden"
            class="w-full h-11 pl-10 pr-10 rounded-xl bg-card border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt"
          />
          @if (orderSearchInput()) {
            <button
              type="button"
              (click)="onSearchInput('')"
              aria-label="Limpiar búsqueda"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg text-muted hover:text-primary flex items-center justify-center cursor-pointer"
            >
              <i class="bx bx-x text-xl"></i>
            </button>
          }
        </div>

        @if (ws.mechanics().length > 0) {
          <select
            [ngModel]="selectedMechanicId()"
            (ngModelChange)="selectedMechanicId.set($event)"
            aria-label="Filtrar por mecánico"
            class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt sm:w-52"
          >
            <option value="">Todos los mecánicos</option>
            @for (m of ws.mechanics(); track m.id) {
              <option [value]="m.id">{{ m.nombre }}</option>
            }
          </select>
        }
      </div>

      <!-- Filtros -->
      <div class="flex gap-2 overflow-x-auto pb-1 max-w-full">
        @for (f of filters; track f.id) {
          <button
            type="button"
            (click)="orderFilter.set(f.id)"
            class="h-10 px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap border transition-colors duration-200 cursor-pointer"
            [class.bg-volt]="orderFilter() === f.id"
            [class.text-white]="orderFilter() === f.id"
            [class.border-volt]="orderFilter() === f.id"
            [class.bg-card]="orderFilter() !== f.id"
            [class.text-secondary]="orderFilter() !== f.id"
            [class.border-border-subtle]="orderFilter() !== f.id"
          >
            {{ f.label }} ({{ filterCounts()[f.id] }})
          </button>
        }
      </div>

      @if (ws.ordersError()) {
        <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center justify-between gap-3 text-sm text-rose-600 dark:text-rose-400">
          <span>{{ ws.ordersError() }}</span>
          <button
            type="button"
            (click)="refreshOrders()"
            class="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      }

      <!-- Lista de autos -->
      @if (ws.isLoadingOrders() && ws.ordersList().length === 0) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <app-skeleton-card variant="order-card" [count]="4" />
        </div>
      } @else if (filteredOrders().length > 0) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (ord of filteredOrders(); track ord.id) {
            <article
              class="fade-up relative rounded-2xl bg-card border border-border-subtle p-4 flex flex-col gap-3 hover:border-volt/40 transition-colors"
              [class.z-20]="openMenuOrderId() === ord.id"
            >
              <div class="flex items-start justify-between gap-2 relative order-menu-zone">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="plate-badge text-xs shrink-0">{{ ord.vehiculo?.patente || 'SIN PATENTE' }}</span>
                  @if (agingWarning(ord); as warn) {
                    <span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold whitespace-nowrap">
                      {{ warn }}
                    </span>
                  }
                </div>
                <div class="flex items-center gap-1.5">
                  <span
                    class="px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap"
                    [class]="getStatusBadgeClass(ord)"
                  >
                    {{ getOrderListBadge(ord) }}
                  </span>
                  <button
                    type="button"
                    (click)="toggleOrderMenu(ord.id)"
                    aria-label="Más opciones"
                    title="Más opciones"
                    class="h-10 w-10 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle flex items-center justify-center text-secondary hover:text-primary transition-colors cursor-pointer"
                  >
                    <i class="bx bx-dots-vertical-rounded text-lg"></i>
                  </button>
                </div>

                @if (openMenuOrderId() === ord.id) {
                  <div class="absolute right-0 top-10 z-20 w-56 rounded-2xl bg-surface border border-border-subtle shadow-2xl p-1.5 space-y-1">
                    <button
                      type="button"
                      (click)="openMenuOrderId.set(null); ws.openDetailDrawer(ord)"
                      class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-primary hover:bg-elevated flex items-center gap-2 cursor-pointer"
                    >
                      <i class="bx bx-wallet text-base text-emerald-500"></i>
                      <span>Detalle y Cobros / Señas</span>
                    </button>
                    <button
                      type="button"
                      (click)="openEditDetailsFromOrder(ord)"
                      class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-primary hover:bg-elevated flex items-center gap-2 cursor-pointer"
                    >
                      <i class="bx bx-edit-alt text-base text-volt"></i>
                      <span>Editar WhatsApp / auto</span>
                    </button>
                    <button
                      type="button"
                      (click)="copyOrderLink(ord)"
                      class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-primary hover:bg-elevated flex items-center gap-2 cursor-pointer"
                    >
                      <i class="bx bx-copy text-base text-volt"></i>
                      <span>Copiar link</span>
                    </button>
                    <button
                      type="button"
                      (click)="openMenuOrderId.set(null); ws.openCreateTrabajo(ord)"
                      class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-primary hover:bg-elevated flex items-center gap-2 cursor-pointer"
                    >
                      <i class="bx bx-images text-base text-emerald-500"></i>
                      <span>Publicar en galería</span>
                    </button>
                    @if (ws.previousStatusOf(ord); as prev) {
                      <button
                        type="button"
                        (click)="revertOrderStatus(ord, prev.status)"
                        class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-primary hover:bg-elevated flex items-center gap-2 cursor-pointer"
                      >
                        <i class="bx bx-undo text-base text-amber-500"></i>
                        <span>Volver a {{ prev.label }}</span>
                      </button>
                    }
                    @if (canCancelOrder(ord)) {
                      <button
                        type="button"
                        (click)="requestOrderRemoval(ord, 'cancel')"
                        class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-amber-500 hover:bg-amber-500/10 flex items-center gap-2 cursor-pointer"
                      >
                        <i class="bx bx-block text-base"></i>
                        <span>Cancelar orden</span>
                      </button>
                    }
                    @if (canDeleteOrder(ord)) {
                      <button
                        type="button"
                        (click)="requestOrderRemoval(ord, 'delete')"
                        class="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-rose-500 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                      >
                        <i class="bx bx-trash text-base"></i>
                        <span>Eliminar orden</span>
                      </button>
                    }
                  </div>
                }
              </div>

              <div class="min-w-0 flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <h2 class="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-primary truncate">
                    {{ ord.vehiculo?.marca }} {{ ord.vehiculo?.modelo }}
                  </h2>
                  <p class="text-sm text-secondary truncate">
                    <i class="bx bx-user align-middle"></i>
                    {{ ord.cliente?.nombre || 'Cliente sin nombre' }}
                    @if (ord.mecanico?.nombre) {
                      <span class="text-xs text-muted"> · Mec: {{ ord.mecanico?.nombre }}</span>
                    }
                  </p>
                </div>
                <button
                  type="button"
                  (click)="ws.openDetailDrawer(ord)"
                  class="min-h-[38px] px-3 py-1.5 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs font-bold text-primary shrink-0 cursor-pointer"
                >
                  Detalle
                </button>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-end justify-between gap-2">
                  <div>
                    <span class="block text-xs text-muted">
                      {{ ws.isOrderApproved(ord) ? 'Aprobado' : (ws.hasMotivos(ord) ? 'Presupuesto' : 'Ingreso registrado') }}
                    </span>
                    @if (ws.hasMotivos(ord) || ws.isOrderApproved(ord)) {
                      <span class="text-xl font-bold text-primary font-mono">
                        $ {{ (ws.isOrderApproved(ord) ? ord.totalAprobado : ord.totalCotizado) | number:'1.0-0' }}
                      </span>
                    } @else {
                      <span class="text-sm font-semibold text-secondary">Sin presupuesto todavía</span>
                    }
                  </div>
                  <div class="text-right text-xs space-y-0.5">
                    @if (ws.getTotalCobrado(ord) > 0) {
                      <span class="block text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                        Cobrado $ {{ ws.getTotalCobrado(ord) | number:'1.0-0' }}
                        @if ((ord.pagos?.length || 0) > 0) {
                          <span class="font-sans font-normal text-muted">
                            ({{ ord.pagos?.length }} {{ ord.pagos?.length === 1 ? 'cobro' : 'cobros' }})
                          </span>
                        }
                      </span>
                    }
                    @if (isOverpaid(ord)) {
                      <span class="inline-block px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                        Cobrado supera aprobado
                      </span>
                    }
                    @if (ws.isOrderPartiallyApproved(ord)) {
                      <span class="block text-muted">de $ {{ ord.totalCotizado | number:'1.0-0' }}</span>
                    }
                  </div>
                </div>

                @if (ws.isOrderApproved(ord) && paymentProgressPct(ord); as pct) {
                  <div class="h-1.5 w-full rounded-full bg-elevated overflow-hidden" [title]="'Cobrado ' + pct + '%'">
                    <div class="h-full rounded-full bg-emerald-500 transition-all duration-300" [style.width.%]="pct"></div>
                  </div>
                }
              </div>

              @if (ord.evidencias; as evs) {
                @if (evs.length > 0) {
                  <button
                    type="button"
                    (click)="ws.openPhotos(ord)"
                    class="flex items-center gap-2 p-2 rounded-xl bg-vehicle-stage border border-border-subtle transition-colors text-left cursor-pointer"
                  >
                    <div class="flex -space-x-2 shrink-0">
                      @for (ev of evs.slice(0, 3); track ev.id) {
                        <img
                          [src]="optimizeThumb(ev.url)"
                          alt=""
                          width="36"
                          height="36"
                          loading="lazy"
                          class="h-9 w-9 rounded-lg object-cover border-2 border-card bg-canvas"
                        />
                      }
                    </div>
                    <span class="text-xs font-semibold text-primary flex-1 truncate">
                      {{ evs.length }} {{ evs.length === 1 ? 'foto guardada' : 'fotos guardadas' }}
                    </span>
                    <span class="text-xs font-bold text-volt shrink-0">Ver / sumar</span>
                  </button>
                }
              }

              <!-- Acción principal según estado del auto -->
              @if (!ws.isOrderApproved(ord) && ord.estado !== 'CANCELADO' && !ws.hasMotivos(ord)) {
                <button
                  type="button"
                  (click)="ws.openBudget(ord)"
                  class="h-12 rounded-xl bg-volt hover:bg-volt-hover text-white text-base font-bold flex items-center justify-center gap-2 shadow-volt-glow active:scale-[0.98] transition-all cursor-pointer"
                >
                  <i class="bx bx-receipt text-xl"></i>
                  <span>Cargar presupuesto</span>
                </button>
              } @else if (ord.estado === 'APROBADO') {
                <button
                  type="button"
                  [disabled]="statusUpdatingId() === ord.id"
                  (click)="changeOrderStatus(ord, 'EN_REPARACION')"
                  class="h-12 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-base font-bold flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer"
                >
                  <i class="bx bx-wrench text-xl"></i>
                  <span>{{ statusUpdatingId() === ord.id ? 'Actualizando...' : 'Pasar a reparación' }}</span>
                </button>
              } @else if (ord.estado === 'EN_REPARACION') {
                <button
                  type="button"
                  [disabled]="statusUpdatingId() === ord.id"
                  (click)="changeOrderStatus(ord, 'LISTO')"
                  class="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-bold flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer"
                >
                  <i class="bx bx-check-double text-2xl"></i>
                  <span>{{ statusUpdatingId() === ord.id ? 'Actualizando...' : 'Marcar listo para retirar' }}</span>
                </button>
              } @else if (ord.estado === 'LISTO') {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    [href]="whatsappUrl(ord)"
                    target="_blank"
                    rel="noopener"
                    class="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                  >
                    <i class="bx bxl-whatsapp text-2xl"></i>
                    <span>Avisar auto listo</span>
                  </a>
                  <button
                    type="button"
                    [disabled]="statusUpdatingId() === ord.id"
                    (click)="changeOrderStatus(ord, 'ENTREGADO')"
                    class="h-12 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-primary text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    <i class="bx bx-car text-xl text-emerald-500"></i>
                    <span>{{ statusUpdatingId() === ord.id ? '...' : 'Marcar entregado' }}</span>
                  </button>
                </div>
              } @else if (ord.estado === 'ENTREGADO') {
                <a
                  [href]="whatsappUrl(ord)"
                  target="_blank"
                  rel="noopener"
                  class="h-11 rounded-xl bg-emerald-500/15 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-400 hover:text-white border border-emerald-500/30 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <i class="bx bxl-whatsapp text-xl"></i>
                  <span>Reenviar resumen por WhatsApp</span>
                </a>
              } @else if (ord.estado !== 'CANCELADO') {
                <a
                  [href]="whatsappUrl(ord)"
                  target="_blank"
                  rel="noopener"
                  class="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                >
                  <i class="bx bxl-whatsapp text-2xl"></i>
                  <span>Enviar por WhatsApp</span>
                </a>
              }

              <div
                class="grid gap-2"
                [class.grid-cols-2]="canEditBudget(ord)"
                [class.sm:grid-cols-4]="canEditBudget(ord)"
                [class.grid-cols-3]="!canEditBudget(ord)"
              >
                <button
                  type="button"
                  (click)="ws.openPhotos(ord)"
                  class="h-11 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs sm:text-sm font-semibold text-primary flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <i class="bx bx-camera text-base sm:text-lg text-volt"></i>
                  <span>Fotos ({{ ord.evidencias?.length || 0 }})</span>
                </button>
                @if (canEditBudget(ord)) {
                  <button
                    type="button"
                    (click)="ws.openBudget(ord)"
                    class="h-11 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs sm:text-sm font-semibold text-primary flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <i class="bx bx-edit text-base sm:text-lg text-volt"></i>
                    <span>Editar</span>
                  </button>
                }
                <button
                  type="button"
                  (click)="ws.openPdf(ord)"
                  class="h-11 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs sm:text-sm font-semibold text-primary flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <i class="bx bx-file text-base sm:text-lg"></i>
                  <span>PDF</span>
                </button>
                <a
                  [routerLink]="'/orden/' + ord.hashToken"
                  target="_blank"
                  class="h-11 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs sm:text-sm font-semibold text-primary flex items-center justify-center gap-1 transition-colors"
                >
                  <i class="bx bx-link-external text-base sm:text-lg"></i>
                  <span>Abrir</span>
                </a>
              </div>
            </article>
          }
        </div>

        @if (ws.currentPage() < ws.totalPages()) {
          <div class="pt-2 flex justify-center">
            <button
              type="button"
              [disabled]="ws.isLoadingOrders()"
              (click)="ws.loadOrders(ws.currentPage() + 1, true)"
              class="h-11 px-6 rounded-full bg-card hover:bg-elevated border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary cursor-pointer"
            >
              {{ ws.isLoadingOrders() ? 'Cargando...' : 'Cargar más órdenes' }}
            </button>
          </div>
        }
      } @else {
        <div class="fade-up rounded-2xl bg-card border border-dashed border-border-subtle p-8 text-center flex flex-col items-center gap-3">
          <div class="h-14 w-14 rounded-2xl bg-elevated flex items-center justify-center text-volt">
            <i class="bx bx-car text-3xl"></i>
          </div>
          @if (ws.ordersList().length === 0) {
            <p class="text-base font-semibold text-primary">Todavía no hay autos en el taller</p>
            <p class="text-sm text-muted">Cargá el primero con el botón de abajo.</p>
          } @else {
            <p class="text-base font-semibold text-primary">No hay autos con este filtro</p>
            <button
              type="button"
              (click)="orderFilter.set('todos'); orderSearchInput.set(''); selectedMechanicId.set('')"
              class="text-xs font-bold text-volt hover:underline cursor-pointer"
            >
              Ver todas las órdenes
            </button>
          }
          <button
            type="button"
            (click)="ws.openNewOrderModal()"
            class="mt-1 h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-base font-bold flex items-center gap-2 shadow-volt-glow active:scale-95 transition-all cursor-pointer"
          >
            <i class="bx bx-plus text-2xl"></i>
            <span>Nuevo ingreso</span>
          </button>
        </div>
      }

      @if (confirmOrderAction(); as act) {
        <app-confirm-dialog
          [title]="act.mode === 'delete' ? '¿Eliminar esta orden?' : '¿Cancelar esta orden?'"
          [message]="
            (act.order.vehiculo?.patente || 'SIN PATENTE') +
            ' · ' +
            (act.order.vehiculo?.marca || '') +
            ' ' +
            (act.order.vehiculo?.modelo || '') +
            '. ' +
            (act.mode === 'delete'
              ? 'Se borrará del taller y de los números del mes.'
              : 'Pasará a Canceladas conservando la firma y el historial.')
          "
          [confirmLabel]="act.mode === 'delete' ? 'Sí, eliminar' : 'Sí, cancelar'"
          cancelLabel="Volver"
          [tone]="act.mode === 'delete' ? 'danger' : 'warning'"
          [busy]="isRemovingOrder()"
          (confirmed)="executeOrderRemoval()"
          (cancelled)="confirmOrderAction.set(null)"
        />
      }
    </section>
  `,
})
export class AdminOrdersTabComponent {
  readonly ws = inject(AdminWorkspaceService);
  private readonly ordersService = inject(OrdersService);
  readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly searchTerms$ = new Subject<string>();
  private hadServerQuery = false;

  readonly filters: ReadonlyArray<{ id: 'activos' | 'pendientes' | 'aprobados' | 'entregados' | 'cancelados' | 'todos'; label: string }> = [
    { id: 'activos', label: 'Activos' },
    { id: 'pendientes', label: 'Esperando firma' },
    { id: 'aprobados', label: 'Aprobados' },
    { id: 'entregados', label: 'Entregados' },
    { id: 'cancelados', label: 'Cancelados' },
    { id: 'todos', label: 'Todos' },
  ];

  readonly orderFilter = signal<OrderFilter>('activos');
  readonly orderSearchInput = signal<string>('');
  readonly selectedMechanicId = signal<string>('');
  readonly statusUpdatingId = signal<string | null>(null);
  readonly openMenuOrderId = signal<string | null>(null);
  readonly confirmOrderAction = signal<{ order: OrderCard; mode: 'delete' | 'cancel' } | null>(null);
  readonly isRemovingOrder = signal<boolean>(false);

  constructor() {
    this.searchTerms$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        const clean = term.trim();
        const hasMoreOnServer = this.ws.totalOrdersCount() > this.ws.ordersList().length;
        if (clean && hasMoreOnServer) {
          this.hadServerQuery = true;
          void this.ws.loadOrders(1, false, { q: clean });
        } else if (!clean && this.hadServerQuery) {
          this.hadServerQuery = false;
          void this.ws.loadOrders(1, false);
        }
      });
  }

  onSearchInput(value: string): void {
    this.orderSearchInput.set(value);
    this.searchTerms$.next(value);
  }

  refreshOrders(): void {
    const clean = this.orderSearchInput().trim();
    void this.ws.loadOrders(1, false, clean && this.hadServerQuery ? { q: clean } : undefined);
  }

  toggleKpiFilter(target: 'sin_presupuesto' | 'esperando_firma' | 'en_reparacion' | 'listos'): void {
    this.orderFilter.update((cur) => (cur === target ? 'activos' : target));
  }

  optimizeThumb(url: string): string {
    if (!url || !url.includes('res.cloudinary.com') || url.includes('/w_120')) {
      return url;
    }
    return url.replace('/upload/', '/upload/w_120,h_120,c_fill,f_auto,q_auto/');
  }

  paymentProgressPct(ord: OrderCard): number {
    const target = Number(ord.totalAprobado || 0);
    if (target <= 0) return 0;
    const paid = this.ws.getTotalCobrado(ord);
    if (paid <= 0) return 0;
    return Math.min(100, Math.round((paid / target) * 100));
  }

  isOverpaid(ord: OrderCard): boolean {
    const approved = Number(ord.totalAprobado || 0);
    if (approved <= 0) return false;
    return this.ws.getTotalCobrado(ord) > approved;
  }

  private isClosedOrder(ord: OrderCard): boolean {
    return ord.estado === 'ENTREGADO' || ord.estado === 'CANCELADO';
  }

  readonly cockpitCounts = computed(() => {
    const activos = this.ws.ordersList().filter((o) => !this.isClosedOrder(o));
    return {
      sinPresupuesto: activos.filter((o) => !this.ws.isOrderApproved(o) && !this.ws.hasMotivos(o)).length,
      esperandoFirma: activos.filter((o) => !this.ws.isOrderApproved(o) && this.ws.hasMotivos(o)).length,
      enReparacion: activos.filter((o) => o.estado === 'EN_REPARACION').length,
      listos: activos.filter((o) => o.estado === 'LISTO').length,
    };
  });

  readonly filterCounts = computed(() => {
    const list = this.ws.ordersList();
    const activosList = list.filter((o) => !this.isClosedOrder(o));
    const aprobados = activosList.filter((o) => this.ws.isOrderApproved(o)).length;
    const entregados = list.filter((o) => o.estado === 'ENTREGADO').length;
    const cancelados = list.filter((o) => o.estado === 'CANCELADO').length;
    return {
      activos: activosList.length,
      pendientes: activosList.length - aprobados,
      aprobados,
      entregados,
      cancelados,
      todos: list.length,
    };
  });

  readonly filteredOrders = computed(() => {
    const list = this.ws.ordersList();
    const q = this.orderSearchInput().trim().toLowerCase().replace(/\s+/g, '');
    const mechId = this.selectedMechanicId();

    const byTab = (() => {
      switch (this.orderFilter()) {
        case 'sin_presupuesto':
          return list.filter((o) => !this.isClosedOrder(o) && !this.ws.isOrderApproved(o) && !this.ws.hasMotivos(o));
        case 'esperando_firma':
          return list.filter((o) => !this.isClosedOrder(o) && !this.ws.isOrderApproved(o) && this.ws.hasMotivos(o));
        case 'en_reparacion':
          return list.filter((o) => o.estado === 'EN_REPARACION');
        case 'listos':
          return list.filter((o) => o.estado === 'LISTO');
        case 'pendientes':
          return list.filter((o) => !this.isClosedOrder(o) && !this.ws.isOrderApproved(o));
        case 'aprobados':
          return list.filter((o) => !this.isClosedOrder(o) && this.ws.isOrderApproved(o));
        case 'entregados':
          return list.filter((o) => o.estado === 'ENTREGADO');
        case 'cancelados':
          return list.filter((o) => o.estado === 'CANCELADO');
        case 'todos':
          return list;
        case 'activos':
        default:
          return list.filter((o) => !this.isClosedOrder(o));
      }
    })();

    const byMech = mechId ? byTab.filter((o) => o.usuarioId === mechId) : byTab;

    if (!q) return byMech;
    return byMech.filter((o) => {
      const hay = [
        o.vehiculo?.patente,
        o.vehiculo?.marca,
        o.vehiculo?.modelo,
        o.cliente?.nombre,
        o.codigoOrden,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .replace(/\s+/g, '');
      return hay.includes(q);
    });
  });

  agingWarning(ord: OrderCard): string | null {
    const refDateStr = ord.updatedAt || ord.fechaIngreso;
    if (!refDateStr) return null;
    const hours = (Date.now() - new Date(refDateStr).getTime()) / (1000 * 60 * 60);
    if (ord.estado === 'COTIZADO' && hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days}d sin firma`;
    }
    if (ord.estado === 'LISTO' && hours >= 48) {
      const days = Math.floor(hours / 24);
      return `${days}d sin retirar`;
    }
    return null;
  }

  toggleOrderMenu(orderId: string): void {
    this.openMenuOrderId.update((cur) => (cur === orderId ? null : orderId));
  }

  onDocumentClick(event: Event): void {
    if (!this.openMenuOrderId()) return;
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.order-menu-zone')) {
      this.openMenuOrderId.set(null);
    }
  }

  openEditDetailsFromOrder(order: OrderCard): void {
    this.openMenuOrderId.set(null);
    this.ws.openEditDetails({
      orderId: order.id,
      kilometrajeIngreso: order.kilometrajeIngreso,
      nivelCombustible: order.nivelCombustible,
      observacionesRecepcion: order.observacionesRecepcion,
      fechaEstimadaEntrega: order.fechaEstimadaEntrega,
      usuarioId: order.usuarioId,
      vehiculo: order.vehiculo || null,
      cliente: order.cliente || null,
    });
  }

  async copyOrderLink(order: OrderCard): Promise<void> {
    this.openMenuOrderId.set(null);
    const link = `${window.location.origin}/orden/${order.hashToken}`;
    try {
      await navigator.clipboard.writeText(link);
      this.ws.showToast('¡Link copiado!');
    } catch {
      this.ws.showToast('No se pudo copiar el link');
    }
  }

  async revertOrderStatus(ord: OrderCard, prevStatus: EstadoOrden): Promise<void> {
    this.openMenuOrderId.set(null);
    await this.changeOrderStatus(ord, prevStatus);
    this.ws.showToast('Estado actualizado');
  }

  canDeleteOrder(ord: OrderCard): boolean {
    return (
      this.authService.isAdmin() &&
      !ord.firma &&
      ['EN_TALLER', 'COTIZADO', 'CANCELADO'].includes(ord.estado)
    );
  }

  canCancelOrder(ord: OrderCard): boolean {
    return ord.estado !== 'CANCELADO' && ord.estado !== 'ENTREGADO';
  }

  requestOrderRemoval(ord: OrderCard, mode: 'delete' | 'cancel'): void {
    this.openMenuOrderId.set(null);
    this.confirmOrderAction.set({ order: ord, mode });
  }

  async executeOrderRemoval(): Promise<void> {
    const act = this.confirmOrderAction();
    if (!act) return;
    this.isRemovingOrder.set(true);
    try {
      if (act.mode === 'delete') {
        await firstValueFrom(this.ordersService.deleteOrder(act.order.id));
        this.ws.removeOrderFromList(act.order.id);
        this.ws.showToast('Orden eliminada');
      } else {
        const updated = await firstValueFrom(
          this.ordersService.updateOrderStatus(act.order.id, 'CANCELADO')
        );
        this.ws.upsertOrder(updated);
        this.ws.showToast('Orden cancelada');
      }
      if (this.authService.isAdmin()) {
        void this.ws.loadMonthlyStats();
      }
      this.confirmOrderAction.set(null);
    } catch {
      this.ws.showToast('No se pudo completar la acción');
    } finally {
      this.isRemovingOrder.set(false);
    }
  }

  async changeOrderStatus(order: OrderCard, nextStatus: EstadoOrden): Promise<void> {
    this.statusUpdatingId.set(order.id);
    try {
      const updated = await firstValueFrom(
        this.ordersService.updateOrderStatus(order.id, nextStatus)
      );
      this.ws.upsertOrder(updated);
      if (this.authService.isAdmin()) {
        void this.ws.loadMonthlyStats();
      }
      if (nextStatus === 'LISTO') {
        this.ws.openReadyModal(updated);
      }
    } catch {
      this.ws.showToast('No se pudo actualizar el estado de la orden');
    } finally {
      this.statusUpdatingId.set(null);
    }
  }

  canEditBudget(ord: OrderCard): boolean {
    return !this.ws.isOrderApproved(ord) && ord.estado !== 'CANCELADO';
  }

  whatsappUrl(order: OrderCard): string {
    return buildClientWhatsAppUrl(
      order.cliente?.telefono,
      buildOrderWhatsAppMessage(order)
    );
  }

  getOrderListBadge(ord: OrderCard): string {
    switch (ord.estado) {
      case 'ENTREGADO':
        return 'Entregado';
      case 'CANCELADO':
        return 'Cancelado';
      case 'LISTO':
        return 'Listo para retirar';
      case 'EN_REPARACION':
        return 'En reparación';
      case 'APROBADO':
        return this.ws.isOrderPartiallyApproved(ord) ? 'Aprobado parcial' : 'Aprobado';
      default:
        return this.ws.hasMotivos(ord) ? 'Esperando firma' : 'Sin presupuesto';
    }
  }

  getStatusBadgeClass(ord: OrderCard): string {
    switch (ord.estado) {
      case 'ENTREGADO':
        return 'bg-zinc-500/15 text-secondary border-border-subtle';
      case 'CANCELADO':
        return 'bg-rose-500/15 text-rose-500 border-rose-500/30';
      case 'LISTO':
        return 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40';
      case 'EN_REPARACION':
        return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
      case 'APROBADO':
        return this.ws.isOrderPartiallyApproved(ord)
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      default:
        return this.ws.hasMotivos(ord)
          ? 'bg-volt/10 text-volt border-volt/30'
          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    }
  }
}
