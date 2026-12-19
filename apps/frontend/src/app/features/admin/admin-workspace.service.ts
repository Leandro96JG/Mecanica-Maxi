import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { OrdersService } from '../../core/services/orders.service';
import { WorkshopService } from '../../core/services/workshop.service';
import {
  ClientSummary,
  MechanicOption,
  MonthlyStatsResponse,
  OrderCard,
  RecentActivityItem,
  VehicleSummary,
} from '../../core/models/workshop.models';
import { EstadoOrden } from '../../core/models/order.model';
import { TrabajoAdmin } from '../../core/models/trabajo.models';

export interface TrabajoFormContext {
  mode: 'create' | 'edit';
  trabajo?: TrabajoAdmin;
  fromOrder?: OrderCard;
}

export interface NewOrderPrefill {
  patente?: string;
  marcaModelo?: string;
  clienteNombre?: string;
  clienteTelefono?: string;
  observaciones?: string;
  turnoId?: string;
}

export interface EditDetailsTarget {
  orderId?: string | null;
  kilometrajeIngreso?: number | null;
  nivelCombustible?: string | null;
  observacionesRecepcion?: string | null;
  fechaEstimadaEntrega?: string | null;
  usuarioId?: string | null;
  vehiculo?: VehicleSummary | null;
  cliente?: ClientSummary | null;
}

@Injectable({
  providedIn: 'root',
})
export class AdminWorkspaceService {
  private readonly ordersService = inject(OrdersService);
  private readonly workshopService = inject(WorkshopService);

  // Órdenes
  readonly ordersList = signal<OrderCard[]>([]);
  readonly totalOrdersCount = signal<number>(0);
  readonly currentPage = signal<number>(1);
  readonly totalPages = signal<number>(1);
  readonly isLoadingOrders = signal<boolean>(false);
  readonly ordersError = signal<string>('');

  // Métricas
  readonly monthlyStats = signal<MonthlyStatsResponse | null>(null);
  readonly isLoadingMetrics = signal<boolean>(false);
  readonly metricsError = signal<string>('');
  readonly selectedMetricMonth = signal<number>(new Date().getMonth() + 1);
  readonly selectedMetricYear = signal<number>(new Date().getFullYear());

  // Mecánicos y actividad en vivo
  readonly mechanics = signal<MechanicOption[]>([]);
  readonly recentSignatures = signal<RecentActivityItem[]>([]);
  readonly unreadSignaturesCount = signal<number>(0);

  // Modales y Drawer compartidos
  readonly selectedOrder = signal<OrderCard | null>(null);
  readonly drawerOrderId = signal<string | null>(null);
  readonly showNewOrderModal = signal<boolean>(false);
  readonly newOrderPrefill = signal<NewOrderPrefill | null>(null);
  readonly showPdfModal = signal<boolean>(false);
  readonly showPhotosModal = signal<boolean>(false);
  readonly showBudgetModal = signal<boolean>(false);
  readonly editDetailsTarget = signal<EditDetailsTarget | null>(null);
  readonly readyOrderTarget = signal<OrderCard | null>(null);
  readonly trabajoFormContext = signal<TrabajoFormContext | null>(null);
  readonly trabajosRefreshTick = signal<number>(0);

  // Toast
  readonly toastMessage = signal<string>('');
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private lastKnownSignatureIds = new Set<string>();
  private activityInitialized = false;
  private lastActivitySince: string | undefined;

  readonly approvalRate = computed(() => {
    const stats = this.monthlyStats()?.resumen;
    if (!stats || !stats.montoCotizadoTotal) return 0;
    return Math.round((stats.montoAprobadoTotal / stats.montoCotizadoTotal) * 100);
  });

  async loadOrders(
    page = 1,
    append = false,
    filters?: { q?: string; usuarioId?: string }
  ): Promise<void> {
    this.isLoadingOrders.set(true);
    this.ordersError.set('');
    try {
      const res = await firstValueFrom(
        this.ordersService.getOrdersPaged({
          page,
          limit: 60,
          q: filters?.q,
          usuarioId: filters?.usuarioId,
        })
      );
      const items = res.items || [];
      this.totalOrdersCount.set(res.total);
      this.currentPage.set(res.page);
      this.totalPages.set(res.totalPages);

      if (append) {
        this.ordersList.update((prev) => {
          const ids = new Set(prev.map((o) => o.id));
          return [...prev, ...items.filter((i) => !ids.has(i.id))];
        });
      } else {
        this.ordersList.set(items);
      }

      const cur = this.selectedOrder();
      if (cur) {
        const fresh = this.ordersList().find((o) => o.id === cur.id);
        if (fresh) this.selectedOrder.set(fresh);
      }
    } catch {
      this.ordersError.set('No pudimos cargar las órdenes del taller.');
    } finally {
      this.isLoadingOrders.set(false);
    }
  }

  async loadMonthlyStats(
    year = this.selectedMetricYear(),
    month = this.selectedMetricMonth()
  ): Promise<void> {
    this.selectedMetricYear.set(year);
    this.selectedMetricMonth.set(month);
    this.isLoadingMetrics.set(true);
    this.metricsError.set('');
    try {
      const stats = await firstValueFrom(this.ordersService.getMonthlyStats(year, month));
      this.monthlyStats.set(stats);
    } catch {
      this.metricsError.set('No pudimos cargar los números del mes.');
    } finally {
      this.isLoadingMetrics.set(false);
    }
  }

  async loadMechanics(): Promise<void> {
    try {
      const list = await firstValueFrom(this.workshopService.listMechanics());
      this.mechanics.set(list || []);
    } catch {
      // No bloquea el panel
    }
  }

  async pollRecentActivity(): Promise<void> {
    try {
      const list = await firstValueFrom(
        this.ordersService.getRecentActivity(this.lastActivitySince)
      );
      if (list.length > 0) {
        const newestIso = list.reduce(
          (max, item) => (item.fechaHora > max ? item.fechaHora : max),
          list[0].fechaHora
        );
        this.lastActivitySince = newestIso;
      }

      if (!this.activityInitialized) {
        this.activityInitialized = true;
        this.recentSignatures.set(list);
        list.forEach((item) => this.lastKnownSignatureIds.add(item.id));
        return;
      }

      const newlySigned = list.filter((item) => !this.lastKnownSignatureIds.has(item.id));
      if (newlySigned.length > 0) {
        newlySigned.forEach((item) => this.lastKnownSignatureIds.add(item.id));
        this.recentSignatures.update((prev) => {
          const seen = new Set(newlySigned.map((i) => i.id));
          return [...newlySigned, ...prev.filter((p) => !seen.has(p.id))].slice(0, 20);
        });
        this.unreadSignaturesCount.update((c) => c + newlySigned.length);
        const first = newlySigned[0];
        this.showToast(`¡${first.clienteNombre} firmó ${first.patente}!`);
        void this.loadOrders(1, false);
        if (this.monthlyStats()) {
          void this.loadMonthlyStats();
        }
      }
    } catch {
      // Silencioso en polling en segundo plano
    }
  }

  markActivityAsRead(): void {
    this.unreadSignaturesCount.set(0);
  }

  upsertOrder(updated: OrderCard): void {
    this.ordersList.update((list) => {
      const exists = list.some((o) => o.id === updated.id);
      return exists ? list.map((o) => (o.id === updated.id ? updated : o)) : [updated, ...list];
    });
    if (this.selectedOrder()?.id === updated.id) {
      this.selectedOrder.set(updated);
    }
  }

  removeOrderFromList(orderId: string): void {
    this.ordersList.update((list) => list.filter((o) => o.id !== orderId));
    if (this.drawerOrderId() === orderId) {
      this.drawerOrderId.set(null);
    }
  }

  openNewOrderModal(prefill: NewOrderPrefill | null = null): void {
    this.newOrderPrefill.set(prefill);
    this.showNewOrderModal.set(true);
  }

  openDetailDrawer(order: OrderCard): void {
    this.selectedOrder.set(order);
    this.drawerOrderId.set(order.id);
  }

  openPdf(order: OrderCard): void {
    this.selectedOrder.set(order);
    this.showPdfModal.set(true);
  }

  openPhotos(order: OrderCard): void {
    this.selectedOrder.set(order);
    this.showPhotosModal.set(true);
  }

  openBudget(order: OrderCard): void {
    this.selectedOrder.set(order);
    this.showBudgetModal.set(true);
  }

  openEditDetails(target: EditDetailsTarget): void {
    this.editDetailsTarget.set(target);
  }

  openReadyModal(order: OrderCard): void {
    this.readyOrderTarget.set(order);
  }

  closeReadyModal(): void {
    this.readyOrderTarget.set(null);
  }

  openCreateTrabajo(fromOrder?: OrderCard): void {
    this.trabajoFormContext.set({ mode: 'create', fromOrder });
  }

  openEditTrabajo(trabajo: TrabajoAdmin): void {
    this.trabajoFormContext.set({ mode: 'edit', trabajo });
  }

  closeTrabajoForm(): void {
    this.trabajoFormContext.set(null);
  }

  notifyTrabajosChanged(): void {
    this.trabajosRefreshTick.update((n) => n + 1);
  }

  resetOverlayState(): void {
    this.selectedOrder.set(null);
    this.drawerOrderId.set(null);
    this.showNewOrderModal.set(false);
    this.newOrderPrefill.set(null);
    this.showPdfModal.set(false);
    this.showPhotosModal.set(false);
    this.showBudgetModal.set(false);
    this.editDetailsTarget.set(null);
    this.readyOrderTarget.set(null);
    this.trabajoFormContext.set(null);
  }

  showToast(msg: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(msg);
    this.toastTimer = setTimeout(() => this.toastMessage.set(''), 3400);
  }

  isOrderApproved(ord: OrderCard): boolean {
    return (
      ['APROBADO', 'EN_REPARACION', 'LISTO', 'ENTREGADO'].includes(ord.estado) ||
      Boolean(ord.firma) ||
      Number(ord.totalAprobado) > 0
    );
  }

  isOrderPartiallyApproved(ord: OrderCard): boolean {
    if (!this.isOrderApproved(ord)) return false;
    return Number(ord.totalAprobado || 0) < Number(ord.totalCotizado || 0);
  }

  hasMotivos(ord: OrderCard): boolean {
    return Array.isArray(ord.motivos) && ord.motivos.length > 0;
  }

  getTotalCobrado(ord: OrderCard): number {
    return (ord.pagos || []).reduce((acc, p) => acc + Number(p.monto || 0), 0);
  }

  previousStatusOf(ord: OrderCard): { status: EstadoOrden; label: string } | null {
    switch (ord.estado) {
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
}
