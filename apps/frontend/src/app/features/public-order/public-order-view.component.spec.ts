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
        aprobado: false,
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

  it('pre-selecciona motivos PENDIENTE que llegan con aprobado: false desde backend', () => {
    const fixture = TestBed.createComponent(PublicOrderViewComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.localMotivos()).toHaveLength(1);
    expect(comp.localMotivos()[0].aprobado).toBe(true);
    expect(comp.approvedCount()).toBe(1);
    expect(comp.rejectedCount()).toBe(0);
    expect(comp.submitCtaLabel()).toBe('✓ Confirmar y aprobar este trabajo');

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Trabajo 1 de 1');
    expect(text).toContain('✓ Incluido');
    expect(text).toContain('Resumen de tu elección');
    expect(text).not.toContain('Sello Hash');
  });

  it('al destildar 1 de 2 trabajos muestra la alerta ámbar, actualiza el resumen y firma solo el aprobado', () => {
    const twoMotivosOrder: PublicOrderData = {
      ...mockOrderData,
      orden: {
        ...mockOrderData.orden,
        totalCotizado: 130000,
      },
      motivos: [
        {
          id: 'm1',
          titulo: 'Service 10k',
          diagnostico: 'Aceite y filtros',
          estado: 'PENDIENTE',
          aprobado: false,
          subtotalMotivo: 80000,
          items: [],
        },
        {
          id: 'm2',
          titulo: 'Cambio de pastillas de freno',
          diagnostico: 'Frenos delanteros gastados',
          estado: 'PENDIENTE',
          aprobado: false,
          subtotalMotivo: 50000,
          items: [],
        },
      ],
    };
    getPublicOrderMock.mockReturnValueOnce(of(twoMotivosOrder));

    const fixture = TestBed.createComponent(PublicOrderViewComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    // Ambos llegan pre-seleccionados por defecto
    expect(comp.approvedCount()).toBe(2);
    expect(comp.rejectedCount()).toBe(0);
    expect(comp.submitCtaLabel()).toBe('✓ Confirmar y aprobar los 2 trabajos');
    let text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Tenés 2 trabajos presupuestados');
    expect(text).toContain('Incluir todos');
    expect(text).toContain('Quitar todos');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();

    // Destildar el segundo trabajo
    comp.toggleMotivo('m2');
    fixture.detectChanges();

    expect(comp.approvedCount()).toBe(1);
    expect(comp.rejectedCount()).toBe(1);
    expect(comp.submitCtaLabel()).toBe('✓ Confirmar y aprobar 1 de 2 trabajos');

    text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Este trabajo no se va a realizar');
    expect(text).toContain('Vas a aprobar 1 de 2 trabajos');

    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alertEl).toBeTruthy();
    expect(alertEl?.textContent).toContain('dejaste 1 trabajo sin incluir');

    // Firmar y enviar solo el trabajo aprobado
    comp.hasSignature.set(true);
    comp.confirmarOrden('SI');

    expect(confirmPublicOrderMock).toHaveBeenCalledWith('tok-abc', {
      decision: 'SI',
      motivosAprobadosIds: ['m1'],
      firmaBase64: 'data:image/png;base64,iVBORw0KGgo=',
    });
  });

  it('conserva el estado exacto de motivos cuando la orden ya está aprobada', () => {
    const approvedOrder: PublicOrderData = {
      ...mockOrderData,
      orden: {
        ...mockOrderData.orden,
        estado: 'APROBADO',
        totalCotizado: 130000,
        totalAprobado: 80000,
        estaAprobada: true,
      },
      motivos: [
        {
          id: 'm1',
          titulo: 'Service 10k',
          diagnostico: 'Aceite y filtros',
          estado: 'APROBADO',
          aprobado: true,
          subtotalMotivo: 80000,
          items: [],
        },
        {
          id: 'm2',
          titulo: 'Frenos',
          diagnostico: 'Pastillas',
          estado: 'RECHAZADO',
          aprobado: false,
          subtotalMotivo: 50000,
          items: [],
        },
      ],
      firma: {
        fechaHora: '2026-12-13T12:00:00Z',
        firmaUrl: 'https://res.cloudinary.com/demo/firmas/sig.png',
      },
    };
    getPublicOrderMock.mockReturnValueOnce(of(approvedOrder));

    const fixture = TestBed.createComponent(PublicOrderViewComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.localMotivos().map((m) => m.aprobado)).toEqual([true, false]);
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('COMPROBANTE DE APROBACIÓN FIRMADO');
    expect(text).not.toContain('Sello Hash');
    expect(text).not.toContain('IP Origen');
    expect(text).not.toContain('INMUTABLE');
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
