import { describe, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminShellComponent } from './admin-shell.component';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { PwaService } from '../../core/services/pwa.service';
import { AnunciosService } from '../../core/services/anuncios.service';
import { AdminWorkspaceService } from './admin-workspace.service';

describe('AdminShellComponent', () => {
  const setup = async (rol: 'ADMIN' | 'MECANICO') => {
    const getMonthlyStatsMock = vi.fn().mockReturnValue(of(null));

    await TestBed.configureTestingModule({
      imports: [AdminShellComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => rol === 'ADMIN',
            currentUser: () => ({ id: 'u1', nombre: 'Usuario', rol }),
            logout: vi.fn(),
          },
        },
        {
          provide: OrdersService,
          useValue: {
            getOrdersPaged: vi.fn().mockReturnValue(of({ items: [], total: 0, page: 1, limit: 60, totalPages: 1 })),
            getMonthlyStats: getMonthlyStatsMock,
            getRecentActivity: vi.fn().mockReturnValue(of([])),
          },
        },
        {
          provide: WorkshopService,
          useValue: {
            listMechanics: vi.fn().mockReturnValue(of([])),
          },
        },
        {
          provide: PwaService,
          useValue: {
            canInstall: () => false,
            isInstalled: () => false,
            updateAvailable: () => false,
            promptInstall: vi.fn(),
            applyUpdate: vi.fn(),
          },
        },
        {
          provide: AnunciosService,
          useValue: {
            getAdminAnuncios: vi.fn().mockReturnValue(of({ items: [], pendingDraftsCount: 2 })),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminShellComponent);
    fixture.detectChanges();
    return { fixture, getMonthlyStatsMock };
  };

  it('muestra Números y Equipo solo para ADMIN y renderiza toast accesible', async () => {
    const { fixture, getMonthlyStatsMock } = await setup('ADMIN');
    const ws = TestBed.inject(AdminWorkspaceService);
    const el = fixture.nativeElement as HTMLElement;

    expect(getMonthlyStatsMock).toHaveBeenCalledTimes(1);
    expect(el.querySelector('a[href="/admin/anuncios"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/metricas"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/equipo"]')).toBeTruthy();

    ws.showToast('Orden guardada');
    fixture.detectChanges();

    const toast = el.querySelector('[role="status"][aria-live="polite"]');
    expect(toast?.textContent).toContain('Orden guardada');
  });

  it('oculta Números/Equipo pero mantiene Anuncios visible para MECANICO', async () => {
    const { fixture, getMonthlyStatsMock } = await setup('MECANICO');
    const el = fixture.nativeElement as HTMLElement;

    expect(getMonthlyStatsMock).not.toHaveBeenCalled();
    expect(el.querySelector('a[href="/admin/anuncios"]')).toBeTruthy();
    expect(el.querySelector('a[href="/admin/metricas"]')).toBeNull();
    expect(el.querySelector('a[href="/admin/equipo"]')).toBeNull();
  });
});
