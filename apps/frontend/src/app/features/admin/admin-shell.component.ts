import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { FicheroService } from '../../core/services/fichero.service';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { NewOrderModalComponent } from './new-order-modal.component';
import { OrderPdfModalComponent } from '../common/order-pdf-modal.component';
import { OrderPhotosModalComponent } from './order-photos-modal.component';
import { OrderBudgetModalComponent } from './order-budget-modal.component';
import { OrderEditDetailsModalComponent } from './order-edit-details-modal.component';
import { EstadoOrden } from '../../core/models/order.model';

export type AdminTab = 'ordenes' | 'fichero' | 'metricas';
export type OrderFilter = 'activos' | 'pendientes' | 'aprobados' | 'entregados';

/** Datos mínimos de una orden que usa el panel para armar el mensaje de WhatsApp. */
interface OrderShareData {
  hashToken?: string | null;
  estado?: string | null;
  motivos?: unknown[] | null;
  cliente?: { nombre?: string | null; telefono?: string | null } | null;
  vehiculo?: { marca?: string | null; modelo?: string | null; patente?: string | null } | null;
}

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    BrandLogoComponent,
    NewOrderModalComponent,
    OrderPdfModalComponent,
    OrderPhotosModalComponent,
    OrderBudgetModalComponent,
    OrderEditDetailsModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)' },
  styles: [
    `
      @keyframes adminFadeUp {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .fade-up { animation: adminFadeUp 0.25s ease-out both; }
    `,
  ],
  template: `
    <div class="min-h-screen bg-canvas text-primary flex flex-col font-sans pb-28 lg:pb-10 overflow-x-hidden">

      <!-- ===================== CABECERA ===================== -->
      <header class="sticky top-0 z-30 w-full bg-surface/95 backdrop-blur border-b border-border-subtle">
        <div class="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <app-brand-logo class="min-w-0 shrink" [compact]="true" [showSubtitle]="false" />

          <!-- Pestañas (solo escritorio) -->
          <nav class="hidden lg:flex items-center gap-1 p-1 rounded-full bg-card border border-border-subtle">
            @for (tab of tabs; track tab.id) {
              <button
                type="button"
                (click)="activeTab.set(tab.id)"
                class="h-10 px-5 rounded-full text-sm font-semibold transition-colors duration-200"
                [class.bg-volt]="activeTab() === tab.id"
                [class.text-white]="activeTab() === tab.id"
                [class.text-secondary]="activeTab() !== tab.id"
                [class.hover:text-primary]="activeTab() !== tab.id"
              >
                {{ tab.label }}
              </button>
            }
          </nav>

          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span class="hidden sm:block text-sm font-semibold text-secondary max-w-[160px] truncate">
              {{ authService.currentUser()?.nombre }}
            </span>
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              [title]="themeService.isDark() ? 'Modo claro' : 'Modo oscuro'"
              class="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-primary transition-colors"
            >
              <i class="bx text-xl" [class.bx-sun]="themeService.isDark()" [class.bx-moon]="!themeService.isDark()"></i>
            </button>
            <button
              type="button"
              (click)="authService.logout()"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              class="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-secondary hover:text-primary transition-colors"
            >
              <i class="bx bx-log-out text-xl"></i>
            </button>
          </div>
        </div>
      </header>

      <main class="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5">

        <!-- ===================== TALLER (VISTA PRINCIPAL) ===================== -->
        @if (activeTab() === 'ordenes') {
          <section class="fade-up space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <h1 class="text-xl sm:text-2xl font-bold text-primary">Autos en el taller</h1>
                <p class="text-sm text-muted">{{ ordersList().length }} en total</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  (click)="loadOrders()"
                  aria-label="Actualizar lista"
                  title="Actualizar lista"
                  class="h-11 w-11 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-secondary hover:text-primary transition-colors"
                >
                  <i class="bx bx-refresh text-xl"></i>
                </button>
                <button
                  type="button"
                  (click)="openNewOrderModal()"
                  class="hidden lg:flex h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-base font-bold items-center gap-2 shadow-volt-glow active:scale-95 transition-all"
                >
                  <i class="bx bx-plus text-2xl"></i>
                  <span>Nuevo ingreso</span>
                </button>
              </div>
            </div>

            <!-- Buscador rápido en el taller -->
            <div class="relative">
              <i class="bx bx-search text-lg text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
              <input
                type="text"
                [ngModel]="orderSearchInput()"
                (ngModelChange)="orderSearchInput.set($event)"
                placeholder="Buscar patente, cliente o modelo..."
                class="w-full h-11 pl-10 pr-10 rounded-xl bg-card border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt"
              />
              @if (orderSearchInput()) {
                <button
                  type="button"
                  (click)="orderSearchInput.set('')"
                  aria-label="Limpiar búsqueda"
                  class="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg text-muted hover:text-primary flex items-center justify-center cursor-pointer"
                >
                  <i class="bx bx-x text-xl"></i>
                </button>
              }
            </div>

            <!-- Filtros -->
            <div class="flex gap-2 overflow-x-auto pb-1 max-w-full">
              @for (f of filters; track f.id) {
                <button
                  type="button"
                  (click)="orderFilter.set(f.id)"
                  class="h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors duration-200"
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

            <!-- Lista de autos -->
            @if (filteredOrders().length > 0) {
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                @for (ord of filteredOrders(); track ord.id) {
                  <article
                    class="fade-up relative rounded-2xl bg-card border border-border-subtle p-4 flex flex-col gap-3 hover:border-volt/40 transition-colors"
                    [class.z-30]="openMenuOrderId() === ord.id"
                  >
                    <div class="flex items-start justify-between gap-2 relative order-menu-zone">
                      <span class="plate-badge text-xs">{{ ord.vehiculo?.patente || 'SIN PATENTE' }}</span>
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
                          class="h-8 w-8 rounded-lg bg-elevated hover:bg-canvas border border-border-subtle flex items-center justify-center text-secondary hover:text-primary transition-colors cursor-pointer"
                        >
                          <i class="bx bx-dots-vertical-rounded text-lg"></i>
                        </button>
                      </div>

                      @if (openMenuOrderId() === ord.id) {
                        <div class="absolute right-0 top-10 z-20 w-56 rounded-2xl bg-surface border border-border-subtle shadow-2xl p-1.5 space-y-1">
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
                          @if (previousStatusOf(ord); as prev) {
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

                    <div class="min-w-0">
                      <h2 class="text-lg font-bold text-primary truncate">
                        {{ ord.vehiculo?.marca }} {{ ord.vehiculo?.modelo }}
                      </h2>
                      <p class="text-sm text-secondary truncate">
                        <i class="bx bx-user align-middle"></i>
                        {{ ord.cliente?.nombre || 'Cliente sin nombre' }}
                      </p>
                    </div>

                    <div class="flex items-end justify-between gap-2">
                      <div>
                        <span class="block text-xs text-muted">
                          {{ isOrderApproved(ord) ? 'Aprobado' : (hasMotivos(ord) ? 'Presupuesto' : 'Ingreso registrado') }}
                        </span>
                        @if (hasMotivos(ord) || isOrderApproved(ord)) {
                          <span class="text-xl font-bold text-primary">
                            $ {{ (isOrderApproved(ord) ? ord.totalAprobado : ord.totalCotizado) | number:'1.0-0' }}
                          </span>
                        } @else {
                          <span class="text-sm font-semibold text-secondary">Sin presupuesto todavía</span>
                        }
                      </div>
                      @if (isOrderPartiallyApproved(ord)) {
                        <span class="text-xs text-muted text-right">de $ {{ ord.totalCotizado | number:'1.0-0' }}</span>
                      }
                    </div>

                    <!-- Miniaturas rápidas de fotos si existen -->
                    @if (ord.evidencias?.length) {
                      <button
                        type="button"
                        (click)="openPhotos(ord)"
                        class="flex items-center gap-2 p-2 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle transition-colors text-left cursor-pointer"
                      >
                        <div class="flex -space-x-2 shrink-0">
                          @for (ev of ord.evidencias.slice(0, 3); track ev.id) {
                            <img [src]="ev.url" alt="" class="h-9 w-9 rounded-lg object-cover border-2 border-card bg-canvas" />
                          }
                        </div>
                        <span class="text-xs font-semibold text-secondary flex-1 truncate">
                          {{ ord.evidencias.length }} {{ ord.evidencias.length === 1 ? 'foto guardada' : 'fotos guardadas' }}
                        </span>
                        <span class="text-xs font-bold text-volt shrink-0">Ver / sumar</span>
                      </button>
                    }

                    <!-- Acción principal según estado del auto -->
                    @if (!isOrderApproved(ord) && ord.estado !== 'CANCELADO' && !hasMotivos(ord)) {
                      <button
                        type="button"
                        (click)="openBudget(ord)"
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
                    } @else if (ord.estado !== 'ENTREGADO' && ord.estado !== 'CANCELADO') {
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

                    <div class="grid gap-2" [class.grid-cols-4]="canEditBudget(ord)" [class.grid-cols-3]="!canEditBudget(ord)">
                      <button
                        type="button"
                        (click)="openPhotos(ord)"
                        class="h-11 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs sm:text-sm font-semibold text-primary flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <i class="bx bx-camera text-base sm:text-lg text-volt"></i>
                        <span>Fotos ({{ ord.evidencias?.length || 0 }})</span>
                      </button>
                      @if (canEditBudget(ord)) {
                        <button
                          type="button"
                          (click)="openBudget(ord)"
                          class="h-11 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs sm:text-sm font-semibold text-primary flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <i class="bx bx-edit text-base sm:text-lg text-volt"></i>
                          <span>Editar</span>
                        </button>
                      }
                      <button
                        type="button"
                        (click)="openPdf(ord)"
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
            } @else {
              <div class="fade-up rounded-2xl bg-card border border-dashed border-border-subtle p-8 text-center flex flex-col items-center gap-3">
                <div class="h-14 w-14 rounded-2xl bg-elevated flex items-center justify-center text-volt">
                  <i class="bx bx-car text-3xl"></i>
                </div>
                @if (ordersList().length === 0) {
                  <p class="text-base font-semibold text-primary">Todavía no hay autos en el taller</p>
                  <p class="text-sm text-muted">Cargá el primero con el botón de abajo.</p>
                } @else {
                  <p class="text-base font-semibold text-primary">No hay autos con este filtro</p>
                  <p class="text-sm text-muted">Probá con "Todos".</p>
                }
                <button
                  type="button"
                  (click)="openNewOrderModal()"
                  class="mt-1 h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-base font-bold flex items-center gap-2 shadow-volt-glow active:scale-95 transition-all"
                >
                  <i class="bx bx-plus text-2xl"></i>
                  <span>Nuevo ingreso</span>
                </button>
              </div>
            }
          </section>
        }

        <!-- ===================== FICHERO ===================== -->
        @if (activeTab() === 'fichero') {
          <section class="fade-up space-y-4">
            <div>
              <h1 class="text-xl sm:text-2xl font-bold text-primary">Fichero</h1>
              <p class="text-sm text-muted">Buscá un auto por patente para ver todo lo que se le hizo.</p>
            </div>

            <div class="flex items-center gap-2">
              <input
                type="text"
                [(ngModel)]="ficheroSearchInput"
                (keyup.enter)="onFicheroSearch()"
                placeholder="Patente (AA123BB o ABC123)"
                class="flex-1 min-w-0 h-12 px-4 rounded-xl bg-card border border-border-subtle text-base font-mono font-bold text-primary uppercase placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:text-muted focus:outline-none focus:border-volt"
              />
              <button
                type="button"
                (click)="onFicheroSearch()"
                aria-label="Buscar"
                class="h-12 w-12 shrink-0 rounded-xl bg-volt hover:bg-volt-hover text-white flex items-center justify-center active:scale-95 transition-all"
              >
                <i class="bx bx-search text-2xl"></i>
              </button>
            </div>

            @if (selectedVehicleDetail(); as vDetail) {
              <div class="fade-up rounded-2xl bg-card border border-border-subtle p-4 space-y-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0 space-y-1">
                    <span class="plate-badge text-xs">{{ vDetail.patente || 'SIN PATENTE' }}</span>
                    <p class="text-lg font-bold text-primary truncate">
                      {{ vDetail.marca }} {{ vDetail.modelo }} @if (vDetail.anio) {({{ vDetail.anio }})}
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="selectedVehicleDetail.set(null)"
                    aria-label="Cerrar ficha"
                    class="h-11 w-11 shrink-0 rounded-xl bg-elevated text-secondary hover:text-primary flex items-center justify-center transition-colors"
                  >
                    <i class="bx bx-x text-2xl"></i>
                  </button>
                </div>

                <div class="rounded-xl bg-elevated border border-border-subtle p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="min-w-0">
                    <span class="text-xs text-muted block">Dueño actual</span>
                    <p class="text-base font-semibold text-primary truncate">
                      {{ vDetail.titularActual?.nombre || vDetail.titulares?.[0]?.cliente?.nombre || 'Sin dueño cargado' }}
                    </p>
                    <p class="text-sm text-secondary font-mono">{{ vDetail.titularActual?.telefono || vDetail.titulares?.[0]?.cliente?.telefono || '-' }}</p>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button
                      type="button"
                      (click)="openEditDetailsFromFicha(vDetail)"
                      class="h-11 px-4 rounded-xl bg-card hover:bg-canvas border border-border-subtle text-sm font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <i class="bx bx-edit-alt text-lg text-volt"></i>
                      <span>Editar datos</span>
                    </button>
                    <button
                      type="button"
                      (click)="showTransferOwnerModal.set(true)"
                      class="h-11 px-4 rounded-xl bg-card hover:bg-canvas border border-border-subtle text-sm font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <i class="bx bx-transfer-alt text-lg"></i>
                      <span>Cambiar dueño</span>
                    </button>
                  </div>
                </div>

                <div>
                  <h3 class="text-sm font-bold text-primary mb-2">Visitas al taller ({{ vDetail.ordenes?.length || 0 }})</h3>
                  <div class="divide-y divide-border-subtle rounded-xl border border-border-subtle overflow-hidden">
                    @for (ord of vDetail.ordenes; track ord.id) {
                      <div class="p-3 bg-card flex items-center justify-between gap-3">
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-primary">
                            {{ (ord.fechaIngreso || ord.createdAt) | date:'dd/MM/yyyy' }}
                            @if (ord.codigoOrden) { · <span class="font-mono text-xs">{{ ord.codigoOrden }}</span> }
                            @if (ord.kilometrajeIngreso) { · {{ ord.kilometrajeIngreso | number }} km }
                          </p>
                          <p class="text-sm text-secondary">
                            $ {{ (ord.totalAprobado > 0 ? ord.totalAprobado : ord.totalCotizado) | number:'1.0-0' }}
                          </p>
                        </div>
                        <a
                          [routerLink]="'/orden/' + ord.hashToken"
                          target="_blank"
                          class="h-11 px-4 shrink-0 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-sm font-semibold text-primary flex items-center gap-1 transition-colors"
                        >
                          Ver <i class="bx bx-link-external"></i>
                        </a>
                      </div>
                    } @empty {
                      <div class="p-4 text-center text-sm text-muted bg-card">Este auto no tiene visitas anteriores.</div>
                    }
                  </div>
                </div>
              </div>
            }

            <div class="rounded-2xl bg-card border border-border-subtle divide-y divide-border-subtle">
              @for (veh of ficheroVehiculosList(); track veh.id) {
                <button
                  type="button"
                  (click)="onSelectVehicleFicha(veh.patente)"
                  class="w-full min-h-[64px] p-3 flex items-center justify-between gap-3 text-left hover:bg-elevated transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="plate-badge text-xs shrink-0">{{ veh.patente || 'SIN PATENTE' }}</span>
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-primary truncate">{{ veh.marcaModelo || (veh.marca + ' ' + veh.modelo) }}</p>
                      <p class="text-xs text-muted truncate">{{ veh.titularActual?.nombre || veh.titulares?.[0]?.cliente?.nombre || 'Sin dueño cargado' }}</p>
                    </div>
                  </div>
                  <i class="bx bx-chevron-right text-2xl text-muted shrink-0"></i>
                </button>
              } @empty {
                <div class="p-6 text-center text-sm text-muted">No se encontraron autos. Probá con otra patente.</div>
              }
            </div>
          </section>
        }

        <!-- ===================== MÉTRICAS ===================== -->
        @if (activeTab() === 'metricas') {
          <section class="fade-up space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h1 class="text-xl sm:text-2xl font-bold text-primary">Números del mes</h1>
                <p class="text-sm text-muted">Resumen de lo que entró al taller.</p>
              </div>
              <div class="flex items-center gap-2">
                <select
                  [(ngModel)]="selectedMetricMonth"
                  (change)="loadMonthlyStats()"
                  aria-label="Mes"
                  class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm font-semibold text-primary focus:outline-none focus:border-volt"
                >
                  @for (m of months; track m.value) {
                    <option [ngValue]="m.value">{{ m.label }}</option>
                  }
                </select>
                <select
                  [(ngModel)]="selectedMetricYear"
                  (change)="loadMonthlyStats()"
                  aria-label="Año"
                  class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm font-semibold text-primary focus:outline-none focus:border-volt"
                >
                  @for (y of years; track y) {
                    <option [ngValue]="y">{{ y }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="rounded-2xl bg-card border border-border-subtle p-5">
                <span class="text-sm text-secondary">Autos que entraron</span>
                <p class="text-4xl font-bold text-primary mt-1">{{ monthlyStats()?.resumen?.totalIngresados ?? 0 }}</p>
              </div>
              <div class="rounded-2xl bg-card border border-border-subtle p-5">
                <span class="text-sm text-secondary">Total presupuestado</span>
                <p class="text-3xl font-bold text-primary mt-1">$ {{ (monthlyStats()?.resumen?.montoCotizadoTotal ?? 0) | number:'1.0-0' }}</p>
              </div>
              <div class="rounded-2xl bg-card border border-border-subtle p-5">
                <span class="text-sm text-secondary">Total aprobado por clientes</span>
                <p class="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">$ {{ (monthlyStats()?.resumen?.montoAprobadoTotal ?? 0) | number:'1.0-0' }}</p>
                <p class="text-xs text-muted mt-1">{{ approvalRate() }}% de lo presupuestado</p>
              </div>
            </div>
          </section>
        }
      </main>

      <!-- ===================== NAVEGACIÓN INFERIOR (MÓVIL) ===================== -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-border-subtle pb-[env(safe-area-inset-bottom)]">
        <div class="max-w-md mx-auto grid grid-cols-4 h-16 items-center">
          <button type="button" (click)="activeTab.set('ordenes')" class="h-full flex flex-col items-center justify-center gap-0.5 transition-colors"
            [class.text-volt]="activeTab() === 'ordenes'" [class.text-muted]="activeTab() !== 'ordenes'">
            <i class="bx bx-car text-2xl"></i>
            <span class="text-[11px] font-semibold">Taller</span>
          </button>

          <div class="flex justify-center">
            <button
              type="button"
              (click)="openNewOrderModal()"
              aria-label="Nuevo ingreso"
              class="-mt-7 h-16 w-16 rounded-full bg-volt hover:bg-volt-hover text-white flex flex-col items-center justify-center shadow-volt-glow border-4 border-surface active:scale-90 transition-transform"
            >
              <i class="bx bx-plus text-3xl leading-none"></i>
            </button>
          </div>

          <button type="button" (click)="activeTab.set('fichero')" class="h-full flex flex-col items-center justify-center gap-0.5 transition-colors"
            [class.text-volt]="activeTab() === 'fichero'" [class.text-muted]="activeTab() !== 'fichero'">
            <i class="bx bx-folder text-2xl"></i>
            <span class="text-[11px] font-semibold">Fichero</span>
          </button>

          <button type="button" (click)="activeTab.set('metricas')" class="h-full flex flex-col items-center justify-center gap-0.5 transition-colors"
            [class.text-volt]="activeTab() === 'metricas'" [class.text-muted]="activeTab() !== 'metricas'">
            <i class="bx bx-bar-chart-alt-2 text-2xl"></i>
            <span class="text-[11px] font-semibold">Números</span>
          </button>
        </div>
      </nav>

      <!-- ===================== MODALES ===================== -->
      @if (showNewOrderModal()) {
        <app-new-order-modal
          (close)="showNewOrderModal.set(false)"
          (orderCreated)="onOrderCreated($event)"
        />
      }

      @if (showPdfModal() && selectedOrder()) {
        <app-order-pdf-modal
          [order]="selectedOrder()!"
          (close)="showPdfModal.set(false)"
        />
      }

      @if (showPhotosModal() && selectedOrder()) {
        <app-order-photos-modal
          [order]="selectedOrder()!"
          (close)="showPhotosModal.set(false)"
          (photosUpdated)="onPhotosUpdated()"
        />
      }

      @if (showBudgetModal() && selectedOrder()) {
        <app-order-budget-modal
          [order]="selectedOrder()!"
          (close)="showBudgetModal.set(false)"
          (budgetUpdated)="onBudgetUpdated($event)"
        />
      }

      @if (editDetailsTarget(); as target) {
        <app-order-edit-details-modal
          [target]="target"
          (close)="editDetailsTarget.set(null)"
          (saved)="onDetailsSaved()"
        />
      }

      @if (confirmOrderAction(); as act) {
        <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div class="fade-up w-full max-w-sm bg-surface rounded-2xl p-5 shadow-2xl border border-border-subtle space-y-4">
            <h3 class="text-lg font-bold text-primary">
              {{ act.mode === 'delete' ? '¿Eliminar esta orden?' : '¿Cancelar esta orden?' }}
            </h3>
            <p class="text-sm text-secondary">
              {{ act.order?.vehiculo?.patente || 'SIN PATENTE' }} · {{ act.order?.vehiculo?.marca }} {{ act.order?.vehiculo?.modelo }}.
              {{ act.mode === 'delete'
                ? 'Se borrará del taller y de los números del mes.'
                : 'Pasará a Canceladas conservando la firma y el historial.' }}
            </p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                (click)="confirmOrderAction.set(null)"
                [disabled]="isRemovingOrder()"
                class="h-12 rounded-xl border border-border-subtle text-sm font-semibold text-secondary hover:text-primary bg-canvas cursor-pointer"
              >
                Volver
              </button>
              <button
                type="button"
                (click)="executeOrderRemoval()"
                [disabled]="isRemovingOrder()"
                class="h-12 rounded-xl text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
                [class.bg-rose-600]="act.mode === 'delete'"
                [class.hover:bg-rose-700]="act.mode === 'delete'"
                [class.bg-amber-600]="act.mode === 'cancel'"
                [class.hover:bg-amber-700]="act.mode === 'cancel'"
              >
                {{ isRemovingOrder() ? '...' : (act.mode === 'delete' ? 'Sí, eliminar' : 'Sí, cancelar') }}
              </button>
            </div>
          </div>
        </div>
      }

      @if (toastMessage()) {
        <div class="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-carbon text-white text-xs sm:text-sm font-semibold shadow-2xl border border-zinc-700 flex items-center gap-2 whitespace-nowrap">
          <i class="bx bx-check-circle text-emerald-400 text-lg"></i>
          <span>{{ toastMessage() }}</span>
        </div>
      }

      @if (showTransferOwnerModal()) {
        <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div class="fade-up w-full max-w-md bg-surface rounded-2xl p-5 shadow-2xl border border-border-subtle space-y-4">
            <h3 class="text-lg font-bold text-primary">Cambiar dueño</h3>
            <p class="text-sm text-secondary">
              Cargá el nuevo dueño del auto {{ selectedVehicleDetail()?.patente }}.
            </p>

            <div class="space-y-3">
              <label class="block">
                <span class="block text-sm font-semibold text-secondary mb-1">Nombre</span>
                <input
                  type="text"
                  [(ngModel)]="transferNewOwnerName"
                  placeholder="Ej: Marcelo Gómez"
                  class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-base text-primary focus:outline-none focus:border-volt"
                />
              </label>
              <label class="block">
                <span class="block text-sm font-semibold text-secondary mb-1">WhatsApp / Teléfono</span>
                <input
                  type="tel"
                  inputmode="tel"
                  [(ngModel)]="transferNewOwnerPhone"
                  placeholder="Ej: 3804123456"
                  class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-base font-mono text-primary focus:outline-none focus:border-volt"
                />
              </label>
            </div>

            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                (click)="showTransferOwnerModal.set(false)"
                class="h-12 rounded-xl border border-border-subtle text-sm font-semibold text-secondary hover:text-primary bg-canvas transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmTransferOwner()"
                [disabled]="!transferNewOwnerName || !transferNewOwnerPhone"
                class="h-12 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold disabled:opacity-50 transition-all"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminShellComponent implements OnInit {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
  private ordersService = inject(OrdersService);
  private ficheroService = inject(FicheroService);

  readonly tabs: ReadonlyArray<{ id: AdminTab; label: string }> = [
    { id: 'ordenes', label: 'Taller' },
    { id: 'fichero', label: 'Fichero' },
    { id: 'metricas', label: 'Números' },
  ];

  readonly filters: ReadonlyArray<{ id: OrderFilter; label: string }> = [
    { id: 'activos', label: 'Activos' },
    { id: 'pendientes', label: 'Esperando firma' },
    { id: 'aprobados', label: 'Aprobados' },
    { id: 'entregados', label: 'Entregados' },
  ];

  readonly months: ReadonlyArray<{ value: number; label: string }> = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ].map((label, i) => ({ value: i + 1, label }));

  readonly years: ReadonlyArray<number> = (() => {
    const y = new Date().getFullYear();
    return [y - 1, y, y + 1];
  })();

  activeTab = signal<AdminTab>('ordenes');
  orderFilter = signal<OrderFilter>('activos');
  orderSearchInput = signal<string>('');
  statusUpdatingId = signal<string | null>(null);

  // Órdenes
  ordersList = signal<any[]>([]);
  selectedOrder = signal<any | null>(null);

  private isClosedOrder(ord: any): boolean {
    return ord?.estado === 'ENTREGADO' || ord?.estado === 'CANCELADO';
  }

  readonly filteredOrders = computed(() => {
    const list = this.ordersList();
    const q = this.orderSearchInput().trim().toLowerCase().replace(/\s+/g, '');

    const byTab = (() => {
      switch (this.orderFilter()) {
        case 'pendientes':
          return list.filter((o) => !this.isClosedOrder(o) && !this.isOrderApproved(o));
        case 'aprobados':
          return list.filter((o) => !this.isClosedOrder(o) && this.isOrderApproved(o));
        case 'entregados':
          return list.filter((o) => this.isClosedOrder(o));
        case 'activos':
        default:
          return list.filter((o) => !this.isClosedOrder(o));
      }
    })();

    if (!q) return byTab;
    return byTab.filter((o) => {
      const hay = [
        o?.vehiculo?.patente,
        o?.vehiculo?.marca,
        o?.vehiculo?.modelo,
        o?.cliente?.nombre,
        o?.codigoOrden,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .replace(/\s+/g, '');
      return hay.includes(q);
    });
  });

  readonly filterCounts = computed<Record<OrderFilter, number>>(() => {
    const list = this.ordersList();
    const activosList = list.filter((o) => !this.isClosedOrder(o));
    const aprobados = activosList.filter((o) => this.isOrderApproved(o)).length;
    return {
      activos: activosList.length,
      pendientes: activosList.length - aprobados,
      aprobados,
      entregados: list.length - activosList.length,
    };
  });

  monthlyStats = signal<any>(null);

  // Modales y overlays
  showNewOrderModal = signal<boolean>(false);
  showPdfModal = signal<boolean>(false);
  showPhotosModal = signal<boolean>(false);
  showBudgetModal = signal<boolean>(false);
  openMenuOrderId = signal<string | null>(null);
  editDetailsTarget = signal<{
    orderId?: string | null;
    kilometrajeIngreso?: number | null;
    nivelCombustible?: string | null;
    observacionesRecepcion?: string | null;
    vehiculo?: any;
    cliente?: any;
  } | null>(null);
  confirmOrderAction = signal<{ order: any; mode: 'delete' | 'cancel' } | null>(null);
  isRemovingOrder = signal<boolean>(false);
  toastMessage = signal<string>('');
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  // Fichero
  ficheroSearchInput = '';
  ficheroVehiculosList = signal<any[]>([]);
  selectedVehicleDetail = signal<any | null>(null);
  showTransferOwnerModal = signal<boolean>(false);
  transferNewOwnerName = '';
  transferNewOwnerPhone = '';

  // Filtros de Métricas (mes actual por defecto)
  selectedMetricMonth = new Date().getMonth() + 1;
  selectedMetricYear = new Date().getFullYear();

  readonly approvalRate = computed(() => {
    const stats = this.monthlyStats()?.resumen;
    if (!stats || !stats.montoCotizadoTotal || stats.montoCotizadoTotal === 0) return 0;
    return Math.round((stats.montoAprobadoTotal / stats.montoCotizadoTotal) * 100);
  });

  ngOnInit() {
    this.loadOrders();
    this.loadMonthlyStats();
    this.initialFicheroLoad();
  }

  loadOrders() {
    this.ordersService.getOrders().subscribe({
      next: (orders) => {
        const list = orders || [];
        this.ordersList.set(list);
        const current = this.selectedOrder();
        if (current) {
          const fresh = list.find((o) => o.id === current.id);
          if (fresh) this.selectedOrder.set(fresh);
        }
      },
      error: () => {},
    });
  }

  loadMonthlyStats() {
    this.ordersService.getMonthlyStats(this.selectedMetricYear, this.selectedMetricMonth).subscribe({
      next: (res) => this.monthlyStats.set(res),
      error: () => {},
    });
  }

  initialFicheroLoad() {
    this.ficheroService.buscar('').subscribe({
      next: (res) => this.ficheroVehiculosList.set(res?.vehiculos || []),
      error: () => {},
    });
  }

  openNewOrderModal() {
    this.showNewOrderModal.set(true);
  }

  onOrderCreated(newOrder: any) {
    this.activeTab.set('ordenes');
    this.orderFilter.set('activos');
    this.loadOrders();
    this.loadMonthlyStats();
    if (newOrder) {
      this.selectedOrder.set(newOrder);
    }
  }

  openPdf(order: unknown) {
    this.selectedOrder.set(order);
    this.showPdfModal.set(true);
  }

  openPhotos(order: unknown) {
    this.selectedOrder.set(order);
    this.showPhotosModal.set(true);
  }

  openBudget(order: unknown) {
    this.selectedOrder.set(order);
    this.showBudgetModal.set(true);
  }

  toggleOrderMenu(orderId: string) {
    this.openMenuOrderId.update((cur) => (cur === orderId ? null : orderId));
  }

  onDocumentClick(event: Event): void {
    if (!this.openMenuOrderId()) return;
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.order-menu-zone')) {
      this.openMenuOrderId.set(null);
    }
  }

  openEditDetailsFromOrder(order: any) {
    this.openMenuOrderId.set(null);
    this.editDetailsTarget.set({
      orderId: order?.id,
      kilometrajeIngreso: order?.kilometrajeIngreso,
      nivelCombustible: order?.nivelCombustible,
      observacionesRecepcion: order?.observacionesRecepcion,
      vehiculo: order?.vehiculo,
      cliente: order?.cliente,
    });
  }

  openEditDetailsFromFicha(vDetail: any) {
    const titular = vDetail?.titularActual || vDetail?.titulares?.[0]?.cliente || null;
    this.editDetailsTarget.set({
      orderId: null,
      vehiculo: vDetail,
      cliente: titular,
    });
  }

  onDetailsSaved() {
    this.loadOrders();
    this.loadMonthlyStats();
    this.onFicheroSearch();
    const curFicha = this.selectedVehicleDetail();
    if (curFicha?.patente) {
      this.onSelectVehicleFicha(curFicha.patente);
    }
    this.showToast('Datos actualizados');
  }

  async copyOrderLink(order: any) {
    this.openMenuOrderId.set(null);
    const link = `${window.location.origin}/orden/${order?.hashToken ?? ''}`;
    try {
      await navigator.clipboard.writeText(link);
      this.showToast('¡Link copiado!');
    } catch {
      this.showToast('No se pudo copiar el link');
    }
  }

  previousStatusOf(ord: any): { status: EstadoOrden; label: string } | null {
    switch (ord?.estado) {
      case 'EN_REPARACION':
        return { status: 'APROBADO', label: 'Aprobado' };
      case 'LISTO':
        return { status: 'EN_REPARACION', label: 'En reparación' };
      case 'ENTREGADO':
        return { status: 'LISTO', label: 'Listo para retirar' };
      default:
        return null;
    }
  }

  async revertOrderStatus(ord: any, prevStatus: EstadoOrden) {
    this.openMenuOrderId.set(null);
    await this.changeOrderStatus(ord, prevStatus);
    this.showToast('Estado actualizado');
  }

  canDeleteOrder(ord: any): boolean {
    return !ord?.firma && ['EN_TALLER', 'COTIZADO', 'CANCELADO'].includes(ord?.estado);
  }

  canCancelOrder(ord: any): boolean {
    return ord?.estado !== 'CANCELADO' && ord?.estado !== 'ENTREGADO';
  }

  requestOrderRemoval(ord: any, mode: 'delete' | 'cancel') {
    this.openMenuOrderId.set(null);
    this.confirmOrderAction.set({ order: ord, mode });
  }

  async executeOrderRemoval() {
    const act = this.confirmOrderAction();
    if (!act?.order?.id) return;
    this.isRemovingOrder.set(true);
    try {
      if (act.mode === 'delete') {
        await firstValueFrom(this.ordersService.deleteOrder(act.order.id));
        this.ordersList.update((list) => list.filter((o) => o.id !== act.order.id));
        this.showToast('Orden eliminada');
      } else {
        const updated = await firstValueFrom(
          this.ordersService.updateOrderStatus(act.order.id, 'CANCELADO')
        );
        this.ordersList.update((list) =>
          list.map((o) => (o.id === updated?.id ? updated : o))
        );
        this.showToast('Orden cancelada');
      }
      this.loadMonthlyStats();
      this.confirmOrderAction.set(null);
    } catch {
      this.showToast('No se pudo completar la acción');
    } finally {
      this.isRemovingOrder.set(false);
    }
  }

  showToast(msg: string) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(msg);
    this.toastTimer = setTimeout(() => this.toastMessage.set(''), 3000);
  }

  onPhotosUpdated() {
    this.loadOrders();
  }

  onBudgetUpdated(updatedOrder: any) {
    this.ordersList.update((list) =>
      list.map((o) => (o.id === updatedOrder?.id ? updatedOrder : o))
    );
    this.loadMonthlyStats();
  }

  async changeOrderStatus(order: any, nextStatus: EstadoOrden) {
    if (!order?.id) return;
    this.statusUpdatingId.set(order.id);
    try {
      const updated = await firstValueFrom(
        this.ordersService.updateOrderStatus(order.id, nextStatus)
      );
      this.ordersList.update((list) =>
        list.map((o) => (o.id === updated?.id ? updated : o))
      );
      this.loadMonthlyStats();
    } finally {
      this.statusUpdatingId.set(null);
    }
  }

  canEditBudget(ord: any): boolean {
    return !this.isOrderApproved(ord) && ord?.estado !== 'CANCELADO';
  }

  hasMotivos(ord: any): boolean {
    return Array.isArray(ord?.motivos) && ord.motivos.length > 0;
  }

  /** Arma el link de WhatsApp con el mensaje según el estado actual de la orden. */
  whatsappUrl(order: OrderShareData): string {
    const link = `${window.location.origin}/orden/${order?.hashToken ?? ''}`;
    const nombre = order?.cliente?.nombre?.trim();
    const auto = [order?.vehiculo?.marca, order?.vehiculo?.modelo].filter(Boolean).join(' ');
    const patente = order?.vehiculo?.patente ? ` (${order.vehiculo.patente})` : '';
    const hasBudget = Array.isArray(order?.motivos) && order.motivos.length > 0;

    let text: string;
    if (order?.estado === 'LISTO') {
      text = `Hola${nombre ? ' ' + nombre : ''}! Tu ${auto || 'vehículo'}${patente} ya está listo para retirar en Mecánica Gordillo. Podés ver el detalle acá: ${link}`;
    } else if (hasBudget) {
      text = `Hola${nombre ? ' ' + nombre : ''}! Te mando el presupuesto de tu ${auto || 'vehículo'}${patente}. Podés verlo y aprobarlo desde acá: ${link}`;
    } else {
      text = `Hola${nombre ? ' ' + nombre : ''}! Registramos el ingreso de tu ${auto || 'vehículo'}${patente} en Mecánica Gordillo. Podés seguir el estado acá: ${link}`;
    }

    const digits = (order?.cliente?.telefono ?? '').replace(/\D/g, '').replace(/^0+/, '');
    const phone = digits ? (digits.startsWith('54') ? digits : `549${digits}`) : '';
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  onFicheroSearch() {
    this.ficheroService.buscar(this.ficheroSearchInput).subscribe({
      next: (res) => this.ficheroVehiculosList.set(res?.vehiculos || []),
      error: () => {},
    });
  }

  onSelectVehicleFicha(patente: string) {
    if (!patente) return;
    this.ficheroService.getVehicleByPlate(patente).subscribe({
      next: (res) => this.selectedVehicleDetail.set(res?.vehiculo ?? (res?.id ? res : null)),
      error: () => {},
    });
  }

  async confirmTransferOwner() {
    const v = this.selectedVehicleDetail();
    if (!v || !this.transferNewOwnerName || !this.transferNewOwnerPhone) return;

    try {
      const newClient = await firstValueFrom(
        this.ficheroService.createClient({
          nombre: this.transferNewOwnerName,
          telefono: this.transferNewOwnerPhone,
        })
      );

      await firstValueFrom(
        this.ficheroService.assignTitular({
          vehiculoId: v.id,
          clienteId: newClient.id,
        })
      );

      this.showTransferOwnerModal.set(false);
      this.transferNewOwnerName = '';
      this.transferNewOwnerPhone = '';
      this.onSelectVehicleFicha(v.patente);
      this.showToast('Dueño actualizado');
    } catch {
      this.showToast('No se pudo cambiar el dueño');
    }
  }

  isOrderApproved(ord: any): boolean {
    return (
      ['APROBADO', 'EN_REPARACION', 'LISTO', 'ENTREGADO'].includes(ord?.estado) ||
      Boolean(ord?.firma) ||
      Number(ord?.totalAprobado) > 0
    );
  }

  isOrderFullyApproved(ord: any): boolean {
    return this.isOrderApproved(ord) && !this.isOrderPartiallyApproved(ord);
  }

  isOrderPartiallyApproved(ord: any): boolean {
    if (!this.isOrderApproved(ord)) return false;
    const cot = Number(ord?.totalCotizado || 0);
    const apr = Number(ord?.totalAprobado || 0);
    return apr < cot;
  }

  getOrderListBadge(ord: any): string {
    switch (ord?.estado) {
      case 'ENTREGADO': return 'Entregado';
      case 'CANCELADO': return 'Cancelado';
      case 'LISTO': return 'Listo para retirar';
      case 'EN_REPARACION': return 'En reparación';
      case 'APROBADO':
        return this.isOrderPartiallyApproved(ord) ? 'Aprobado parcial' : 'Aprobado';
      default:
        return this.hasMotivos(ord) ? 'Esperando firma' : 'Sin presupuesto';
    }
  }

  getStatusBadgeClass(ord: any): string {
    switch (ord?.estado) {
      case 'ENTREGADO':
        return 'bg-zinc-500/15 text-secondary border-border-subtle';
      case 'CANCELADO':
        return 'bg-rose-500/15 text-rose-500 border-rose-500/30';
      case 'LISTO':
        return 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40';
      case 'EN_REPARACION':
        return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
      case 'APROBADO':
        return this.isOrderPartiallyApproved(ord)
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      default:
        return this.hasMotivos(ord)
          ? 'bg-volt/10 text-volt border-volt/30'
          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    }
  }
}
