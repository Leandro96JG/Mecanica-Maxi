import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VehicleTrackerWidgetComponent } from './vehicle-tracker-widget.component';
import { OrdersService } from '../../core/services/orders.service';

describe('VehicleTrackerWidgetComponent', () => {
  let ordersServiceMock: { trackPublicByPatente: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(async () => {
    ordersServiceMock = {
      trackPublicByPatente: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [VehicleTrackerWidgetComponent],
      providers: [
        provideRouter([]),
        { provide: OrdersService, useValue: ordersServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  it('debe consultar trackPublicByPatente al ingresar una patente argentina y mostrar el estado', () => {
    ordersServiceMock.trackPublicByPatente.mockReturnValue(
      of({
        found: true,
        vehiculo: {
          patente: 'AA 123 BB',
          marcaModelo: 'Toyota Hilux',
          anio: 2022,
          tipo: 'CAMIONETA',
        },
        orden: {
          codigoOrden: '#202611270001',
          estado: 'EN_REPARACION',
          pasoActual: 4,
          etiquetaEstado: 'En reparación',
          mensajeCliente: 'Nuestro equipo está trabajando en tu vehículo.',
          fechaIngreso: '2026-11-27T10:00:00Z',
          fechaEstimadaEntrega: '2026-11-28T18:00:00Z',
          fechaEntregaReal: null,
          ultimaActualizacion: '2026-11-27T15:00:00Z',
          requiereAprobacionCliente: false,
        },
      }),
    );

    const fixture = TestBed.createComponent(VehicleTrackerWidgetComponent);
    const comp = fixture.componentInstance;
    comp.query.set('aa123bb');
    comp.buscar();
    fixture.detectChanges();

    expect(ordersServiceMock.trackPublicByPatente).toHaveBeenCalledWith('aa123bb');
    expect(comp.trackResult()?.found).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Toyota Hilux');
    expect(fixture.nativeElement.textContent).toContain('En reparación');
  });

  it('debe navegar directo a /orden/:hashToken si el usuario pega una URL de presupuesto', () => {
    const fixture = TestBed.createComponent(VehicleTrackerWidgetComponent);
    const comp = fixture.componentInstance;
    comp.query.set('https://mecanicagordillo.com/orden/abcdef1234567890abcdef');
    comp.buscar();

    expect(router.navigate).toHaveBeenCalledWith(['/orden', 'abcdef1234567890abcdef']);
    expect(ordersServiceMock.trackPublicByPatente).not.toHaveBeenCalled();
  });

  it('debe mostrar mensaje amigable si ocurre un error de red o 429', () => {
    ordersServiceMock.trackPublicByPatente.mockReturnValue(
      throwError(() => ({ error: { message: 'Demasiadas consultas por patente.' } })),
    );

    const fixture = TestBed.createComponent(VehicleTrackerWidgetComponent);
    const comp = fixture.componentInstance;
    comp.query.set('AA 123 BB');
    comp.buscar();
    fixture.detectChanges();

    expect(comp.errorMsg()).toContain('Demasiadas consultas');
  });
});
