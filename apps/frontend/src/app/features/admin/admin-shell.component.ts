import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { PwaService } from '../../core/services/pwa.service';
import { OrderCard } from '../../core/models/workshop.models';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { NewOrderModalComponent } from './new-order-modal.component';
import { OrderPdfModalComponent } from '../common/order-pdf-modal.component';
import { OrderPhotosModalComponent } from './order-photos-modal.component';
import { OrderBudgetModalComponent } from './order-budget-modal.component';
import { OrderEditDetailsModalComponent } from './order-edit-details-modal.component';
import { OrderDetailDrawerComponent } from './order-detail-drawer.component';
import { OrderReadyModalComponent } from './order-ready-modal.component';
import { TrabajoFormModalComponent } from './trabajo-form-modal.component';
import { AdminWorkspaceService } from './admin-workspace.service';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BrandLogoComponent,
    NewOrderModalComponent,
    OrderPdfModalComponent,
    OrderPhotosModalComponent,
    OrderBudgetModalComponent,
    OrderEditDetailsModalComponent,
    OrderDetailDrawerComponent,
    OrderReadyModalComponent,
    TrabajoFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'showActivityPanel.set(false)',
  },
  template: `
    <div class="min-h-screen bg-canvas text-primary flex flex-col font-sans pb-28 lg:pb-10 overflow-x-clip">

      <!-- ===================== CABECERA ===================== -->
      <header class="sticky top-0 z-30 w-full bg-surface/95 backdrop-blur border-b border-border-subtle">
        <div class="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 lg:gap-4">
          <app-brand-logo class="shrink-0" [compact]="true" [showSubtitle]="false" />

          <!-- Pestañas con rutas reales (escritorio) -->
          <nav class="hidden lg:flex items-center gap-1 p-1 rounded-full bg-card border border-border-subtle shrink-0">
            <a
              routerLink="/admin/taller"
              routerLinkActive="bg-volt text-white"
              class="h-9 px-3.5 rounded-full text-xs xl:text-sm font-semibold flex items-center text-secondary hover:text-primary whitespace-nowrap transition-colors"
            >
              Taller
            </a>
            <a
              routerLink="/admin/turnos"
              routerLinkActive="bg-volt text-white"
              class="h-9 px-3.5 rounded-full text-xs xl:text-sm font-semibold flex items-center text-secondary hover:text-primary whitespace-nowrap transition-colors"
            >
              Turnos
            </a>
            <a
              routerLink="/admin/fichero"
              routerLinkActive="bg-volt text-white"
              class="h-9 px-3.5 rounded-full text-xs xl:text-sm font-semibold flex items-center text-secondary hover:text-primary whitespace-nowrap transition-colors"
            >
              Fichero
            </a>
            <a
              routerLink="/admin/trabajos"
              routerLinkActive="bg-volt text-white"
              class="h-9 px-3.5 rounded-full text-xs xl:text-sm font-semibold flex items-center text-secondary hover:text-primary whitespace-nowrap transition-colors"
            >
              Trabajos
            </a>
            @if (authService.isAdmin()) {
              <a
                routerLink="/admin/metricas"
                routerLinkActive="bg-volt text-white"
                class="h-9 px-3.5 rounded-full text-xs xl:text-sm font-semibold flex items-center text-secondary hover:text-primary whitespace-nowrap transition-colors"
              >
                Números
              </a>
              <a
                routerLink="/admin/equipo"
                routerLinkActive="bg-volt text-white"
                class="h-9 px-3.5 rounded-full text-xs xl:text-sm font-semibold flex items-center text-secondary hover:text-primary whitespace-nowrap transition-colors"
              >
                Equipo
              </a>
            }
          </nav>

          <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
            @if (pwaService.canInstall() && !pwaService.isInstalled()) {
              <button
                type="button"
                (click)="pwaService.promptInstall()"
                title="Instalar App del Taller"
                class="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-volt/15 hover:bg-volt text-volt hover:text-white border border-volt/30 text-xs font-tech font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <i class="bx bx-download text-base"></i>
                <span class="hidden xl:inline">Instalar App</span>
              </button>
            }

            <!-- Acceso móvil directo a Galería de Trabajos -->
            <a
              routerLink="/admin/trabajos"
              routerLinkActive="!bg-volt !text-white !border-volt"
              aria-label="Galería de Trabajos"
              title="Galería de Trabajos"
              class="lg:hidden h-10 w-10 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-primary transition-colors"
            >
              <i class="bx bx-images text-xl"></i>
            </a>

            <!-- Acceso móvil directo a Equipo (solo ADMIN) -->
            @if (authService.isAdmin()) {
              <a
                routerLink="/admin/equipo"
                routerLinkActive="!bg-volt !text-white !border-volt"
                aria-label="Equipo y Roles"
                title="Equipo y Roles"
                class="lg:hidden h-10 w-10 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-primary transition-colors"
              >
                <i class="bx bx-group text-xl"></i>
              </a>
            }

            <!-- Campanita de firmas recientes -->
            <div class="relative activity-bell-zone">
              <button
                type="button"
                (click)="toggleActivityPanel()"
                [attr.aria-expanded]="showActivityPanel()"
                aria-controls="activity-panel"
                aria-label="Notificaciones de firmas"
                title="Firmas recientes"
                class="relative h-10 w-10 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer"
              >
                <i class="bx bx-bell text-xl"></i>
                @if (ws.unreadSignaturesCount() > 0) {
                  <span class="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-volt text-white font-mono text-[10px] font-bold flex items-center justify-center">
                    {{ ws.unreadSignaturesCount() }}
                  </span>
                }
              </button>

              @if (showActivityPanel()) {
                <div
                  id="activity-panel"
                  class="absolute right-0 top-12 z-40 w-72 sm:w-80 rounded-2xl bg-surface border border-border-subtle shadow-2xl p-3 space-y-2"
                >
                  <div class="flex items-center justify-between pb-1 border-b border-border-subtle">
                    <span class="text-xs font-tech font-bold uppercase tracking-wider text-primary">Últimas firmas</span>
                    <span class="text-[10px] font-mono text-muted">24 hs</span>
                  </div>
                  @for (act of ws.recentSignatures(); track act.id) {
                    <button
                      type="button"
                      (click)="openActivityOrder(act.ordenId)"
                      class="w-full text-left rounded-xl bg-elevated hover:bg-card p-2.5 text-xs transition-colors cursor-pointer"
                    >
                      <div class="flex items-center justify-between font-bold text-primary">
                        <span>{{ act.patente }} · {{ act.clienteNombre }}</span>
                        <span class="font-mono text-emerald-500">$ {{ act.totalAprobado | number:'1.0-0' }}</span>
                      </div>
                      <span class="text-[10px] font-mono text-muted">{{ act.fechaHora | date:'dd/MM HH:mm' }} hs</span>
                    </button>
                  } @empty {
                    <p class="py-3 text-center text-xs text-muted">Sin firmas nuevas en las últimas 24 hs.</p>
                  }
                </div>
              }
            </div>

            <span class="hidden xl:block text-sm font-semibold text-secondary max-w-[130px] truncate">
              {{ authService.currentUser()?.nombre }}
            </span>
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              [title]="themeService.isDark() ? 'Modo claro' : 'Modo oscuro'"
              class="h-10 w-10 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer"
            >
              <i class="bx text-xl" [class.bx-sun]="themeService.isDark()" [class.bx-moon]="!themeService.isDark()"></i>
            </button>
            <button
              type="button"
              (click)="authService.logout()"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              class="h-10 w-10 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <i class="bx bx-log-out text-xl"></i>
            </button>
          </div>
        </div>
      </header>

      <main class="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5">
        @if (pwaService.updateAvailable()) {
          <div class="mb-4 rounded-2xl border border-volt/40 bg-volt/10 px-4 py-3 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-primary">
              <i class="bx bx-rocket text-lg text-volt shrink-0"></i>
              <span>Hay una nueva versión de Mecánica Gordillo disponible.</span>
            </div>
            <button
              type="button"
              (click)="pwaService.applyUpdate()"
              class="h-9 px-4 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-tech font-bold uppercase tracking-wider shrink-0 cursor-pointer"
            >
              Actualizar
            </button>
          </div>
        }
        <router-outlet />
      </main>

      <!-- ===================== NAVEGACIÓN INFERIOR (MÓVIL) ===================== -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-border-subtle pb-[env(safe-area-inset-bottom)]">
        <div class="max-w-md mx-auto grid grid-cols-5 h-16 items-center">
          <a
            routerLink="/admin/taller"
            routerLinkActive="text-volt"
            class="h-full flex flex-col items-center justify-center gap-0.5 text-muted transition-colors"
          >
            <i class="bx bx-car text-xl"></i>
            <span class="text-[10px] font-semibold">Taller</span>
          </a>

          <a
            routerLink="/admin/turnos"
            routerLinkActive="text-volt"
            class="h-full flex flex-col items-center justify-center gap-0.5 text-muted transition-colors"
          >
            <i class="bx bx-calendar text-xl"></i>
            <span class="text-[10px] font-semibold">Turnos</span>
          </a>

          <div class="flex justify-center">
            <button
              type="button"
              (click)="ws.openNewOrderModal()"
              aria-label="Nuevo ingreso"
              class="-mt-7 h-14 w-14 rounded-full bg-volt hover:bg-volt-hover text-white flex flex-col items-center justify-center shadow-volt-glow border-4 border-surface active:scale-90 transition-transform cursor-pointer"
            >
              <i class="bx bx-plus text-3xl leading-none"></i>
            </button>
          </div>

          <a
            routerLink="/admin/fichero"
            routerLinkActive="text-volt"
            class="h-full flex flex-col items-center justify-center gap-0.5 text-muted transition-colors"
          >
            <i class="bx bx-folder text-xl"></i>
            <span class="text-[10px] font-semibold">Fichero</span>
          </a>

          @if (authService.isAdmin()) {
            <a
              routerLink="/admin/metricas"
              routerLinkActive="text-volt"
              class="h-full flex flex-col items-center justify-center gap-0.5 text-muted transition-colors"
            >
              <i class="bx bx-bar-chart-alt-2 text-xl"></i>
              <span class="text-[10px] font-semibold">Números</span>
            </a>
          } @else {
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              class="h-full flex flex-col items-center justify-center gap-0.5 text-muted transition-colors cursor-pointer"
            >
              <i class="bx text-xl" [class.bx-sun]="themeService.isDark()" [class.bx-moon]="!themeService.isDark()"></i>
              <span class="text-[10px] font-semibold">Tema</span>
            </button>
          }
        </div>
      </nav>

      <!-- ===================== MODALES & DRAWER COMPARTIDOS (LAZY DEFER) ===================== -->
      @defer (when ws.showNewOrderModal()) {
        @if (ws.showNewOrderModal()) {
          <app-new-order-modal
            [prefill]="ws.newOrderPrefill()"
            [mechanics]="ws.mechanics()"
            (close)="ws.showNewOrderModal.set(false)"
            (orderCreated)="onOrderCreated($event)"
          />
        }
      }

      @defer (when ws.showPdfModal() && !!ws.selectedOrder()) {
        @if (ws.showPdfModal() && ws.selectedOrder(); as ord) {
          <app-order-pdf-modal
            [order]="ord"
            (close)="ws.showPdfModal.set(false)"
          />
        }
      }

      @defer (when ws.showPhotosModal() && !!ws.selectedOrder()) {
        @if (ws.showPhotosModal() && ws.selectedOrder(); as ord) {
          <app-order-photos-modal
            [order]="ord"
            (close)="ws.showPhotosModal.set(false)"
            (photosUpdated)="ws.loadOrders(1, false)"
          />
        }
      }

      @defer (when ws.showBudgetModal() && !!ws.selectedOrder()) {
        @if (ws.showBudgetModal() && ws.selectedOrder(); as ord) {
          <app-order-budget-modal
            [order]="ord"
            (close)="ws.showBudgetModal.set(false)"
            (budgetUpdated)="onBudgetUpdated($event)"
          />
        }
      }

      @defer (when !!ws.editDetailsTarget()) {
        @if (ws.editDetailsTarget(); as target) {
          <app-order-edit-details-modal
            [target]="target"
            [mechanics]="ws.mechanics()"
            (close)="ws.editDetailsTarget.set(null)"
            (saved)="onDetailsSaved()"
          />
        }
      }

      @defer (when !!ws.drawerOrderId()) {
        @if (ws.drawerOrderId(); as orderId) {
          <app-order-detail-drawer
            [orderId]="orderId"
            (close)="ws.drawerOrderId.set(null)"
            (orderUpdated)="onDrawerOrderUpdated($event)"
          />
        }
      }

      @defer (when !!ws.readyOrderTarget()) {
        @if (ws.readyOrderTarget(); as readyOrd) {
          <app-order-ready-modal
            [order]="readyOrd"
            (close)="ws.closeReadyModal()"
            (publishToGallery)="onPublishOrderFromReady($event)"
          />
        }
      }

      @defer (when !!ws.trabajoFormContext()) {
        @if (ws.trabajoFormContext(); as ctx) {
          <app-trabajo-form-modal
            [context]="ctx"
            (close)="ws.closeTrabajoForm()"
            (saved)="onTrabajoSaved()"
            (partialSaved)="onTrabajoPartialSaved($event)"
          />
        }
      }

      @if (ws.toastMessage()) {
        <div
          role="status"
          aria-live="polite"
          class="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-carbon text-white text-xs sm:text-sm font-semibold shadow-2xl border border-zinc-700 flex items-center gap-2 whitespace-nowrap"
        >
          <i class="bx bx-check-circle text-emerald-400 text-lg"></i>
          <span>{{ ws.toastMessage() }}</span>
        </div>
      }
    </div>
  `,
})
export class AdminShellComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  readonly pwaService = inject(PwaService);
  readonly ws = inject(AdminWorkspaceService);
  private readonly destroyRef = inject(DestroyRef);

  readonly showActivityPanel = signal(false);

  ngOnInit(): void {
    void this.ws.loadOrders(1, false);
    if (this.authService.isAdmin()) {
      void this.ws.loadMonthlyStats();
    }
    void this.ws.loadMechanics();
    void this.ws.pollRecentActivity();

    const intervalId = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void this.ws.pollRecentActivity();
      }
    }, 45000);

    this.destroyRef.onDestroy(() => {
      clearInterval(intervalId);
      this.ws.resetOverlayState();
    });
  }

  toggleActivityPanel(): void {
    const next = !this.showActivityPanel();
    this.showActivityPanel.set(next);
    if (next) {
      this.ws.markActivityAsRead();
    }
  }

  openActivityOrder(ordenId: string): void {
    this.showActivityPanel.set(false);
    this.ws.drawerOrderId.set(ordenId);
  }

  onDocumentClick(event: Event): void {
    if (!this.showActivityPanel()) return;
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.activity-bell-zone')) {
      this.showActivityPanel.set(false);
    }
  }

  onOrderCreated(newOrder: OrderCard): void {
    this.ws.upsertOrder(newOrder);
    void this.ws.loadOrders(1, false);
    if (this.authService.isAdmin()) {
      void this.ws.loadMonthlyStats();
    }
  }

  onBudgetUpdated(updated: OrderCard): void {
    this.ws.upsertOrder(updated);
    if (this.authService.isAdmin()) {
      void this.ws.loadMonthlyStats();
    }
    this.ws.showToast('Presupuesto actualizado');
  }

  onDetailsSaved(): void {
    void this.ws.loadOrders(1, false);
    if (this.authService.isAdmin()) {
      void this.ws.loadMonthlyStats();
    }
    this.ws.showToast('Datos actualizados');
  }

  onDrawerOrderUpdated(updated: OrderCard): void {
    this.ws.upsertOrder(updated);
    if (this.authService.isAdmin()) {
      void this.ws.loadMonthlyStats();
    }
    this.ws.showToast('Pago actualizado');
  }

  onPublishOrderFromReady(order: OrderCard): void {
    this.ws.closeReadyModal();
    this.ws.openCreateTrabajo(order);
  }

  onTrabajoSaved(): void {
    this.ws.closeTrabajoForm();
    this.ws.notifyTrabajosChanged();
    this.ws.showToast('Trabajo guardado en la galería');
  }

  onTrabajoPartialSaved(failedCount: number): void {
    this.ws.notifyTrabajosChanged();
    this.ws.showToast(
      `Trabajo guardado, pero ${failedCount} foto(s) no se pudieron subir`
    );
  }
}
