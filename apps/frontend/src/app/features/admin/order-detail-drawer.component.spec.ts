import { describe, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { OrderDetailDrawerComponent } from './order-detail-drawer.component';
import { AdminWorkspaceService } from './admin-workspace.service';
import { OrdersService } from '../../core/services/orders.service';
import { AuthService } from '../../core/services/auth.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { OrderCard } from '../../core/models/workshop.models';

function buildOrder(overrides?: Partial<OrderCard>): OrderCard {
  return {
    id: 'ord-1',
    codigoOrden: '#202612190001',
    hashToken: 'hash-1',
    vehiculoId: 'v1',
    clienteId: 'c1',
    estado: 'EN_REPARACION',
    kilometrajeIngreso: 85000,
    fechaIngreso: '2026-12-19T10:00:00.000Z',
    totalCotizado: 150000,
    totalAprobado: 100000,
    vehiculo: {
      id: 'v1',
      patente: 'AA 123 BB',
      marca: 'Toyota',
      modelo: 'Corolla',
      anio: 2021,
      tipo: 'AUTO',
    },
    cliente: {
      id: 'c1',
      nombre: 'Carlos Pérez',
      telefono: '3804111222',
    },
    motivos: [
      {
        id: 'mot-1',
        titulo: 'Frenos delanteros',
        diagnostico: 'Pastillas gastadas',
        estado: 'APROBADO',
        aprobado: true,
        subtotalMotivo: 100000,
        items: [
          {
            id: 'it-1',
            tipo: 'REPUESTO',
            descripcion: 'Juego de pastillas',
            precioUnitario: 100000,
            cantidad: 1,
            descuentoPorcentaje: 0,
            baseImponible: 100000,
            subtotal: 100000,
          },
        ],
      },
      {
        id: 'mot-2',
        titulo: 'Alineación y balanceo',
        diagnostico: '',
        estado: 'RECHAZADO',
        aprobado: false,
        subtotalMotivo: 50000,
        items: [
          {
            id: 'it-2',
            tipo: 'MANO_DE_OBRA',
            descripcion: 'Alineación',
            precioUnitario: 50000,
            cantidad: 1,
            descuentoPorcentaje: 0,
            baseImponible: 50000,
            subtotal: 50000,
          },
        ],
      },
    ],
    pagos: [
      {
        id: 'pay-1',
        ordenId: 'ord-1',
        monto: 40000,
        metodo: 'EFECTIVO',
        esSena: true,
        fechaPago: '2026-12-19T12:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

describe('OrderDetailDrawerComponent', () => {
  const setup = async (rol: 'ADMIN' | 'MECANICO', order: OrderCard) => {
    const getOrderByIdMock = vi.fn().mockReturnValue(of(order));
    const updateMotivoEstadoMock = vi.fn();
    const addAdditionalMotivoMock = vi.fn();
    const addOrderPaymentMock = vi.fn();
    const deleteOrderPaymentMock = vi.fn();

    await TestBed.configureTestingModule({
      imports: [OrderDetailDrawerComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => rol === 'ADMIN',
            currentUser: () => ({ id: 'u1', nombre: 'Usuario', rol }),
          },
        },
        {
          provide: OrdersService,
          useValue: {
            getOrderById: getOrderByIdMock,
            updateMotivoEstado: updateMotivoEstadoMock,
            addAdditionalMotivo: addAdditionalMotivoMock,
            addOrderPayment: addOrderPaymentMock,
            deleteOrderPayment: deleteOrderPaymentMock,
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

    const fixture = TestBed.createComponent(OrderDetailDrawerComponent);
    fixture.componentRef.setInput('orderId', order.id);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return {
      fixture,
      comp: fixture.componentInstance,
      ws: TestBed.inject(AdminWorkspaceService),
      updateMotivoEstadoMock,
      addAdditionalMotivoMock,
      addOrderPaymentMock,
      deleteOrderPaymentMock,
    };
  };

  it('oculta el botón de eliminar pago para MECANICO y lo muestra para ADMIN', async () => {
    const { fixture: mechFixture } = await setup('MECANICO', buildOrder());
    const mechEl = mechFixture.nativeElement as HTMLElement;
    expect(mechEl.querySelector('button[aria-label="Eliminar pago"]')).toBeNull();

    TestBed.resetTestingModule();

    const { fixture: adminFixture } = await setup('ADMIN', buildOrder());
    const adminEl = adminFixture.nativeElement as HTMLElement;
    expect(adminEl.querySelector('button[aria-label="Eliminar pago"]')).toBeTruthy();
  });

  it('muestra alerta ámbar cuando lo cobrado supera lo aprobado y permite completar saldo en un toque', async () => {
    const overpaidOrder = buildOrder({
      totalAprobado: 100000,
      pagos: [
        {
          id: 'pay-1',
          ordenId: 'ord-1',
          monto: 130000,
          metodo: 'TRANSFERENCIA',
          esSena: false,
          fechaPago: '2026-12-19T12:00:00.000Z',
        },
      ],
    });
    const { fixture } = await setup('ADMIN', overpaidOrder);
    const el = fixture.nativeElement as HTMLElement;
    const alert = el.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Cobraste');
    expect(alert?.textContent).toContain('30,000');
    expect(alert?.textContent).toContain('más de lo aprobado');

    TestBed.resetTestingModule();

    const pendingOrder = buildOrder(); // aprobado 100000, cobrado 40000 -> saldo 60000
    const { fixture: pendingFixture, comp } = await setup('MECANICO', pendingOrder);
    const pendingEl = pendingFixture.nativeElement as HTMLElement;
    const fillBtn = Array.from(pendingEl.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Completar saldo')
    );
    expect(fillBtn).toBeTruthy();
    fillBtn?.click();
    pendingFixture.detectChanges();

    expect(comp.newPaymentMonto()).toBe(60000);
    expect(comp.newPaymentEsSena()).toBe(false);
  });

  it('permite aprobar y quitar trabajos post-firma para MECANICO y emite orderUpdated', async () => {
    const initial = buildOrder();
    const updatedOrder = buildOrder({
      totalAprobado: 150000,
      motivos: initial.motivos?.map((m) =>
        m.id === 'mot-2' ? { ...m, estado: 'APROBADO', aprobado: true } : m
      ),
    });

    const { fixture, comp, ws, updateMotivoEstadoMock } = await setup('MECANICO', initial);
    updateMotivoEstadoMock.mockReturnValue(of(updatedOrder));

    const updatedSpy = vi.fn();
    comp.orderUpdated.subscribe(updatedSpy);
    const toastSpy = vi.spyOn(ws, 'showToast');

    const el = fixture.nativeElement as HTMLElement;
    const approveBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === 'Aprobar trabajo'
    );
    expect(approveBtn).toBeTruthy();
    approveBtn?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(updateMotivoEstadoMock).toHaveBeenCalledWith('ord-1', 'mot-2', 'APROBADO');
    expect(updatedSpy).toHaveBeenCalledWith(updatedOrder);
    expect(toastSpy).toHaveBeenCalledWith('Trabajo aprobado');
    expect(comp.detail()?.totalAprobado).toBe(150000);
  });

  it('permite agregar un trabajo adicional desde el drawer y emite orderUpdated', async () => {
    const initial = buildOrder();
    const updatedOrder = buildOrder({
      totalCotizado: 175000,
      totalAprobado: 125000,
      motivos: [
        ...(initial.motivos || []),
        {
          id: 'mot-3',
          titulo: 'Lámpara trasera',
          diagnostico: 'Quemada',
          estado: 'APROBADO',
          aprobado: true,
          subtotalMotivo: 25000,
          items: [
            {
              id: 'it-3',
              tipo: 'REPUESTO',
              descripcion: 'Foco H7',
              precioUnitario: 25000,
              cantidad: 1,
              descuentoPorcentaje: 0,
              baseImponible: 25000,
              subtotal: 25000,
            },
          ],
        },
      ],
    });

    const { fixture, comp, ws, addAdditionalMotivoMock } = await setup('MECANICO', initial);
    addAdditionalMotivoMock.mockReturnValue(of(updatedOrder));

    const updatedSpy = vi.fn();
    comp.orderUpdated.subscribe(updatedSpy);
    const toastSpy = vi.spyOn(ws, 'showToast');

    comp.toggleAddMotivoForm();
    comp.additionalTitulo.set('Lámpara trasera');
    comp.additionalDiagnostico.set('Quemada');
    comp.updateAdditionalItem(0, {
      tipo: 'REPUESTO',
      descripcion: 'Foco H7',
      precioUnitario: 25000,
      cantidad: 1,
    });
    fixture.detectChanges();

    await comp.submitAdditionalMotivo();
    fixture.detectChanges();

    expect(addAdditionalMotivoMock).toHaveBeenCalledWith('ord-1', {
      titulo: 'Lámpara trasera',
      diagnostico: 'Quemada',
      items: [
        {
          tipo: 'REPUESTO',
          descripcion: 'Foco H7',
          precioUnitario: 25000,
          cantidad: 1,
        },
      ],
    });
    expect(updatedSpy).toHaveBeenCalledWith(updatedOrder);
    expect(toastSpy).toHaveBeenCalledWith('Trabajo adicional agregado');
    expect(comp.showAddMotivoForm()).toBe(false);
    expect(comp.detail()?.motivos?.length).toBe(3);
  });
});
