import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CtaAnuncio, EstadoAnuncio, RolUsuario, TipoAnuncio } from '@prisma/client';
import { AnunciosService } from './anuncios.service';
import { PushService } from '../push/push.service';

describe('AnunciosService (RBAC Mixto, Vigencia, Banner Único & Push Lock)', () => {
  function buildPrismaMock() {
    const prisma = {
      anuncio: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        delete: jest.fn().mockResolvedValue({ id: 'a1' }),
      },
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(prisma)),
    };
    return prisma;
  }

  function buildPushMock(configured = true) {
    return {
      isConfigured: jest.fn().mockReturnValue(configured),
      broadcastAnuncio: jest.fn().mockResolvedValue({
        enviados: 4,
        fallidos: 1,
        desactivados: 1,
        totalDestinatarios: 5,
      }),
    } as unknown as jest.Mocked<PushService>;
  }

  it('findPublicActive filtra exclusivamente PUBLICADO y vigentes (vigenteHasta null o > now)', async () => {
    const prisma = buildPrismaMock();
    const service = new AnunciosService(prisma as never, buildPushMock());

    await service.findPublicActive();

    const callArg = prisma.anuncio.findMany.mock.calls[0][0];
    expect(callArg.where.estado).toBe(EstadoAnuncio.PUBLICADO);
    expect(callArg.where.OR).toEqual([
      { vigenteHasta: null },
      { vigenteHasta: { gt: expect.any(Date) } },
    ]);
    expect(callArg.select.creadoPorId).toBeUndefined();
    expect(callArg.select.pushFallidos).toBeUndefined();
  });

  it('create siempre fuerza estado BORRADOR independientemente del rol', async () => {
    const prisma = buildPrismaMock();
    prisma.anuncio.create.mockResolvedValue({ id: 'a1', estado: EstadoAnuncio.BORRADOR });
    const service = new AnunciosService(prisma as never, buildPushMock());

    await service.create(
      {
        titulo: ' Promo Service ',
        mensaje: ' 20% OFF en mano de obra ',
        tipo: TipoAnuncio.PROMO,
        destacadoBanner: true,
        ctaTipo: CtaAnuncio.PEDIR_TURNO,
      },
      { id: 'mec-1', rol: RolUsuario.MECANICO },
    );

    expect(prisma.anuncio.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          titulo: 'Promo Service',
          mensaje: '20% OFF en mano de obra',
          estado: EstadoAnuncio.BORRADOR,
          creadoPorId: 'mec-1',
        }),
      }),
    );
  });

  it('bloquea con 403 Forbidden cuando MECANICO intenta editar un anuncio PUBLICADO o ARCHIVADO', async () => {
    const prisma = buildPrismaMock();
    prisma.anuncio.findUnique.mockResolvedValue({
      id: 'a1',
      estado: EstadoAnuncio.PUBLICADO,
    });
    const service = new AnunciosService(prisma as never, buildPushMock());

    await expect(
      service.update(
        'a1',
        { titulo: 'Cambio no autorizado' },
        { id: 'mec-1', rol: RolUsuario.MECANICO },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('permite a MECANICO editar un anuncio en estado BORRADOR', async () => {
    const prisma = buildPrismaMock();
    prisma.anuncio.findUnique.mockResolvedValue({
      id: 'a1',
      estado: EstadoAnuncio.BORRADOR,
    });
    prisma.anuncio.update.mockResolvedValue({ id: 'a1', titulo: 'Actualizado' });
    const service = new AnunciosService(prisma as never, buildPushMock());

    await service.update(
      'a1',
      { titulo: ' Actualizado ' },
      { id: 'mec-1', rol: RolUsuario.MECANICO },
    );

    expect(prisma.anuncio.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'a1' },
        data: expect.objectContaining({ titulo: 'Actualizado' }),
      }),
    );
  });

  it('publish desmarca otros banners destacados publicados y rechaza anuncios ya vencidos', async () => {
    const prisma = buildPrismaMock();
    const service = new AnunciosService(prisma as never, buildPushMock());

    prisma.anuncio.findUnique.mockResolvedValueOnce({
      id: 'a-vencido',
      vigenteHasta: new Date(Date.now() - 60_000),
      destacadoBanner: false,
    });
    await expect(service.publish('a-vencido', 'admin-1')).rejects.toThrow(
      BadRequestException,
    );

    prisma.anuncio.findUnique.mockResolvedValueOnce({
      id: 'a-ok',
      vigenteHasta: null,
      destacadoBanner: true,
    });
    prisma.anuncio.update.mockResolvedValueOnce({
      id: 'a-ok',
      estado: EstadoAnuncio.PUBLICADO,
    });

    await service.publish('a-ok', 'admin-1');

    expect(prisma.anuncio.updateMany).toHaveBeenCalledWith({
      where: {
        estado: EstadoAnuncio.PUBLICADO,
        destacadoBanner: true,
        id: { not: 'a-ok' },
      },
      data: { destacadoBanner: false },
    });
    expect(prisma.anuncio.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'a-ok' },
        data: expect.objectContaining({
          estado: EstadoAnuncio.PUBLICADO,
          publicadoPorId: 'admin-1',
        }),
      }),
    );
  });

  it('sendPush verifica VAPID, bloquea reenvíos accidentales/cooldown y libera el lock atómico', async () => {
    const prisma = buildPrismaMock();
    const pushDisabled = buildPushMock(false);
    const serviceDisabled = new AnunciosService(prisma as never, pushDisabled);

    await expect(serviceDisabled.sendPush('a1', {})).rejects.toThrow(
      ServiceUnavailableException,
    );

    const pushOk = buildPushMock(true);
    const service = new AnunciosService(prisma as never, pushOk);

    // Ya enviado hace 2 min: sin forceResend -> Conflict
    prisma.anuncio.findUnique.mockResolvedValueOnce({
      id: 'a1',
      titulo: 'Feriado',
      mensaje: 'Cerrado el lunes',
      estado: EstadoAnuncio.PUBLICADO,
      vigenteHasta: null,
      pushEnviadoAt: new Date(Date.now() - 2 * 60_000),
    });
    await expect(service.sendPush('a1', { forceResend: false })).rejects.toThrow(
      ConflictException,
    );

    // Ya enviado hace 2 min: con forceResend dentro de cooldown de 5 min -> Conflict
    prisma.anuncio.findUnique.mockResolvedValueOnce({
      id: 'a1',
      titulo: 'Feriado',
      mensaje: 'Cerrado el lunes',
      estado: EstadoAnuncio.PUBLICADO,
      vigenteHasta: null,
      pushEnviadoAt: new Date(Date.now() - 2 * 60_000),
    });
    await expect(service.sendPush('a1', { forceResend: true })).rejects.toThrow(
      ConflictException,
    );

    // Primer envío exitoso: adquiere lock, envía, guarda métricas y libera lock en finally
    prisma.anuncio.findUnique.mockResolvedValueOnce({
      id: 'a1',
      titulo: 'Feriado',
      mensaje: 'Cerrado el lunes',
      estado: EstadoAnuncio.PUBLICADO,
      vigenteHasta: null,
      pushEnviadoAt: null,
    });
    prisma.anuncio.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 1 });
    prisma.anuncio.update.mockResolvedValueOnce({ id: 'a1' });

    const res = await service.sendPush('a1', {});

    expect(res.enviados).toBe(4);
    expect(res.fallidos).toBe(1);
    expect(prisma.anuncio.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: 'a1', estado: EstadoAnuncio.PUBLICADO, pushEnProgreso: false },
      data: { pushEnProgreso: true },
    });
    expect(prisma.anuncio.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: 'a1' },
      data: { pushEnProgreso: false },
    });
  });

  it('sendPush falla con 409 Conflict si otro envío simultáneo ya tomó el lock', async () => {
    const prisma = buildPrismaMock();
    prisma.anuncio.findUnique.mockResolvedValue({
      id: 'a1',
      titulo: 'Promo',
      mensaje: 'Detalle',
      estado: EstadoAnuncio.PUBLICADO,
      vigenteHasta: null,
      pushEnviadoAt: null,
    });
    prisma.anuncio.updateMany.mockResolvedValueOnce({ count: 0 });

    const service = new AnunciosService(prisma as never, buildPushMock(true));

    await expect(service.sendPush('a1', {})).rejects.toThrow(ConflictException);
  });
});
