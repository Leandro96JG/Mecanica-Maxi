import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PublicOrderViewComponent } from './public-order-view.component';
import { OrdersService } from '../../core/services/orders.service';
import { PublicOrderData } from '../../core/models/order.model';

describe('PublicOrderViewComponent - Firma Digital E2E', () => {
  const mockOrderData: PublicOrderData = {
    taller: {
      nombre: 'Mecánica Gordillo',
      eslogan: 'Servicios',
      localidad: 'La Rioja',
      telefonoWhatsApp: '+5493804201750',
      direccion: 'La Rioja',
    },
    orden: {
      id: 'ord-1',
      codigoOrden: '#202612130001',
      hashToken: 'tok-abc',
      fechaIngreso: '2026-12-13T10:00:00Z',
      estado: 'COTIZADO',
      kilometraje: 50000,
      totalCotizado: 80000,
      totalAprobado: 0,
      estaAprobada: false,
    },
    vehiculo: {
      patente: 'AA 123 BB',
      marcaModelo: 'Toyota Hilux',
      anio: 2022,
      tipo: 'CAMIONETA',
    },
    cliente: {
      nombre: 'Juan Pérez',
      localidad: 'La Rioja',
    },
    motivos: [
      {
        id: 'm1',
        titulo: 'Service 10k',
        diagnostico: 'Cambio completo',
        estado: 'PENDIENTE',
        aprobado: true,
        subtotalMotivo: 80000,
        items: [],
      },
    ],
    evidencias: [],
    firma: null,
  };

  let getPublicOrderMock: ReturnType<typeof vi.fn>;
  let confirmPublicOrderMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getPublicOrderMock = vi.fn().mockReturnValue(of(mockOrderData));
    confirmPublicOrderMock = vi.fn().mockReturnValue(
      of({
        success: true,
        codigoOrden: '#202612130001',
        estado: 'APROBADO',
        totalAprobado: 80000,
        totalCotizado: 80000,
        fechaFirma: '2026-12-13T12:00:00Z',
        firmaUrl: 'https://res.cloudinary.com/demo/firmas/sig.png',
      }),
    );

    const mockCtx = {
      setTransform: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      clearRect: vi.fn(),
      drawImage: vi.fn(),
    };

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,iVBORw0KGgo=');

    await TestBed.configureTestingModule({
      imports: [PublicOrderViewComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: { get: () => 'tok-abc' } },
          },
        },
        {
          provide: OrdersService,
          useValue: {
            getPublicOrder: getPublicOrderMock,
            confirmPublicOrder: confirmPublicOrderMock,
          },
        },
      ],
    }).compileComponents();
  });

  it('captura trazo con Pointer Events y envía firmaBase64 al confirmar', () => {
    const fixture = TestBed.createComponent(PublicOrderViewComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    expect(canvas).toBeTruthy();
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 300,
      height: 180,
      right: 300,
      bottom: 180,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    comp.onPointerDown({ pointerId: 1, clientX: 25, clientY: 30 } as PointerEvent);
    comp.onPointerMove({ pointerId: 1, clientX: 60, clientY: 45 } as PointerEvent);
    comp.onPointerUp({ pointerId: 1 } as PointerEvent);

    expect(comp.hasSignature()).toBe(true);

    comp.confirmarOrden('SI');

    expect(confirmPublicOrderMock).toHaveBeenCalledWith('tok-abc', {
      decision: 'SI',
      motivosAprobadosIds: ['m1'],
      firmaBase64: 'data:image/png;base64,iVBORw0KGgo=',
    });
    expect(comp.orderData()?.orden.estaAprobada).toBe(true);
    expect(comp.orderData()?.orden.estado).toBe('APROBADO');
  });

  it('activa confirmNeedsReload ante 409 Conflict y formatea errores de servidor', () => {
    confirmPublicOrderMock.mockReturnValueOnce(
      throwError(() => ({
        status: 409,
        error: { message: 'El presupuesto fue actualizado por el taller.' },
      })),
    );

    const fixture = TestBed.createComponent(PublicOrderViewComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.hasSignature.set(true);
    comp.confirmarOrden('SI');

    expect(comp.confirmNeedsReload()).toBe(true);
    expect(comp.confirmError()).toContain('presupuesto fue actualizado');
  });
});
