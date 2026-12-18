import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminAnuncio } from '../../core/models/anuncio.models';
import { AnunciosService } from '../../core/services/anuncios.service';
import { AuthService } from '../../core/services/auth.service';
import { PushNotificationService } from '../../core/services/push-notification.service';
import { AdminAnunciosTabComponent } from './admin-anuncios-tab.component';
import { AdminWorkspaceService } from './admin-workspace.service';

describe('AdminAnunciosTabComponent', () => {
  const sampleItems: AdminAnuncio[] = [
    {
      id: 'draft-1',
      titulo: 'Borrador Frenos',
      mensaje: 'Revisión gratis',
      tipo: 'PROMO',
      estado: 'BORRADOR',
      destacadoBanner: false,
      ctaTipo: 'NINGUNO',
      ctaTexto: null,
      vigenteHasta: null,
      publicadoAt: null,
      pushEnProgreso: false,
      pushEnviadoAt: null,
      pushEnviados: 0,
      pushFallidos: 0,
      createdAt: '2026-12-18T10:00:00.000Z',
      updatedAt: '2026-12-18T10:00:00.000Z',
      creadoPor: { id: 'm1', nombre: 'Carlos Mec', rol: 'MECANICO' },
      publicadoPor: null,
    },
    {
      id: 'pub-1',
      titulo: 'Horario Feriado',
      mensaje: 'Cerrado el lunes',
      tipo: 'HORARIO',
      estado: 'PUBLICADO',
      destacadoBanner: true,
      ctaTipo: 'WHATSAPP',
      ctaTexto: null,
      vigenteHasta: null,
      publicadoAt: '2026-12-18T11:00:00.000Z',
      pushEnProgreso: false,
      pushEnviadoAt: null,
      pushEnviados: 0,
      pushFallidos: 0,
      createdAt: '2026-12-18T09:00:00.000Z',
      updatedAt: '2026-12-18T11:00:00.000Z',
      creadoPor: { id: 'a1', nombre: 'Maxi', rol: 'ADMIN' },
      publicadoPor: { id: 'a1', nombre: 'Maxi', rol: 'ADMIN' },
    },
  ];

  async function setup(rol: 'ADMIN' | 'MECANICO') {
    const sendPushMock = vi.fn().mockReturnValue(
      of({
        anuncioId: 'pub-1',
        enviados: 7,
        fallidos: 0,
        desactivados: 0,
        totalDestinatarios: 7,
        pushEnviadoAt: '2026-12-18T12:00:00.000Z',
      }),
    );

    const anunciosMock = {
      getAdminAnuncios: vi.fn().mockReturnValue(
        of({ items: sampleItems, pendingDraftsCount: 1 }),
      ),
      sendPush: sendPushMock,
      publishAnuncio: vi.fn().mockReturnValue(of(sampleItems[0])),
      archiveAnuncio: vi.fn().mockReturnValue(of(sampleItems[1])),
      deleteAnuncio: vi.fn().mockReturnValue(of({ deleted: true, id: 'pub-1' })),
    };

    const pushMock = {
      getAdminStats: vi.fn().mockReturnValue(
        of({ configured: true, activeSubscribers: 7, totalSubscribers: 8 }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [AdminAnunciosTabComponent],
      providers: [
        { provide: AnunciosService, useValue: anunciosMock },
        { provide: PushNotificationService, useValue: pushMock },
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => rol === 'ADMIN',
            currentUser: () => ({ id: 'u1', nombre: 'Usuario', rol }),
          },
        },
        {
          provide: AdminWorkspaceService,
          useValue: {
            pendingAnuncioDraftsCount: { set: vi.fn() },
            showToast: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminAnunciosTabComponent);
    fixture.detectChanges();
    await fixture.componentInstance.loadAll();
    fixture.detectChanges();

    return { fixture, sendPushMock };
  }

  it('MECANICO solo puede editar BORRADOR y no ve botones Publicar, Enviar Push ni Eliminar', async () => {
    const { fixture } = await setup('MECANICO');
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent || '';

    expect(text).toContain('Nuevo Borrador');
    expect(text).not.toContain('Publicar');
    expect(text).not.toContain('Enviar Push');
    expect(el.querySelectorAll('button[aria-label="Eliminar anuncio"]').length).toBe(0);

    // Solo el borrador tiene botón Editar (1 en vez de 2)
    const editButtons = Array.from(el.querySelectorAll('button')).filter((b) =>
      b.textContent?.includes('Editar'),
    );
    expect(editButtons.length).toBe(1);
  });

  it('ADMIN ve conteo de suscriptores y confirma envío Push con el conteo real', async () => {
    const { fixture, sendPushMock } = await setup('ADMIN');
    const comp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Suscriptores Push');
    expect(el.textContent).toContain('7');

    const pushBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Enviar Push'),
    );
    expect(pushBtn).toBeTruthy();

    await comp.confirmSendPush(sampleItems[1]);
    fixture.detectChanges();

    const dialogText = el.textContent || '';
    expect(dialogText).toContain('7 dispositivo(s) suscriptos');

    await comp.executeSendPush(sampleItems[1]);
    expect(sendPushMock).toHaveBeenCalledWith('pub-1', false);
  });
});
