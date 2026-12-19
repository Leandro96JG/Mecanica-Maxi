import { describe, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { AdminTrabajosTabComponent } from './admin-trabajos-tab.component';
import { TrabajosService } from '../../core/services/trabajos.service';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { AdminWorkspaceService } from './admin-workspace.service';
import { TrabajoAdmin } from '../../core/models/trabajo.models';

const sampleTrabajo: TrabajoAdmin = {
  id: 'tr-1',
  titulo: 'Cambio de distribución',
  descripcion: 'Kit completo + bomba de agua',
  vehiculo: 'VW Gol Trend 2018',
  categoria: 'DISTRIBUCION',
  publicado: true,
  destacado: false,
  createdAt: '2026-12-19T12:00:00Z',
  updatedAt: '2026-12-19T12:00:00Z',
  fotos: [
    {
      id: 'f-1',
      url: 'https://res.cloudinary.com/demo/image/upload/v1/foto.webp',
      etiqueta: 'DESPUES',
      esPortada: true,
      ordenVisual: 0,
      createdAt: '2026-12-19T12:00:00Z',
    },
  ],
};

describe('AdminTrabajosTabComponent', () => {
  const setup = async (initialList: TrabajoAdmin[] = [sampleTrabajo]) => {
    const getAdminTrabajosMock = vi.fn().mockReturnValue(of(initialList));
    const updateTrabajoMock = vi.fn((id: string, payload: Partial<TrabajoAdmin>) =>
      of({ ...sampleTrabajo, id, ...payload })
    );

    await TestBed.configureTestingModule({
      imports: [AdminTrabajosTabComponent],
      providers: [
        provideRouter([]),
        {
          provide: TrabajosService,
          useValue: {
            getAdminTrabajos: getAdminTrabajosMock,
            updateTrabajo: updateTrabajoMock,
            deleteTrabajo: vi.fn().mockReturnValue(of({ deleted: true, id: 'tr-1' })),
          },
        },
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => true,
            token: () => 'fake-token',
          },
        },
        {
          provide: OrdersService,
          useValue: {
            getOrdersPaged: vi.fn().mockReturnValue(of({ items: [], total: 0, page: 1, limit: 60, totalPages: 1 })),
            getMonthlyStats: vi.fn().mockReturnValue(of(null)),
            getRecentActivity: vi.fn().mockReturnValue(of([])),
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

    const fixture = TestBed.createComponent(AdminTrabajosTabComponent);
    const ws = TestBed.inject(AdminWorkspaceService);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return { fixture, ws, getAdminTrabajosMock, updateTrabajoMock };
  };

  it('llama a getAdminTrabajos exactamente una vez al montar y recarga una vez al notificar cambios', async () => {
    const { fixture, ws, getAdminTrabajosMock } = await setup();

    expect(getAdminTrabajosMock).toHaveBeenCalledTimes(1);

    ws.notifyTrabajosChanged();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(getAdminTrabajosMock).toHaveBeenCalledTimes(2);
  });

  it('soporta trabajos con fotos vacías o indefinidas sin lanzar errores', async () => {
    const malformed = { ...sampleTrabajo, id: 'tr-2', fotos: undefined as unknown as TrabajoAdmin['fotos'] };
    const { fixture } = await setup([malformed]);

    expect(fixture.componentInstance.coverUrl(malformed)).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Cambio de distribución');
  });

  it('aisla el estado de carga de toggles por tarjeta de forma independiente', async () => {
    const secondTrabajo: TrabajoAdmin = { ...sampleTrabajo, id: 'tr-2', titulo: 'Service completo' };
    const { fixture, updateTrabajoMock } = await setup([sampleTrabajo, secondTrabajo]);
    const comp = fixture.componentInstance;

    const first$ = new Subject<TrabajoAdmin>();
    const second$ = new Subject<TrabajoAdmin>();
    updateTrabajoMock
      .mockReturnValueOnce(first$.asObservable())
      .mockReturnValueOnce(second$.asObservable());

    const p1 = comp.togglePublicado(sampleTrabajo);
    const p2 = comp.toggleDestacado(secondTrabajo);

    expect(comp.isToggling('tr-1')).toBe(true);
    expect(comp.isToggling('tr-2')).toBe(true);

    second$.next({ ...secondTrabajo, destacado: true });
    second$.complete();
    await p2;

    expect(comp.isToggling('tr-1')).toBe(true);
    expect(comp.isToggling('tr-2')).toBe(false);

    first$.next({ ...sampleTrabajo, publicado: false });
    first$.complete();
    await p1;

    expect(comp.isToggling('tr-1')).toBe(false);
  });
});
