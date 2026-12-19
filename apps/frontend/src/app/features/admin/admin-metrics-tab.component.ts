import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { OrdersService } from '../../core/services/orders.service';
import { AdminWorkspaceService } from './admin-workspace.service';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { EstadoOrden, TipoVehiculo } from '../../core/models/order.model';
import { MetodoPago, metodoPagoLabel } from '../../core/models/workshop.models';

@Component({
  selector: 'app-admin-metrics-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-volt">Caja y Resumen</span>
          <h1 class="font-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-primary">
            Números del <span class="text-volt">Mes</span>
          </h1>
          <p class="text-xs sm:text-sm text-muted">Lo cobrado en el mes, presupuestos aprobados, saldos pendientes y evolución.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            [ngModel]="ws.selectedMetricMonth()"
            (ngModelChange)="onMonthChange($event)"
            aria-label="Mes"
            class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm font-semibold text-primary focus:outline-none focus:border-volt"
          >
            @for (m of months; track m.value) {
              <option [ngValue]="m.value">{{ m.label }}</option>
            }
          </select>
          <select
            [ngModel]="ws.selectedMetricYear()"
            (ngModelChange)="onYearChange($event)"
            aria-label="Año"
            class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm font-semibold text-primary focus:outline-none focus:border-volt"
          >
            @for (y of years; track y) {
              <option [ngValue]="y">{{ y }}</option>
            }
          </select>
          <button
            type="button"
            (click)="refreshStats()"
            [disabled]="ws.isLoadingMetrics()"
            class="h-11 px-4 rounded-xl bg-card hover:bg-elevated border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <i class="bx bx-refresh text-base text-volt" [class.bx-spin]="ws.isLoadingMetrics()"></i>
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            (click)="downloadCsv()"
            [disabled]="isExporting()"
            class="h-11 px-4 rounded-xl bg-elevated hover:bg-card border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <i class="bx bx-download text-base text-volt"></i>
            <span>{{ isExporting() ? 'Generando...' : 'Descargar planilla' }}</span>
          </button>
        </div>
      </div>

      @if (ws.metricsError()) {
        <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center justify-between text-sm text-rose-600 dark:text-rose-400">
          <span>{{ ws.metricsError() }}</span>
          <button type="button" (click)="refreshStats()" class="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer">
            Reintentar
          </button>
        </div>
      }

      @if (ws.isLoadingMetrics() && !ws.monthlyStats()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <app-skeleton-card variant="kpi-card" [count]="4" />
        </div>
      } @else if (ws.monthlyStats(); as stats) {
        <!-- Fila 1 (Hero Caja): Cobrado en el mes + Presupuesto aprobado + Por cobrar -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <!-- Hero principal: Cobrado en el mes -->
          <div class="lg:col-span-6 rounded-3xl bg-carbon-grid text-white border border-border-dark p-5 sm:p-6 flex flex-col justify-between shadow-cockpit-depth">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                <i class="bx bx-wallet text-base"></i>
                <span>Cobrado en el mes</span>
              </span>
              @if (stats.comparativaMesAnterior.totalCobradoDeltaPct !== null && stats.comparativaMesAnterior.totalCobradoDeltaPct !== undefined) {
                <span
                  class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold"
                  [class]="stats.comparativaMesAnterior.totalCobradoDeltaPct >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'"
                >
                  {{ stats.comparativaMesAnterior.totalCobradoDeltaPct >= 0 ? '+' : '' }}{{ stats.comparativaMesAnterior.totalCobradoDeltaPct }}% vs. mes anterior
                </span>
              }
            </div>

            <div class="my-4">
              <p class="text-3xl sm:text-4xl font-mono font-bold text-white tracking-tight">
                $ {{ stats.resumen.totalCobradoMes | number:'1.0-0' }}
              </p>
              <p class="text-xs text-zinc-400 mt-1.5">
                Plata efectivamente ingresada al taller durante el mes
              </p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-zinc-300 pt-3 border-t border-white/10">
              <span class="inline-flex items-center gap-1.5">
                <span class="h-2 w-2 rounded-full bg-emerald-400 inline-block"></span>
                <span>
                  {{ stats.resumen.cantidadCobrosMes ?? 0 }}
                  {{ (stats.resumen.cantidadCobrosMes ?? 0) === 1 ? 'cobro registrado' : 'cobros registrados' }}
                </span>
              </span>
              <span class="text-amber-300">
                Señas: $ {{ (stats.resumen.totalSenasMes ?? 0) | number:'1.0-0' }}
              </span>
            </div>
          </div>

          <!-- Presupuesto aprobado -->
          <div class="lg:col-span-3 rounded-2xl bg-card border border-border-subtle p-5 flex flex-col justify-between gap-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-secondary">Presupuesto aprobado</span>
              @if (stats.comparativaMesAnterior.montoAprobadoDeltaPct !== null) {
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                  [class]="stats.comparativaMesAnterior.montoAprobadoDeltaPct >= 0 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'"
                >
                  {{ stats.comparativaMesAnterior.montoAprobadoDeltaPct >= 0 ? '+' : '' }}{{ stats.comparativaMesAnterior.montoAprobadoDeltaPct }}%
                </span>
              }
            </div>
            <div>
              <p class="text-2xl sm:text-3xl font-mono font-bold text-primary">
                $ {{ stats.resumen.montoAprobadoTotal | number:'1.0-0' }}
              </p>
              <p class="text-xs text-muted mt-1">
                De $ {{ stats.resumen.montoCotizadoTotal | number:'1.0-0' }} presupuestado ({{ ws.approvalRate() }}%)
              </p>
            </div>
            <div class="pt-2 border-t border-border-subtle flex items-center justify-between text-[11px] font-mono text-muted">
              <span>Efectividad de cierre</span>
              <span class="text-volt font-bold">{{ ws.approvalRate() }}%</span>
            </div>
          </div>

          <!-- Por cobrar -->
          <div class="lg:col-span-3 rounded-2xl bg-card border border-border-subtle p-5 flex flex-col justify-between gap-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-secondary">Por cobrar</span>
              <span class="h-7 w-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center text-sm">
                <i class="bx bx-time-five"></i>
              </span>
            </div>
            <div>
              <p
                class="text-2xl sm:text-3xl font-mono font-bold"
                [class]="saldoPendienteMes() > 0 ? 'text-amber-500' : 'text-emerald-500'"
              >
                $ {{ saldoPendienteMes() | number:'1.0-0' }}
              </p>
              <p class="text-xs text-muted mt-1">
                Saldo pendiente en órdenes aprobadas del mes
              </p>
            </div>
            <div class="pt-2 border-t border-border-subtle flex items-center justify-between text-[11px] font-mono text-muted">
              <span>Ticket promedio</span>
              <span class="text-primary font-bold">$ {{ stats.resumen.ticketPromedioAprobado | number:'1.0-0' }}</span>
            </div>
          </div>
        </div>

        <!-- Fila 2: Cobros por medio de pago + Mano de obra vs Repuestos -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-7 rounded-2xl bg-card border border-border-subtle p-5 space-y-3.5">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-tech text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                <i class="bx bx-credit-card text-volt text-lg"></i>
                <span>Cobros por medio de pago</span>
              </h2>
              <span class="text-[11px] font-mono text-muted">
                Total $ {{ stats.resumen.totalCobradoMes | number:'1.0-0' }}
              </span>
            </div>

            @if (paymentMethodRows().length > 0) {
              <div class="space-y-2.5">
                @for (row of paymentMethodRows(); track row.metodo) {
                  <div class="space-y-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="font-semibold text-primary">
                        {{ row.label }}
                        <span class="text-muted font-normal">
                          ({{ row.cantidad }} {{ row.cantidad === 1 ? 'cobro' : 'cobros' }})
                        </span>
                      </span>
                      <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        $ {{ row.total | number:'1.0-0' }}
                      </span>
                    </div>
                    <div class="h-2 rounded-full bg-elevated overflow-hidden">
                      <div
                        class="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        [style.width.%]="row.pct"
                      ></div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="text-xs text-muted py-4 text-center">
                Todavía no se registraron cobros en este período.
              </p>
            }
          </div>

          <div class="lg:col-span-5 rounded-2xl bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4">
            <div class="space-y-3">
              <span class="text-xs text-secondary font-semibold block">Mano de obra vs. Repuestos (aprobado)</span>
              <div class="flex items-center justify-between text-xs font-mono">
                <span class="text-volt font-bold">M. Obra: $ {{ stats.desglosePorTipoItem.manoDeObraAprobada | number:'1.0-0' }}</span>
                <span class="text-sky-600 dark:text-sky-400 font-bold">Rep.: $ {{ stats.desglosePorTipoItem.repuestosAprobados | number:'1.0-0' }}</span>
              </div>
              <div class="h-3 w-full rounded-full bg-elevated overflow-hidden flex">
                <div class="h-full bg-volt transition-all duration-500" [style.width.%]="manoObraPct()"></div>
                <div class="h-full bg-sky-500 transition-all duration-500" [style.width.%]="100 - manoObraPct()"></div>
              </div>
            </div>

            <!-- Indicadores operativos resumidos -->
            <div class="grid grid-cols-3 gap-2 pt-3 border-t border-border-subtle text-center">
              <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                <span class="block text-[10px] text-muted uppercase">Ingresos</span>
                <span class="font-mono text-base font-bold text-primary">{{ stats.resumen.totalIngresados }}</span>
                @if (stats.comparativaMesAnterior.totalIngresadosDeltaPct !== null) {
                  <span
                    class="block text-[10px] font-mono font-bold"
                    [class]="stats.comparativaMesAnterior.totalIngresadosDeltaPct >= 0 ? 'text-emerald-500' : 'text-rose-500'"
                  >
                    {{ stats.comparativaMesAnterior.totalIngresadosDeltaPct >= 0 ? '+' : '' }}{{ stats.comparativaMesAnterior.totalIngresadosDeltaPct }}%
                  </span>
                }
              </div>
              <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                <span class="block text-[10px] text-muted uppercase">Aprobación</span>
                <span class="font-mono text-base font-bold text-volt">{{ stats.resumen.tasaAprobacionPorcentaje }}%</span>
                <span class="block text-[10px] text-muted">{{ stats.resumen.entregados }} entreg.</span>
              </div>
              <div class="rounded-xl bg-elevated p-2.5 border border-border-subtle">
                <span class="block text-[10px] text-muted uppercase">Estadía</span>
                <span class="font-mono text-base font-bold text-primary">{{ stats.resumen.tiempoPromedioEstadiaHoras }} hs</span>
                <span class="block text-[10px] text-muted">{{ stats.resumen.enTaller }} en taller</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Fila 3: Tendencia 6 meses (Cobrado vs Aprobado) + Por estado + Flota -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <!-- Tendencia 6 meses -->
          <div class="lg:col-span-6 rounded-2xl bg-card border border-border-subtle p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="font-tech text-sm font-bold uppercase tracking-wider text-primary">Tendencia últimos 6 meses</h2>
              <div class="flex items-center gap-3 text-[11px] font-semibold text-secondary">
                <span class="inline-flex items-center gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-sm bg-emerald-500 inline-block"></span>
                  <span>Cobrado</span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-sm bg-volt/80 inline-block"></span>
                  <span>Aprobado</span>
                </span>
              </div>
            </div>
            <div class="h-48 flex items-end justify-between gap-2 pt-4">
              @for (bar of trendBars(); track bar.label) {
                <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end group min-w-0">
                  <div class="text-center leading-tight max-w-full">
                    <span class="block text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold truncate">
                      {{ formatCompactArs(bar.totalCobrado) }}
                    </span>
                    <span class="block text-[9px] font-mono text-muted truncate">
                      {{ formatCompactArs(bar.montoAprobado) }}
                    </span>
                  </div>
                  <div class="w-full max-w-[52px] flex-1 flex items-end justify-center gap-1">
                    <div
                      class="flex-1 rounded-t-lg bg-emerald-500/85 group-hover:bg-emerald-500 transition-all duration-500"
                      [style.height.%]="bar.cobradoHeightPct"
                      [title]="bar.label + ' · Cobrado: $' + (bar.totalCobrado | number:'1.0-0') + ' · Aprobado: $' + (bar.montoAprobado | number:'1.0-0') + ' (' + bar.ingresados + ' autos)'"
                    ></div>
                    <div
                      class="flex-1 rounded-t-lg bg-volt/75 group-hover:bg-volt transition-all duration-500"
                      [style.height.%]="bar.aprobadoHeightPct"
                      [title]="bar.label + ' · Aprobado: $' + (bar.montoAprobado | number:'1.0-0') + ' · Cobrado: $' + (bar.totalCobrado | number:'1.0-0') + ' (' + bar.ingresados + ' autos)'"
                    ></div>
                  </div>
                  <span class="text-[10px] font-mono text-secondary uppercase">{{ bar.label }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Por estado -->
          <div class="lg:col-span-4 rounded-2xl bg-card border border-border-subtle p-5 space-y-3">
            <h2 class="font-tech text-sm font-bold uppercase tracking-wider text-primary">Por estado</h2>
            <div class="space-y-2">
              @for (st of statusRows(); track st.key) {
                <div class="space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-secondary font-semibold">{{ st.label }}</span>
                    <span class="font-mono font-bold text-primary">{{ st.count }}</span>
                  </div>
                  <div class="h-2 rounded-full bg-elevated overflow-hidden">
                    <div class="h-full rounded-full bg-volt" [style.width.%]="st.pct"></div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Flota -->
          <div class="lg:col-span-2 rounded-2xl bg-card border border-border-subtle p-5 space-y-3">
            <h2 class="font-tech text-sm font-bold uppercase tracking-wider text-primary">Vehículos</h2>
            <div class="space-y-2.5">
              @for (v of vehicleRows(); track v.key) {
                <div class="rounded-xl bg-elevated px-3 py-2 border border-border-subtle flex items-center justify-between">
                  <span class="text-xs font-semibold text-secondary">{{ v.label }}</span>
                  <span class="font-mono text-sm font-bold text-primary">{{ v.count }}</span>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class AdminMetricsTabComponent implements OnInit {
  readonly ws = inject(AdminWorkspaceService);
  private readonly ordersService = inject(OrdersService);
  readonly isExporting = signal(false);

  ngOnInit(): void {
    void this.ws.loadMonthlyStats();
  }

  refreshStats(): void {
    void this.ws.loadMonthlyStats();
  }

  onMonthChange(month: number): void {
    this.ws.selectedMetricMonth.set(Number(month));
    void this.ws.loadMonthlyStats();
  }

  onYearChange(year: number): void {
    this.ws.selectedMetricYear.set(Number(year));
    void this.ws.loadMonthlyStats();
  }

  readonly months: ReadonlyArray<{ value: number; label: string }> = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ].map((label, i) => ({ value: i + 1, label }));

  readonly years: ReadonlyArray<number> = (() => {
    const y = new Date().getFullYear();
    return [y - 1, y, y + 1];
  })();

  readonly saldoPendienteMes = computed(() => {
    const res = this.ws.monthlyStats()?.resumen;
    if (!res) return 0;
    if (typeof res.saldoPendienteMes === 'number') {
      return Math.max(0, res.saldoPendienteMes);
    }
    return Math.max(0, Number(res.montoAprobadoTotal || 0) - Number(res.totalCobradoMes || 0));
  });

  readonly paymentMethodRows = computed(() => {
    const raw = this.ws.monthlyStats()?.cobrosPorMetodo || [];
    const filtered = raw.filter((item) => item.total > 0 || item.cantidad > 0);
    const maxTotal = Math.max(1, ...filtered.map((item) => item.total));
    return filtered.map((item) => ({
      metodo: item.metodo as MetodoPago,
      label: metodoPagoLabel(item.metodo),
      total: item.total,
      cantidad: item.cantidad,
      pct: item.total > 0 ? Math.max(8, Math.round((item.total / maxTotal) * 100)) : 0,
    }));
  });

  readonly manoObraPct = computed(() => {
    const split = this.ws.monthlyStats()?.desglosePorTipoItem;
    if (!split) return 50;
    const total = split.manoDeObraAprobada + split.repuestosAprobados;
    if (total <= 0) return 50;
    return Math.round((split.manoDeObraAprobada / total) * 100);
  });

  readonly trendBars = computed(() => {
    const trend = this.ws.monthlyStats()?.tendencia6Meses || [];
    const maxMonto = Math.max(
      1,
      ...trend.flatMap((t) => [t.montoAprobado, t.totalCobrado ?? 0])
    );
    return trend.map((t) => {
      const cobrado = t.totalCobrado ?? 0;
      return {
        ...t,
        totalCobrado: cobrado,
        cobradoHeightPct: cobrado > 0 ? Math.max(10, Math.round((cobrado / maxMonto) * 100)) : 4,
        aprobadoHeightPct: t.montoAprobado > 0 ? Math.max(10, Math.round((t.montoAprobado / maxMonto) * 100)) : 4,
      };
    });
  });

  readonly statusRows = computed(() => {
    const map = this.ws.monthlyStats()?.desglosePorEstado;
    if (!map) return [];
    const entries: Array<{ key: EstadoOrden; label: string }> = [
      { key: 'EN_TALLER', label: 'En taller' },
      { key: 'COTIZADO', label: 'Presupuestado' },
      { key: 'APROBADO', label: 'Aprobado' },
      { key: 'EN_REPARACION', label: 'En reparación' },
      { key: 'LISTO', label: 'Listo' },
      { key: 'ENTREGADO', label: 'Entregado' },
      { key: 'CANCELADO', label: 'Cancelado' },
    ];
    const maxCount = Math.max(1, ...entries.map((e) => map[e.key] || 0));
    return entries.map((e) => {
      const count = map[e.key] || 0;
      return {
        ...e,
        count,
        pct: count > 0 ? Math.max(8, Math.round((count / maxCount) * 100)) : 0,
      };
    });
  });

  readonly vehicleRows = computed(() => {
    const map = this.ws.monthlyStats()?.desglosePorVehiculo;
    if (!map) return [];
    const items: Array<{ key: TipoVehiculo; label: string }> = [
      { key: 'AUTO', label: 'Autos' },
      { key: 'CAMIONETA', label: 'Camionetas' },
      { key: 'UTILITARIO', label: 'Utilitarios' },
      { key: 'MOTO', label: 'Motos' },
    ];
    return items.map((it) => ({ ...it, count: map[it.key] || 0 }));
  });

  formatCompactArs(amount: number): string {
    if (!amount || amount <= 0) return '$0';
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
    if (amount >= 1_000) return `$${Math.round(amount / 1_000)}k`;
    return `$${Math.round(amount)}`;
  }

  async downloadCsv(): Promise<void> {
    this.isExporting.set(true);
    try {
      const blob = await firstValueFrom(
        this.ordersService.exportMonthlyCsv(this.ws.selectedMetricYear(), this.ws.selectedMetricMonth())
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mecanica-gordillo-${this.ws.selectedMetricYear()}-${String(this.ws.selectedMetricMonth()).padStart(2, '0')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      this.ws.showToast('Planilla descargada');
    } catch {
      this.ws.showToast('No se pudo descargar la planilla');
    } finally {
      this.isExporting.set(false);
    }
  }
}
