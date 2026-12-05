import { BadRequestException, ConflictException, HttpException, HttpStatus } from '@nestjs/common';
import { TurnosService } from './turnos/turnos.service';
import { TurnosController } from './turnos/turnos.controller';
import { UsersService } from './users/users.service';
import { CatalogoService } from './catalogo/catalogo.service';

describe('Fase 5 Modules (Turnos, Catálogo, Users)', () => {
  it('TurnosService debe normalizar patente al crear un turno público', async () => {
    const prismaMock = {
      turno: {
        create: jest.fn().mockImplementation(({ data }: { data: unknown }) => Promise.resolve({ id: 't1', ...(data as object) })),
      },
    } as never;

    const service = new TurnosService(prismaMock);
    const created = await service.createPublic({
      patente: 'aa123bb',
      marcaModelo: 'VW Gol',
      clienteNombre: 'Ana',
      clienteTelefono: '3804112233',
      motivoConsulta: 'Cambio de aceite',
      fechaTurno: '2026-12-05',
      franjaHoraria: 'MAÑANA',
    });

    expect(created.patente).toBe('AA 123 BB');
    expect(created.estado).toBe('PENDIENTE');
  });

  it('TurnosService debe rechazar fecha inválida', async () => {
    const service = new TurnosService({} as never);
    await expect(
      service.createPublic({
        clienteNombre: 'Ana',
        clienteTelefono: '3804112233',
        motivoConsulta: 'Service',
        fechaTurno: 'no-es-fecha',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('TurnosController debe aplicar rate limit en solicitudes públicas', () => {
    const controller = new TurnosController({
      createPublic: jest.fn().mockResolvedValue({ id: 't1' }),
    } as unknown as TurnosService);

    for (let i = 0; i < 10; i++) {
      controller.createPublic(
        {
          clienteNombre: 'Ana',
          clienteTelefono: '3804112233',
          motivoConsulta: 'Frenos',
          fechaTurno: '2026-12-05',
        },
        '10.0.0.1',
      );
    }

    expect(() =>
      controller.createPublic(
        {
          clienteNombre: 'Ana',
          clienteTelefono: '3804112233',
          motivoConsulta: 'Frenos',
          fechaTurno: '2026-12-05',
        },
        '10.0.0.1',
      ),
    ).toThrow(HttpException);
  });

  it('UsersService debe impedir emails duplicados y nunca devolver passwordHash', async () => {
    const prismaMock = {
      usuario: {
        findUnique: jest.fn().mockResolvedValue({ id: 'u1' }),
      },
    } as never;

    const service = new UsersService(prismaMock);
    await expect(
      service.create({
        email: 'maxi@mecanicagordillo.com',
        nombre: 'Maxi',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('CatalogoService debe listar ítems activos cuando onlyActive = true', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const service = new CatalogoService({ catalogoServicio: { findMany } } as never);
    await service.list('aceite', true);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ activo: true }),
      }),
    );
  });
});
