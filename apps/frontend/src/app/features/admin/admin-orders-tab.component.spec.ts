import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminOrdersTabComponent } from './admin-orders-tab.component';
import { AdminWorkspaceService } from './admin-workspace.service';
import { OrdersService } from '../../core/services/orders.service';
import { AuthService } from '../../core/services/auth.service';
import { OrderCard } from '../../core/models/workshop.models';

describe('AdminOrdersTabComponent', () => {
  it('calcula contadores del cockpit y filtra por mecánico o búsqueda', async () => {
    const mockOrders: OrderCard[] = [
      {
        id: 'o1',
        codigoOrden: '#202611270001',
        hashToken: 'h1',
        vehiculoId: 'v1',
        clienteId: 'c1',
        usuarioId: 'm1',
        estado: 'COTIZADO',
        kilometrajeIngreso: 50000,
        fechaIngreso: '2026-11-27T10:00:00Z',
        totalCotizado: 100000,
        totalAprobado: 0,
        vehiculo: { id: 'v1', patente: 'AA 123 BB', marca: 'Toyota', modelo: 'Hilux', anio: 2022, tipo: 'CAMIONETA' },
        cliente: { id: 'c1', nombre: 'Roberto', telefono: '3804111222' },
        motivos: [{ id: 'mot1', titulo: 'Service', diagnostico: '', estado: 'PENDIENTE', aprobado: false, subtotalMotivo: 100000, items: [] }],
        pagos: [{ id: 'p1', ordenId: 'o1', monto: 20000, metodo: 'EFECTIVO', esSena: true, fechaPago: '2026-11-27T11:00:00Z' }],
      },
      {
        id: 'o2',
        codigoOrden: '#202611270002',
        hashToken: 'h2',
        vehiculoId: 'v2',
        clienteId: 'c2',
        usuarioId: 'm2',
        estado: 'LISTO',
        kilometrajeIngreso: 30000,
        fechaIngreso: '2026-11-25T10:00:00Z',
        totalCotizado: 50000,
        totalAprobado: 50000,
        vehiculo: { id: 'v2', patente: 'ABC 123', marca: 'Ford', modelo: 'Focus', anio: 2018, tipo: 'AUTO' },
        cliente: { id: 'c2', nombre: 'Ana', telefono: '3804333444' },
        motivos: [],
        pagos: [],
      },
    ];

    await TestBed.configureTestingModule({
      imports: [AdminOrdersTabComponent],
      providers: [
        provideRouter([]),
        {
          provide: OrdersService,
          useValue: {
            getOrdersPaged: vi.fn().mockReturnValue(of({ items: mockOrders, total: 2, page: 1, limit: 60, totalPages: 1 })),
            getMonthlyStats: vi.fn().mockReturnValue(of(null)),
            getRecentActivity: vi.fn().mockReturnValue(of([])),
          },
        },
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => true,
            currentUser: () => ({ id: 'm1', nombre: 'Maxi', rol: 'ADMIN' }),
          },
        },
      ],
    }).compileComponents();

    const ws = TestBed.inject(AdminWorkspaceService);
    ws.ordersList.set(mockOrders);

    const fixture = TestBed.createComponent(AdminOrdersTabComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.cockpitCounts().esperandoFirma).toBe(1);
    expect(comp.cockpitCounts().listos).toBe(1);
    expect(comp.filteredOrders()).toHaveLength(2);

    comp.selectedMechanicId.set('m1');
    expect(comp.filteredOrders()).toHaveLength(1);
    expect(comp.filteredOrders()[0].id).toBe('o1');

    comp.selectedMechanicId.set('');
    comp.toggleKpiFilter('esperando_firma');
    expect(comp.orderFilter()).toBe('esperando_firma');
    expect(comp.filteredOrders().map((o) => o.id)).toEqual(['o1']);

    comp.toggleKpiFilter('esperando_firma');
    expect(comp.orderFilter()).toBe('activos');
    expect(comp.filteredOrders()).toHaveLength(2);
  });

  it('muestra toast de error si falla changeOrderStatus', async () => {
    const { throwError } = await import('rxjs');
    const order: OrderCard = {
      id: 'o3',
      codigoOrden: '#202611270003',
      hashToken: 'h3',
      vehiculoId: 'v3',
      clienteId: 'c3',
      estado: 'APROBADO',
      kilometrajeIngreso: 10000,
      fechaIngreso: '2026-11-27T10:00:00Z',
      totalCotizado: 50000,
      totalAprobado: 50000,
      motivos: [],
      pagos: [],
    };

    await TestBed.configureTestingModule({
      imports: [AdminOrdersTabComponent],
      providers: [
        provideRouter([]),
        {
          provide: OrdersService,
          useValue: {
            getOrdersPaged: vi.fn().mockReturnValue(of({ items: [order], total: 1, page: 1, limit: 60, totalPages: 1 })),
            getMonthlyStats: vi.fn().mockReturnValue(of(null)),
            getRecentActivity: vi.fn().mockReturnValue(of([])),
            updateOrderStatus: vi.fn().mockReturnValue(throwError(() => new Error('500'))),
          },
        },
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => false,
            currentUser: () => ({ id: 'm1', nombre: 'Mec', rol: 'MECANICO' }),
          },
        },
      ],
    }).compileComponents();

    const ws = TestBed.inject(AdminWorkspaceService);
    const toastSpy = vi.spyOn(ws, 'showToast');
    const fixture = TestBed.createComponent(AdminOrdersTabComponent);
    fixture.detectChanges();

    await fixture.componentInstance.changeOrderStatus(order, 'EN_REPARACION');
    expect(toastSpy).toHaveBeenCalledWith('No se pudo actualizar el estado de la orden');
  });
});
