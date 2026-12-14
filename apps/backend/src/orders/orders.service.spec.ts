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
        findFirst: jest.fn(),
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
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      pagoOrden: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        findFirst: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(prisma)),
    };

    mediaService = {
      uploadSignatureImage: jest.fn().mockResolvedValue('https://res.cloudinary.com/demo/firmas/sig123.png'),
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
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

  it('debe rechazar con BadRequestException si la orden está EN_TALLER sin presupuesto cargado', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-en-taller',
      estado: EstadoOrden.EN_TALLER,
      firma: null,
      motivos: [],
    });

    await expect(
      service.confirmPublicOrder('token-sin-presupuesto', {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: ['m1'],
        firmaBase64: 'data:image/png;base64,mock',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe lanzar ConflictException si motivosAprobadosIds contiene IDs desactualizados/ajenos al presupuesto', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      codigoOrden: '#202612130001',
      estado: EstadoOrden.COTIZADO,
      firma: null,
      motivos: [{ id: 'm-nuevo', titulo: 'Frenos', items: [{ subtotal: 30000 }] }],
    });

    await expect(
      service.confirmPublicOrder('token-valido', {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: ['m-viejo-borrado'],
        firmaBase64: 'data:image/png;base64,mock',
      }),
    ).rejects.toThrow(ConflictException);
    expect(mediaService.uploadSignatureImage).not.toHaveBeenCalled();
  });

  it('debe convertir colisión concurrente P2002 en ConflictException y limpiar firma huérfana', async () => {
    const { Prisma } = require('@prisma/client');
    prisma.ordenServicio.findUnique.mockResolvedValue({
      id: 'ord-1',
      codigoOrden: '#202612130001',
      estado: EstadoOrden.COTIZADO,
      firma: null,
      motivos: [{ id: 'm1', titulo: 'Frenos', items: [{ subtotal: 30000 }] }],
    });
    const p2002 = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '5.22.0',
    });
    prisma.firmaCliente.create.mockRejectedValue(p2002);

    await expect(
      service.confirmPublicOrder('token-valido', {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: ['m1'],
        firmaBase64: 'data:image/png;base64,mock',
      }),
    ).rejects.toThrow(ConflictException);
    expect(mediaService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://res.cloudinary.com/demo/firmas/sig123.png',
    );
  });

  it('debe registrar IP y User-Agent exclusivamente desde el servidor y no bloquear la orden si decision es NO', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValueOnce({
      id: 'ord-no',
      codigoOrden: '#202612130002',
      estado: EstadoOrden.COTIZADO,
      totalCotizado: 50000,
      firma: null,
      motivos: [{ id: 'm1', titulo: 'Service', items: [{ subtotal: 50000 }] }],
    });

    const noRes = await service.confirmPublicOrder(
      'token-no',
      {
        decision: ClientDecisionEnum.NO,
        motivosAprobadosIds: [],
        firmaBase64: 'data:image/png;base64,mock',
      },
      '181.44.20.10',
      'MobileBrowser/1.0',
    );
    expect(noRes.estado).toBe(EstadoOrden.COTIZADO);
    expect(prisma.firmaCliente.create).not.toHaveBeenCalled();

    prisma.ordenServicio.findUnique.mockResolvedValueOnce({
      id: 'ord-si',
      codigoOrden: '#202612130003',
      estado: EstadoOrden.COTIZADO,
      firma: null,
      motivos: [{ id: 'm1', titulo: 'Service', items: [{ subtotal: 50000 }] }],
    });
    prisma.firmaCliente.create.mockResolvedValue({
      id: 'f-1',
      fechaHora: new Date('2026-12-13T12:00:00Z'),
    });

    await service.confirmPublicOrder(
      'token-si',
      {
        decision: ClientDecisionEnum.SI,
        motivosAprobadosIds: ['m1'],
        firmaBase64: 'data:image/png;base64,mock',
      },
      '181.44.20.10',
      'MobileBrowser/1.0',
    );
    expect(prisma.firmaCliente.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ipOrigen: '181.44.20.10',
          userAgent: 'MobileBrowser/1.0',
        }),
      }),
    );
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

  it('debe rechazar transiciones inválidas de estado en updateOrderStatus (CANCELADO o sin aprobar)', async () => {
    prisma.ordenServicio.findUnique.mockResolvedValueOnce({
      id: 'ord-cancel',
      estado: EstadoOrden.CANCELADO,
      fechaEntregaReal: null,
    });
    await expect(
      service.updateOrderStatus('ord-cancel', { estado: EstadoOrden.APROBADO }),
    ).rejects.toThrow(BadRequestException);

    prisma.ordenServicio.findUnique.mockResolvedValueOnce({
      id: 'ord-taller',
      estado: EstadoOrden.EN_TALLER,
      fechaEntregaReal: null,
    });
    await expect(
      service.updateOrderStatus('ord-taller', { estado: EstadoOrden.ENTREGADO }),
    ).rejects.toThrow(BadRequestException);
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

  describe('trackPublicByPatente (Zero-Trust)', () => {
    it('debe rechazar patentes inválidas o demasiado cortas con BadRequestException', async () => {
      await expect(service.trackPublicByPatente('AB')).rejects.toThrow(BadRequestException);
    });

    it('debe devolver { found: false } si la patente no existe o no tiene órdenes', async () => {
      prisma.vehiculo.findFirst.mockResolvedValue(null);
      const res = await service.trackPublicByPatente('AA 123 BB');
      expect(res).toEqual({ found: false });
    });

    it('debe priorizar la orden activa y NO exponer PII, precios ni hashToken', async () => {
      prisma.vehiculo.findFirst.mockResolvedValue({
        patente: 'AA 123 BB',
        marca: 'Toyota',
        modelo: 'Hilux',
        anio: 2022,
        tipo: 'CAMIONETA',
        ordenes: [
          {
            codigoOrden: '#202611270002',
            estado: EstadoOrden.EN_REPARACION,
            fechaIngreso: new Date('2026-11-27T10:00:00Z'),
            fechaEstimadaEntrega: new Date('2026-11-28T18:00:00Z'),
            fechaEntregaReal: null,
            updatedAt: new Date('2026-11-27T14:00:00Z'),
            // Simulamos que aunque hubiera campos extra, la salida no debe filtrarlos
            hashToken: 'secreto-no-exponer',
            totalCotizado: 250000,
          },
          {
            codigoOrden: '#202610010001',
            estado: EstadoOrden.ENTREGADO,
            fechaIngreso: new Date('2026-10-01T10:00:00Z'),
            fechaEstimadaEntrega: null,
            fechaEntregaReal: new Date('2026-10-02T17:00:00Z'),
            updatedAt: new Date('2026-10-02T17:00:00Z'),
          },
        ],
      });

      const res = await service.trackPublicByPatente('aa123bb');

      expect(res.found).toBe(true);
      expect(res.vehiculo?.patente).toBe('AA 123 BB');
      expect(res.vehiculo?.marcaModelo).toBe('Toyota Hilux');
      expect(res.orden?.codigoOrden).toBe('#202611270002');
      expect(res.orden?.pasoActual).toBe(4);
      expect(res.orden?.requiereAprobacionCliente).toBe(false);

      const serialized = JSON.stringify(res);
      expect(serialized).not.toContain('secreto-no-exponer');
      expect(serialized).not.toContain('hashToken');
      expect(serialized).not.toContain('totalCotizado');
      expect(serialized).not.toContain('totalAprobado');
      expect(serialized).not.toContain('cliente');
      expect(serialized).not.toContain('firma');
    });

    it('debe marcar requiereAprobacionCliente = true cuando el estado es COTIZADO', async () => {
      prisma.vehiculo.findFirst.mockResolvedValue({
        patente: 'ABC 123',
        marca: 'Ford',
        modelo: 'Focus',
        anio: 2018,
        tipo: 'AUTO',
        ordenes: [
          {
            codigoOrden: '#202611270005',
            estado: EstadoOrden.COTIZADO,
            fechaIngreso: new Date('2026-11-27T09:00:00Z'),
            fechaEstimadaEntrega: null,
            fechaEntregaReal: null,
            updatedAt: new Date('2026-11-27T11:00:00Z'),
          },
        ],
      });

      const res = await service.trackPublicByPatente('ABC 123');
      expect(res.found).toBe(true);
      expect(res.orden?.pasoActual).toBe(2);
      expect(res.orden?.requiereAprobacionCliente).toBe(true);
    });
  });

  describe('Fase 4 y 5: Pagos, Estadísticas Extendidas y CSV seguro', () => {
    it('debe rechazar agregar un pago a una orden CANCELADO', async () => {
      prisma.ordenServicio.findUnique.mockResolvedValue({
        id: 'ord-cancel',
        estado: EstadoOrden.CANCELADO,
      });

      await expect(
        service.addOrderPayment('ord-cancel', {
          monto: 10000,
          metodo: 'EFECTIVO' as any,
          esSena: false,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('debe neutralizar fórmulas peligrosas al exportar CSV mensual (anti CSV-injection)', async () => {
      prisma.ordenServicio.findMany.mockResolvedValue([
        {
          codigoOrden: '#202611270001',
          fechaIngreso: new Date('2026-11-27T10:00:00Z'),
          vehiculo: { patente: 'AA 123 BB', marca: 'Toyota', modelo: 'Corolla', tipo: 'AUTO' },
          cliente: { nombre: '=CMD("calc")' },
          estado: EstadoOrden.APROBADO,
          totalCotizado: 100000,
          totalAprobado: 100000,
          pagos: [{ monto: 30000 }],
          fechaEntregaReal: null,
        },
      ]);

      const csv = await service.exportMonthlyCsv(2026, 11);
      expect(csv).toContain(`"'=CMD(""calc"")"`);
      expect(csv).toContain(',30000,');
    });
  });
});
