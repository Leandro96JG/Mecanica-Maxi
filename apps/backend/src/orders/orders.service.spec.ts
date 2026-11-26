import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { ClientDecisionEnum } from './dto/confirm-quote.dto';
import { EstadoOrden, EstadoMotivo } from '@prisma/client';

describe('OrdersService - confirmPublicOrder', () => {
  let service: OrdersService;
  let prisma: any;
  let mediaService: any;

  beforeEach(async () => {
    prisma = {
      vehiculo: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      cliente: {
        findUnique: jest.fn(),
      },
      secuenciaDiariaOrden: {
        upsert: jest.fn(),
      },
      ordenServicio: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      motivoIngreso: {
        update: jest.fn(),
        deleteMany: jest.fn(),
      },
      firmaCliente: {
        create: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    };

    mediaService = {
      uploadSignatureImage: jest.fn().mockResolvedValue('https://res.cloudinary.com/demo/firmas/sig123.png'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: prisma },
        { provide: MediaService, useValue: mediaService },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('debe lanzar NotFoundException si la orden con hashToken no existe', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue(null);

    await expect(
      service.confirmPublicOrder('token-inexistente', {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: ['m1'],
        firmaBase64: 'data:image/png;base64,mock',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe lanzar ConflictException si la orden ya está aprobada o ya tiene firma', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      estado: EstadoOrden.APROBADO,
      firma: { id: 'firma-1' },
      motivos: [],
    });

    await expect(
      service.confirmPublicOrder('token-aprobado', {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: ['m1'],
        firmaBase64: 'data:image/png;base64,mock',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('debe lanzar BadRequestException si el cliente desmarca todos los motivos y envía decisión SI', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      estado: EstadoOrden.COTIZADO,
      firma: null,
      motivos: [{ id: 'm1', titulo: 'Frenos', items: [] }],
    });

    await expect(
      service.confirmPublicOrder('token-valido', {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: [],
        firmaBase64: 'data:image/png;base64,mock',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe registrar aprobación parcial si el cliente aprueba 1 de 2 motivos', async () => {
    const mockOrder = {
      id: 'ord-1',
      codigoOrden: '#202611110001',
      estado: EstadoOrden.COTIZADO,
      firma: null,
      motivos: [
        {
          id: 'm1',
          titulo: 'Service Aceite',
          items: [{ subtotal: 50000 }],
        },
        {
          id: 'm2',
          titulo: 'Pastillas de Freno',
          items: [{ subtotal: 30000 }],
        },
      ],
    };

    prisma.ordenServicio.findUnique.mockResolvedValue(mockOrder);
    prisma.firmaCliente.create.mockResolvedValue({
      id: 'firma-1',
      fechaHora: new Date('2026-11-11T12:00:00Z'),
    });

    const result = await service.confirmPublicOrder('token-valido', {
      decision: ClientDecisionEnum.SI,
      motivosAprobadosIds: ['m1'], // Solo aprueba m1
      firmaBase64: 'data:image/png;base64,mock',
    });

    expect(result.success).toBe(true);
    expect(result.estado).toBe(EstadoOrden.APROBADO);
    expect(result.totalAprobado).toBe(50000);
    expect(result.totalCotizado).toBe(80000);
    expect(result.esAprobacionTotal).toBe(false);
    expect(result.motivosAprobadosCount).toBe(1);
    expect(result.motivosTotalCount).toBe(2);
    expect(mediaService.uploadSignatureImage).toHaveBeenCalledWith('#202611110001', 'data:image/png;base64,mock');
  });

  it('debe registrar aprobación total si el cliente aprueba todos los motivos', async () => {
    const mockOrder = {
      id: 'ord-1',
      codigoOrden: '#202611110001',
      estado: EstadoOrden.COTIZADO,
      firma: null,
      motivos: [
        {
          id: 'm1',
          titulo: 'Service Aceite',
          items: [{ subtotal: 50000 }],
        },
        {
          id: 'm2',
          titulo: 'Pastillas de Freno',
          items: [{ subtotal: 30000 }],
        },
      ],
    };

    prisma.ordenServicio.findUnique.mockResolvedValue(mockOrder);
    prisma.firmaCliente.create.mockResolvedValue({
      id: 'firma-1',
      fechaHora: new Date('2026-11-11T12:00:00Z'),
    });

    const result = await service.confirmPublicOrder('token-valido', {
      decision: ClientDecisionEnum.SI,
      motivosAprobadosIds: ['m1', 'm2'], // Aprueba ambos
      firmaBase64: 'data:image/png;base64,mock',
    });

    expect(result.success).toBe(true);
    expect(result.estado).toBe(EstadoOrden.APROBADO);
    expect(result.totalAprobado).toBe(80000);
    expect(result.totalCotizado).toBe(80000);
    expect(result.esAprobacionTotal).toBe(true);
    expect(result.motivosAprobadosCount).toBe(2);
    expect(result.motivosTotalCount).toBe(2);
  });

  it('debe crear la orden en estado EN_TALLER cuando ingresa sin presupuesto (0 motivos)', async () => {
    prisma.vehiculo.findUnique.mockResolvedValue({ id: 'veh-1', kilometrajeActual: 10000 });
    prisma.cliente.findUnique.mockResolvedValue({ id: 'cli-1' });
    prisma.secuenciaDiariaOrden.upsert.mockResolvedValue({ ultimoNumero: 3 });
    prisma.ordenServicio.create.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'ord-new', ...data }),
    );

    const created = await service.createOrder({
      vehiculoId: 'veh-1',
      clienteId: 'cli-1',
      kilometrajeIngreso: 12000,
      motivos: [],
    });

    expect(created.estado).toBe(EstadoOrden.EN_TALLER);
    expect(created.totalCotizado).toBe(0);
    expect(prisma.vehiculo.update).toHaveBeenCalledWith({
      where: { id: 'veh-1' },
      data: { kilometrajeActual: 12000 },
    });
  });

  it('debe crear la orden en estado COTIZADO cuando incluye motivos con ítems', async () => {
    prisma.vehiculo.findUnique.mockResolvedValue({ id: 'veh-1', kilometrajeActual: 10000 });
    prisma.cliente.findUnique.mockResolvedValue({ id: 'cli-1' });
    prisma.secuenciaDiariaOrden.upsert.mockResolvedValue({ ultimoNumero: 4 });
    prisma.ordenServicio.create.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'ord-cot', ...data }),
    );

    const created = await service.createOrder({
      vehiculoId: 'veh-1',
      clienteId: 'cli-1',
      kilometrajeIngreso: 9000,
      motivos: [
        {
          titulo: 'Frenos',
          items: [
            { tipo: 'REPUESTO', descripcion: 'Pastillas', precioUnitario: 40000, cantidad: 1 },
          ],
        },
      ],
    });

    expect(created.estado).toBe(EstadoOrden.COTIZADO);
    expect(created.totalCotizado).toBe(40000);
  });

  it('debe rechazar updateOrderBudget con ConflictException si la orden ya fue firmada o aprobada', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      estado: EstadoOrden.APROBADO,
      firma: { id: 'f-1' },
    });

    await expect(
      service.updateOrderBudget('ord-1', { motivos: [] }),
    ).rejects.toThrow(ConflictException);
  });

  it('debe actualizar presupuesto y pasar orden EN_TALLER a COTIZADO con totales recalculados', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      estado: EstadoOrden.EN_TALLER,
      firma: null,
    });
    prisma.motivoIngreso.deleteMany.mockResolvedValue({ count: 0 });
    prisma.ordenServicio.update.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'ord-1', ...data }),
    );

    const updated = await service.updateOrderBudget('ord-1', {
      motivos: [
        {
          titulo: 'Embrague',
          items: [
            { tipo: 'REPUESTO', descripcion: 'Kit embrague', precioUnitario: 120000, cantidad: 1 },
            { tipo: 'MANO_DE_OBRA', descripcion: 'Colocación', precioUnitario: 60000, cantidad: 1 },
          ],
        },
      ],
    });

    expect(prisma.motivoIngreso.deleteMany).toHaveBeenCalledWith({ where: { ordenId: 'ord-1' } });
    expect(updated.estado).toBe(EstadoOrden.COTIZADO);
    expect(updated.totalCotizado).toBe(180000);
    expect(updated.totalAprobado).toBe(0);
  });

  it('debe actualizar el estado de la orden y guardar fechaEntregaReal al pasar a ENTREGADO', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      estado: EstadoOrden.LISTO,
      fechaEntregaReal: null,
    });
    prisma.ordenServicio.update.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'ord-1', ...data }),
    );

    const delivered = await service.updateOrderStatus('ord-1', { estado: EstadoOrden.ENTREGADO });

    expect(delivered.estado).toBe(EstadoOrden.ENTREGADO);
    expect(delivered.fechaEntregaReal).toBeInstanceOf(Date);
  });

  it('debe limpiar fechaEntregaReal al reabrir una orden ENTREGADO hacia LISTO', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      estado: EstadoOrden.ENTREGADO,
      fechaEntregaReal: new Date('2026-11-26T10:00:00Z'),
    });
    prisma.ordenServicio.update.mockImplementation(({ data }: { data: any }) =>
      Promise.resolve({ id: 'ord-1', ...data }),
    );

    const reopened = await service.updateOrderStatus('ord-1', { estado: EstadoOrden.LISTO });
    expect(reopened.estado).toBe(EstadoOrden.LISTO);
    expect(reopened.fechaEntregaReal).toBeNull();
  });

  it('debe eliminar una orden COTIZADO sin firma y rechazar con ConflictException si tiene firma', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValueOnce({
      id: 'ord-draft',
      estado: EstadoOrden.COTIZADO,
      firma: null,
    });
    prisma.ordenServicio.delete.mockResolvedValue({ id: 'ord-draft' });

    const res = await service.deleteOrder('ord-draft');
    expect(res).toEqual({ deleted: true, id: 'ord-draft' });

    prisma.ordenServicio.findUnique.mockResolvedValueOnce({
      id: 'ord-signed',
      estado: EstadoOrden.APROBADO,
      firma: { id: 'f-1' },
    });

    await expect(service.deleteOrder('ord-signed')).rejects.toThrow(ConflictException);
  });

  it('debe excluir órdenes CANCELADO de los totales e ingresados de getMonthlyStats', async () => {
    prisma.ordenServicio.findMany.mockResolvedValue([
      {
        estado: EstadoOrden.COTIZADO,
        totalCotizado: 50000,
        totalAprobado: 0,
        vehiculo: { tipo: 'AUTO' },
      },
      {
        estado: EstadoOrden.CANCELADO,
        totalCotizado: 99999,
        totalAprobado: 99999,
        vehiculo: { tipo: 'AUTO' },
      },
    ]);

    const stats = await service.getMonthlyStats(2026, 11);
    expect(stats.resumen.totalIngresados).toBe(1);
    expect(stats.resumen.montoCotizadoTotal).toBe(50000);
    expect(stats.resumen.montoAprobadoTotal).toBe(0);
    expect(stats.desglosePorEstado.CANCELADO).toBe(1);
  });
});
