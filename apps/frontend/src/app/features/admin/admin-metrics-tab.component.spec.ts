import { describe, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AdminMetricsTabComponent } from './admin-metrics-tab.component';
import { AdminWorkspaceService } from './admin-workspace.service';
import { OrdersService } from '../../core/services/orders.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { MonthlyStatsResponse } from '../../core/models/workshop.models';

function buildStats(overrides?: Partial<MonthlyStatsResponse>): MonthlyStatsResponse {
  return {
    periodo: {
      anio: 2026,
      mes: 12,
      desde: '2026-12-01T00:00:00.000Z',
      hasta: '2026-12-31T23:59:59.999Z',
    },
    resumen: {
      totalIngresados: 18,
      enTaller: 5,
      entregados: 13,
      montoCotizadoTotal: 2_500_000,
      montoAprobadoTotal: 2_000_000,
      totalCobradoMes: 1_650_000,
      cantidadCobrosMes: 14,
      totalSenasMes: 300_000,
      saldoPendienteMes: 350_000,
      ticketPromedioAprobado: 153_846,
      tasaAprobacionPorcentaje: 80,
      tiempoPromedioEstadiaHoras: 28,
    },
    desglosePorVehiculo: {
      AUTO: 10,
      CAMIONETA: 5,
      UTILITARIO: 2,
      MOTO: 1,
    },
    desglosePorEstado: {
      EN_TALLER: 2,
      COTIZADO: 1,
      APROBADO: 1,
      EN_REPARACION: 1,
      LISTO: 0,
      ENTREGADO: 13,
      CANCELADO: 0,
    },
    desglosePorTipoItem: {
      manoDeObraAprobada: 1_200_000,
      repuestosAprobados: 800_000,
    },
    comparativaMesAnterior: {
      totalIngresadosDeltaPct: 12,
      montoAprobadoDeltaPct: 8,
      totalCobradoDeltaPct: 15,
    },
    cobrosPorMetodo: [
      { metodo: 'EFECTIVO', total: 850_000, cantidad: 7 },
      { metodo: 'TRANSFERENCIA', total: 550_000, cantidad: 5 },
      { metodo: 'MERCADO_PAGO', total: 250_000, cantidad: 2 },
    ],
    tendencia6Meses: [
      { anio: 2026, mes: 11, label: 'Nov', ingresados: 16, montoAprobado: 1_850_000, totalCobrado: 1_430_000 },
      { anio: 2026, mes: 12, label: 'Dic', ingresados: 18, montoAprobado: 2_000_000, totalCobrado: 1_650_000 },
    ],
    ...overrides,
  };
}

describe('AdminMetricsTabComponent', () => {
  it('siempre recarga las métricas en ngOnInit incluso cuando ya hay datos en cache', async () => {
    const staleStats = buildStats({
      resumen: {
        ...buildStats().resumen,
        totalCobradoMes: 500_000,
      },
    });
    const freshStats = buildStats();
    const getMonthlyStatsMock = vi.fn().mockReturnValue(of(freshStats));

    await TestBed.configureTestingModule({
      imports: [AdminMetricsTabComponent],
      providers: [
        {
          provide: OrdersService,
          useValue: {
            getMonthlyStats: getMonthlyStatsMock,
            exportMonthlyCsv: vi.fn(),
          },
        },
        {
          provide: WorkshopService,
          useValue: {
            listMechanics: vi.fn().mockReturnValue(of([])),
          },
        },
      ],
    }).compileComponents();

    const ws = TestBed.inject(AdminWorkspaceService);
    ws.monthlyStats.set(staleStats);

    const fixture = TestBed.createComponent(AdminMetricsTabComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(getMonthlyStatsMock).toHaveBeenCalledTimes(1);
    expect(ws.monthlyStats()?.resumen.totalCobradoMes).toBe(1_650_000);
  });

  it('muestra Cobrado en el mes, Cobros por medio de pago y permite actualizar manualmente', async () => {
    const stats = buildStats();
    const getMonthlyStatsMock = vi.fn().mockReturnValue(of(stats));

    await TestBed.configureTestingModule({
      imports: [AdminMetricsTabComponent],
      providers: [
        {
          provide: OrdersService,
          useValue: {
            getMonthlyStats: getMonthlyStatsMock,
            exportMonthlyCsv: vi.fn(),
          },
        },
        {
          provide: WorkshopService,
          useValue: {
            listMechanics: vi.fn().mockReturnValue(of([])),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminMetricsTabComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent || '';

    expect(text).toContain('Cobrado en el mes');
    expect(text).toContain('1,650,000');
    expect(text).toContain('14 cobros registrados');
    expect(text).toContain('300,000');
    expect(text).toContain('350,000');
    expect(text).toContain('Cobros por medio de pago');
    expect(text).toContain('Efectivo');
    expect(text).toContain('Transferencia');
    expect(text).toContain('Mercado Pago');
    expect(text).not.toContain('MoM');

    const refreshBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Actualizar')
    );
    expect(refreshBtn).toBeTruthy();
    refreshBtn?.click();
    await fixture.whenStable();

    expect(getMonthlyStatsMock).toHaveBeenCalledTimes(2);
  });
});
