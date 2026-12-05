import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { OrdersService } from '../../core/services/orders.service';
import { AdminWorkspaceService } from './admin-workspace.service';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { EstadoOrden, TipoVehiculo } from '../../core/models/order.model';

@Component({
  selector: 'app-admin-metrics-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-primary">Números del mes</h1>
          <p class="text-sm text-muted">Rendimiento operativo, facturación aprobada, cobros y tendencia.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            [(ngModel)]="ws.selectedMetricMonth"
            (change)="ws.loadMonthlyStats()"
            aria-label="Mes"
            class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm font-semibold text-primary focus:outline-none focus:border-volt"
          >
            @for (m of months; track m.value) {
              <option [ngValue]="m.value">{{ m.label }}</option>
            }
          </select>
          <select
            [(ngModel)]="ws.selectedMetricYear"
            (change)="ws.loadMonthlyStats()"
            aria-label="Año"
            class="h-11 px-3 rounded-xl bg-card border border-border-subtle text-sm font-semibold text-primary focus:outline-none focus:border-volt"
          >
            @for (y of years; track y) {
              <option [ngValue]="y">{{ y }}</option>
            }
          </select>
          <button
            type="button"
            (click)="downloadCsv()"
            [disabled]="isExporting()"
            class="h-11 px-4 rounded-xl bg-elevated hover:bg-card border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <i class="bx bx-download text-base text-volt"></i>
            <span>{{ isExporting() ? 'Generando...' : 'Exportar CSV' }}</span>
          </button>
        </div>
      </div>

      @if (ws.metricsError()) {
        <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center justify-between text-sm text-rose-400">
          <span>{{ ws.metricsError() }}</span>
          <button type="button" (click)="ws.loadMonthlyStats()" class="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer">
            Reintentar
          </button>
        </div>
      }

      @if (ws.isLoadingMetrics() && !ws.monthlyStats()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <app-skeleton-card variant="kpi-card" [count]="4" />
        </div>
      } @else if (ws.monthlyStats(); as stats) {
        <!-- Fila 1: KPIs Operativos con comparativa MoM -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div class="rounded-2xl bg-card border border-border-subtle p-4 sm:p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-secondary">Ingresados</span>
              @if (stats.comparativaMesAnterior.totalIngresadosDeltaPct !== null) {
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                  [class]="stats.comparativaMesAnterior.totalIngresadosDeltaPct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'"
                >
                  {{ stats.comparativaMesAnterior.totalIngresadosDeltaPct >= 0 ? '+' : '' }}{{ stats.comparativaMesAnterior.totalIngresadosDeltaPct }}% MoM
                </span>
              }
            </div>
            <p class="text-3xl sm:text-4xl font-mono font-bold text-primary mt-1">{{ stats.resumen.totalIngresados }}</p>
            <p class="text-[11px] text-muted mt-1">{{ stats.resumen.enTaller }} en taller · {{ stats.resumen.entregados }} entregados</p>
          </div>

          <div class="rounded-2xl bg-card border border-border-subtle p-4 sm:p-5">
            <span class="text-xs font-semibold text-secondary">Ticket promedio</span>
            <p class="text-2xl sm:text-3xl font-mono font-bold text-primary mt-1">
              $ {{ stats.resumen.ticketPromedioAprobado | number:'1.0-0' }}
            </p>
            <p class="text-[11px] text-muted mt-1">Sobre órdenes aprobadas</p>
          </div>

          <div class="rounded-2xl bg-card border border-border-subtle p-4 sm:p-5">
            <span class="text-xs font-semibold text-secondary">Tasa de aprobación</span>
            <p class="text-3xl sm:text-4xl font-mono font-bold text-volt mt-1">{{ stats.resumen.tasaAprobacionPorcentaje }}%</p>
            <p class="text-[11px] text-muted mt-1">Aprobado vs. presupuestado</p>
          </div>

          <div class="rounded-2xl bg-card border border-border-subtle p-4 sm:p-5">
            <span class="text-xs font-semibold text-secondary">Estadía promedio</span>
            <p class="text-3xl sm:text-4xl font-mono font-bold text-primary mt-1">
              {{ stats.resumen.tiempoPromedioEstadiaHoras }} <span class="text-base font-sans text-muted">hs</span>
            </p>
            <p class="text-[11px] text-muted mt-1">Desde ingreso hasta entrega</p>
          </div>
        </div>

        <!-- Fila 2: Finanzas + Mano de Obra vs Repuestos -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="rounded-2xl bg-card border border-border-subtle p-5 space-y-1">
            <span class="text-xs text-secondary font-semibold">Total presupuestado</span>
            <p class="text-2xl sm:text-3xl font-mono font-bold text-primary">
              $ {{ stats.resumen.montoCotizadoTotal | number:'1.0-0' }}
            </p>
            <p class="text-xs text-muted">100% de motivos cotizados del mes</p>
          </div>

          <div class="rounded-2xl bg-card border border-border-subtle p-5 space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-xs text-secondary font-semibold">Total aprobado</span>
              @if (stats.comparativaMesAnterior.montoAprobadoDeltaPct !== null) {
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                  [class]="stats.comparativaMesAnterior.montoAprobadoDeltaPct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'"
                >
                  {{ stats.comparativaMesAnterior.montoAprobadoDeltaPct >= 0 ? '+' : '' }}{{ stats.comparativaMesAnterior.montoAprobadoDeltaPct }}% MoM
                </span>
              }
            </div>
            <p class="text-2xl sm:text-3xl font-mono font-bold text-emerald-500">
              $ {{ stats.resumen.montoAprobadoTotal | number:'1.0-0' }}
            </p>
            <p class="text-xs text-muted">Cobrado en el mes: <strong class="text-primary font-mono">$ {{ stats.resumen.totalCobradoMes | number:'1.0-0' }}</strong></p>
          </div>

          <div class="rounded-2xl bg-card border border-border-subtle p-5 space-y-3">
            <span class="text-xs text-secondary font-semibold block">Mano de obra vs. Repuestos (aprobado)</span>
            <div class="flex items-center justify-between text-xs font-mono">
              <span class="text-volt font-bold">M. Obra: $ {{ stats.desglosePorTipoItem.manoDeObraAprobada | number:'1.0-0' }}</span>
              <span class="text-sky-400 font-bold">Rep.: $ {{ stats.desglosePorTipoItem.repuestosAprobados | number:'1.0-0' }}</span>
            </div>
            <div class="h-3 w-full rounded-full bg-elevated overflow-hidden flex">
              <div class="h-full bg-volt transition-all duration-500" [style.width.%]="manoObraPct()"></div>
              <div class="h-full bg-sky-500 transition-all duration-500" [style.width.%]="100 - manoObraPct()"></div>
            </div>
          </div>
        </div>

        <!-- Fila 3: Tendencia 6 meses + Embudo de estados + Mix de flota -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <!-- Tendencia 6 meses -->
          <div class="lg:col-span-6 rounded-2xl bg-card border border-border-subtle p-5 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="font-tech text-sm font-bold uppercase tracking-wider text-primary">Tendencia últimos 6 meses</h2>
              <span class="text-[11px] font-mono text-muted">Monto aprobado (ARS)</span>
            </div>
            <div class="h-44 flex items-end justify-between gap-2 pt-4">
              @for (bar of trendBars(); track bar.label) {
                <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end group min-w-0">
                  <span class="text-[10px] font-mono text-secondary font-semibold group-hover:text-primary truncate max-w-full">
                    {{ formatCompactArs(bar.montoAprobado) }}
                  </span>
                  <div class="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      class="w-full rounded-t-xl bg-volt/80 group-hover:bg-volt transition-all duration-500"
                      [style.height.%]="bar.heightPct"
                      [title]="bar.label + ': $' + (bar.montoAprobado | number:'1.0-0') + ' (' + bar.ingresados + ' autos)'"
                    ></div>
                  </div>
                  <span class="text-[10px] font-mono text-secondary uppercase">{{ bar.label }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Embudo por estado -->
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

          <!-- Mix de vehículos -->
          <div class="lg:col-span-2 rounded-2xl bg-card border border-border-subtle p-5 space-y-3">
            <h2 class="font-tech text-sm font-bold uppercase tracking-wider text-primary">Flota</h2>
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
export class AdminMetricsTabComponent {
  readonly ws = inject(AdminWorkspaceService);
  private readonly ordersService = inject(OrdersService);
  readonly isExporting = signal(false);

  readonly months: ReadonlyArray<{ value: number; label: string }> = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ].map((label, i) => ({ value: i + 1, label }));

  readonly years: ReadonlyArray<number> = (() => {
    const y = new Date().getFullYear();
    return [y - 1, y, y + 1];
  })();

  readonly manoObraPct = computed(() => {
    const split = this.ws.monthlyStats()?.desglosePorTipoItem;
    if (!split) return 50;
    const total = split.manoDeObraAprobada + split.repuestosAprobados;
    if (total <= 0) return 50;
    return Math.round((split.manoDeObraAprobada / total) * 100);
  });

  readonly trendBars = computed(() => {
    const trend = this.ws.monthlyStats()?.tendencia6Meses || [];
    const maxMonto = Math.max(1, ...trend.map((t) => t.montoAprobado));
    return trend.map((t) => ({
      ...t,
      heightPct: t.montoAprobado > 0 ? Math.max(10, Math.round((t.montoAprobado / maxMonto) * 100)) : 4,
    }));
  });

  readonly statusRows = computed(() => {
    const map = this.ws.monthlyStats()?.desglosePorEstado;
    if (!map) return [];
    const entries: Array<{ key: EstadoOrden; label: string }> = [
      { key: 'EN_TALLER', label: 'En taller' },
      { key: 'COTIZADO', label: 'Cotizado' },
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
        this.ordersService.exportMonthlyCsv(this.ws.selectedMetricYear, this.ws.selectedMetricMonth)
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mecanica-gordillo-${this.ws.selectedMetricYear}-${String(this.ws.selectedMetricMonth).padStart(2, '0')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      this.ws.showToast('CSV descargado');
    } catch {
      this.ws.showToast('No se pudo exportar el CSV');
    } finally {
      this.isExporting.set(false);
    }
  }
}
