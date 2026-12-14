import { Test, TestingModule } from '@nestjs/testing';
import { FicheroService } from './fichero.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';

describe('FicheroService - CRUD clientes y vehículos', () => {
  let service: FicheroService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      cliente: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      vehiculo: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FicheroService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<FicheroService>(FicheroService);
  });

  it('debe actualizar nombre y WhatsApp de un cliente existente', async () => {
    prisma.cliente.findUnique.mockResolvedValue({ id: 'cli-1', nombre: 'Juan', telefono: '3804000000' });
    prisma.cliente.update.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'cli-1', ...data }),
    );

    const updated = await service.updateClient('cli-1', {
      nombre: 'Juan Pérez',
      telefono: '3804111222',
    });

    expect(updated.nombre).toBe('Juan Pérez');
    expect(updated.telefono).toBe('3804111222');
  });

  it('debe rechazar teléfono inválido o cliente inexistente', async () => {
    prisma.cliente.findUnique.mockResolvedValueOnce(null);
    await expect(service.updateClient('no-existe', { telefono: '3804111222' })).rejects.toThrow(NotFoundException);

    prisma.cliente.findUnique.mockResolvedValueOnce({ id: 'cli-1' });
    await expect(service.updateClient('cli-1', { telefono: '123' })).rejects.toThrow(BadRequestException);
  });

  it('debe lanzar ConflictException si la nueva patente ya pertenece a otro vehículo', async () => {
    prisma.vehiculo.findUnique.mockResolvedValue({
      id: 'veh-1',
      patente: 'AA 123 BB',
      sinPatenteEnTramite: false,
    });
    prisma.vehiculo.findFirst.mockResolvedValue({ id: 'veh-2', patente: 'AE 987 ZT' });

    await expect(
      service.updateVehicle('veh-1', { patente: 'AE987ZT' }),
    ).rejects.toThrow(ConflictException);
  });

  it('debe formatear y guardar la patente actualizada cuando no hay colisión', async () => {
    prisma.vehiculo.findUnique.mockResolvedValue({
      id: 'veh-1',
      patente: 'SIN-PAT-ABC',
      sinPatenteEnTramite: true,
    });
    prisma.vehiculo.findFirst.mockResolvedValue(null);
    prisma.vehiculo.update.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'veh-1', ...data }),
    );

    const updated = await service.updateVehicle('veh-1', {
      patente: 'AF999ZZ',
      sinPatenteEnTramite: false,
      marca: 'Renault',
    });

    expect(updated.patente).toBe('AF 999 ZZ');
    expect(updated.sinPatenteEnTramite).toBe(false);
    expect(updated.marca).toBe('Renault');
  });

  it('debe devolver vehículos y clientes recientes cuando buscar() recibe término vacío', async () => {
    prisma.vehiculo.findMany.mockResolvedValue([
      {
        id: 'veh-1',
        patente: 'AA 123 BB',
        marca: 'Toyota',
        modelo: 'Corolla',
        anio: 2021,
        tipo: 'AUTO',
        kilometrajeActual: 45000,
        titulares: [{ cliente: { id: 'cli-1', nombre: 'Roberto', telefono: '3804111222' } }],
        _count: { ordenes: 2 },
      },
    ]);
    prisma.cliente.findMany.mockResolvedValue([
      {
        id: 'cli-1',
        nombre: 'Roberto',
        telefono: '3804111222',
        email: null,
        localidad: 'La Rioja',
        vehiculosHistoricos: [{ vehiculo: { patente: 'AA 123 BB' } }],
      },
    ]);

    const res = await service.buscar('');
    expect(res.vehiculos).toHaveLength(1);
    expect(res.vehiculos[0].patente).toBe('AA 123 BB');
    expect(res.clientes).toHaveLength(1);
    expect(res.clientes[0].vehiculosActivos).toEqual(['AA 123 BB']);
  });

  describe('deleteVehicle', () => {
    it('debe eliminar un vehículo sin órdenes asociadas', async () => {
      prisma.vehiculo.findUnique.mockResolvedValue({
        id: 'veh-1',
        patente: '123 AAA',
        _count: { ordenes: 0 },
      });
      prisma.vehiculo.delete.mockResolvedValue({ id: 'veh-1' });

      const result = await service.deleteVehicle('veh-1');

      expect(result).toEqual({ deleted: true, id: 'veh-1' });
      expect(prisma.vehiculo.delete).toHaveBeenCalledWith({ where: { id: 'veh-1' } });
    });

    it('debe lanzar NotFoundException si el vehículo no existe', async () => {
      prisma.vehiculo.findUnique.mockResolvedValue(null);

      await expect(service.deleteVehicle('no-existe')).rejects.toThrow(NotFoundException);
      expect(prisma.vehiculo.delete).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si el vehículo tiene órdenes asociadas', async () => {
      prisma.vehiculo.findUnique.mockResolvedValue({
        id: 'veh-1',
        patente: 'AA 123 BB',
        _count: { ordenes: 2 },
      });

      await expect(service.deleteVehicle('veh-1')).rejects.toThrow(ConflictException);
      expect(prisma.vehiculo.delete).not.toHaveBeenCalled();
    });
  });

  describe('deleteClient', () => {
    it('debe eliminar un cliente sin órdenes asociadas', async () => {
      prisma.cliente.findUnique.mockResolvedValue({
        id: 'cli-1',
        nombre: 'Roberto',
        _count: { ordenes: 0 },
      });
      prisma.cliente.delete.mockResolvedValue({ id: 'cli-1' });

      const result = await service.deleteClient('cli-1');

      expect(result).toEqual({ deleted: true, id: 'cli-1' });
      expect(prisma.cliente.delete).toHaveBeenCalledWith({ where: { id: 'cli-1' } });
    });

    it('debe lanzar NotFoundException si el cliente no existe', async () => {
      prisma.cliente.findUnique.mockResolvedValue(null);

      await expect(service.deleteClient('no-existe')).rejects.toThrow(NotFoundException);
      expect(prisma.cliente.delete).not.toHaveBeenCalled();
    });

    it('debe lanzar ConflictException si el cliente tiene órdenes asociadas', async () => {
      prisma.cliente.findUnique.mockResolvedValue({
        id: 'cli-1',
        nombre: 'Roberto',
        _count: { ordenes: 1 },
      });

      await expect(service.deleteClient('cli-1')).rejects.toThrow(ConflictException);
      expect(prisma.cliente.delete).not.toHaveBeenCalled();
    });
  });
});
