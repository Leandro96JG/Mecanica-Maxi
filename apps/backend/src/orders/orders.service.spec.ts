import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { ClientDecisionEnum } from './dto/confirm-quote.dto';
import { EstadoOrden, EstadoMotivo, MetodoPago, TipoItem } from '@prisma/client';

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
        create: jest.fn(),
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

  describe('Post-firma: updateMotivoEstado y addAdditionalMotivo', () => {
    it('updateMotivoEstado debe aprobar un motivo rechazado post-firma, recalcular totalAprobado, mantener estado y dejar firma intacta', async () => {
      const ordenConFirma = {
        id: 'ord-signed',
        estado: EstadoOrden.EN_REPARACION,
        firma: { id: 'firma-1', firmaUrl: 'https://res.cloudinary.com/demo/firmas/sig.png' },
        motivos: [
          {
            id: 'm1',
            titulo: 'Service Aceite',
            estado: EstadoMotivo.APROBADO,
            ordenVisual: 1,
            items: [{ subtotal: 50000 }],
          },
          {
            id: 'm2',
            titulo: 'Pastillas de Freno',
            estado: EstadoMotivo.RECHAZADO,
            ordenVisual: 2,
            items: [{ subtotal: 30000 }],
          },
        ],
      };

      const ordenActualizada = {
        ...ordenConFirma,
        totalCotizado: 80000,
        totalAprobado: 80000,
        motivos: [
          ordenConFirma.motivos[0],
          { ...ordenConFirma.motivos[1], estado: EstadoMotivo.APROBADO },
        ],
      };

      prisma.ordenServicio.findUnique
        .mockResolvedValueOnce(ordenConFirma)
        .mockResolvedValueOnce(ordenActualizada);
      prisma.motivoIngreso.update.mockResolvedValue({ id: 'm2', estado: EstadoMotivo.APROBADO });
      prisma.ordenServicio.update.mockResolvedValue(ordenActualizada);

      const result = await service.updateMotivoEstado('ord-signed', 'm2', {
        estado: EstadoMotivo.APROBADO,
      });

      expect(prisma.motivoIngreso.update).toHaveBeenCalledWith({
        where: { id: 'm2' },
        data: { estado: EstadoMotivo.APROBADO },
      });
      expect(prisma.ordenServicio.update).toHaveBeenCalledWith({
        where: { id: 'ord-signed' },
        data: {
          totalCotizado: 80000,
          totalAprobado: 80000,
        },
      });
      expect(prisma.firmaCliente.create).not.toHaveBeenCalled();
      expect(result.totalAprobado).toBe(80000);
      expect(result.firma).toEqual(ordenConFirma.firma);
    });

    it('updateMotivoEstado debe promover COTIZADO a APROBADO cuando totalAprobado > 0', async () => {
      const ordenCotizada = {
        id: 'ord-cot',
        estado: EstadoOrden.COTIZADO,
        motivos: [
          {
            id: 'm1',
            titulo: 'Alineación',
            estado: EstadoMotivo.PENDIENTE,
            ordenVisual: 1,
            items: [{ subtotal: 25000 }],
          },
        ],
      };

      prisma.ordenServicio.findUnique
        .mockResolvedValueOnce(ordenCotizada)
        .mockResolvedValueOnce({ ...ordenCotizada, estado: EstadoOrden.APROBADO, totalAprobado: 25000 });
      prisma.motivoIngreso.update.mockResolvedValue({ id: 'm1', estado: EstadoMotivo.APROBADO });
      prisma.ordenServicio.update.mockResolvedValue({ id: 'ord-cot' });

      await service.updateMotivoEstado('ord-cot', 'm1', { estado: EstadoMotivo.APROBADO });

      expect(prisma.ordenServicio.update).toHaveBeenCalledWith({
        where: { id: 'ord-cot' },
        data: {
          totalCotizado: 25000,
          totalAprobado: 25000,
          estado: EstadoOrden.APROBADO,
        },
      });
    });

    it('updateMotivoEstado debe rechazar con ConflictException si la orden está CANCELADO', async () => {
      prisma.ordenServicio.findUnique.mockResolvedValue({
        id: 'ord-cancel',
        estado: EstadoOrden.CANCELADO,
        motivos: [{ id: 'm1', estado: EstadoMotivo.RECHAZADO, items: [] }],
      });

      await expect(
        service.updateMotivoEstado('ord-cancel', 'm1', { estado: EstadoMotivo.APROBADO }),
      ).rejects.toThrow(ConflictException);
    });

    it('updateMotivoEstado debe rechazar con NotFoundException si el motivo no pertenece a la orden', async () => {
      prisma.ordenServicio.findUnique.mockResolvedValue({
        id: 'ord-1',
        estado: EstadoOrden.APROBADO,
        motivos: [{ id: 'm1', estado: EstadoMotivo.APROBADO, items: [] }],
      });

      await expect(
        service.updateMotivoEstado('ord-1', 'm-ajeno', { estado: EstadoMotivo.APROBADO }),
      ).rejects.toThrow(NotFoundException);
    });

    it('updateMotivoEstado debe rechazar EstadoMotivo.PENDIENTE y no regresar estado LISTO al rechazar un motivo', async () => {
      await expect(
        service.updateMotivoEstado('ord-1', 'm1', { estado: EstadoMotivo.PENDIENTE }),
      ).rejects.toThrow(BadRequestException);

      const ordenLista = {
        id: 'ord-listo',
        estado: EstadoOrden.LISTO,
        motivos: [
          { id: 'm1', estado: EstadoMotivo.APROBADO, ordenVisual: 1, items: [{ subtotal: 40000 }] },
        ],
      };
      prisma.ordenServicio.findUnique
        .mockResolvedValueOnce(ordenLista)
        .mockResolvedValueOnce({ ...ordenLista, totalCotizado: 40000, totalAprobado: 0 });
      prisma.motivoIngreso.update.mockResolvedValue({ id: 'm1', estado: EstadoMotivo.RECHAZADO });
      prisma.ordenServicio.update.mockResolvedValue({ id: 'ord-listo' });

      await service.updateMotivoEstado('ord-listo', 'm1', { estado: EstadoMotivo.RECHAZADO });

      expect(prisma.ordenServicio.update).toHaveBeenCalledWith({
        where: { id: 'ord-listo' },
        data: { totalCotizado: 40000, totalAprobado: 0 },
      });
    });

    it('addAdditionalMotivo debe agregar un motivo APROBADO post-firma, calcular ítems en servidor y recalcular totales sin tocar firma', async () => {
      const ordenEnReparacion = {
        id: 'ord-rep',
        estado: EstadoOrden.EN_REPARACION,
        firma: { id: 'firma-1', firmaUrl: 'https://res.cloudinary.com/demo/firmas/sig.png' },
        motivos: [
          {
            id: 'm1',
            titulo: 'Frenos',
            estado: EstadoMotivo.APROBADO,
            ordenVisual: 2,
            items: [{ subtotal: 60000 }],
          },
          {
            id: 'm2',
            titulo: 'Alineación',
            estado: EstadoMotivo.RECHAZADO,
            ordenVisual: 1,
            items: [{ subtotal: 20000 }],
          },
        ],
      };

      const ordenFinal = {
        ...ordenEnReparacion,
        totalCotizado: 125000,
        totalAprobado: 105000,
      };

      prisma.ordenServicio.findUnique
        .mockResolvedValueOnce(ordenEnReparacion)
        .mockResolvedValueOnce(ordenFinal);
      prisma.motivoIngreso.create.mockResolvedValue({ id: 'm3' });
      prisma.ordenServicio.update.mockResolvedValue(ordenFinal);

      const res = await service.addAdditionalMotivo('ord-rep', {
        titulo: 'Cambio de bujías adicional',
        diagnostico: 'Se detectaron bujías gastadas al desarmar',
        items: [
          {
            tipo: TipoItem.REPUESTO,
            descripcion: 'Juego de bujías NGK',
            precioUnitario: 10000,
            cantidad: 4,
            descuentoPorcentaje: 10,
            impuestoPorcentaje: 0,
          },
          {
            tipo: TipoItem.MANO_DE_OBRA,
            descripcion: 'Colocación bujías',
            precioUnitario: 9000,
            cantidad: 1,
          },
        ],
      });

      expect(prisma.motivoIngreso.create).toHaveBeenCalledWith({
        data: {
          ordenId: 'ord-rep',
          titulo: 'Cambio de bujías adicional',
          diagnostico: 'Se detectaron bujías gastadas al desarmar',
          estado: EstadoMotivo.APROBADO,
          ordenVisual: 3,
          items: {
            create: [
              {
                tipo: TipoItem.REPUESTO,
                descripcion: 'Juego de bujías NGK',
                precioUnitario: 10000,
                cantidad: 4,
                descuentoPorcentaje: 10,
                baseImponible: 36000,
                impuestoPorcentaje: 0,
                subtotal: 36000,
              },
              {
                tipo: TipoItem.MANO_DE_OBRA,
                descripcion: 'Colocación bujías',
                precioUnitario: 9000,
                cantidad: 1,
                descuentoPorcentaje: 0,
                baseImponible: 9000,
                impuestoPorcentaje: 0,
                subtotal: 9000,
              },
            ],
          },
        },
      });
      // Cotizado: 60000 + 20000 + (36000 + 9000) = 125000
      // Aprobado: 60000 + (36000 + 9000) = 105000
      expect(prisma.ordenServicio.update).toHaveBeenCalledWith({
        where: { id: 'ord-rep' },
        data: {
          totalCotizado: 125000,
          totalAprobado: 105000,
        },
      });
      expect(prisma.firmaCliente.create).not.toHaveBeenCalled();
      expect(res.totalCotizado).toBe(125000);
      expect(res.totalAprobado).toBe(105000);
    });

    it('addAdditionalMotivo debe rechazar con ConflictException si la orden está CANCELADO', async () => {
      prisma.ordenServicio.findUnique.mockResolvedValue({
        id: 'ord-cancel',
        estado: EstadoOrden.CANCELADO,
        motivos: [],
      });

      await expect(
        service.addAdditionalMotivo('ord-cancel', {
          titulo: 'Trabajo extra',
          items: [
            {
              tipo: TipoItem.MANO_DE_OBRA,
              descripcion: 'Revisión',
              precioUnitario: 15000,
              cantidad: 1,
            },
          ],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('addAdditionalMotivo debe rechazar título corto o lista de ítems vacía con BadRequestException', async () => {
      await expect(
        service.addAdditionalMotivo('ord-1', {
          titulo: ' ',
          items: [
            {
              tipo: TipoItem.MANO_DE_OBRA,
              descripcion: 'Revisión',
              precioUnitario: 15000,
              cantidad: 1,
            },
          ],
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.addAdditionalMotivo('ord-1', {
          titulo: 'Trabajo adicional',
          items: [],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('Métricas mensuales (Argentina UTC-3, pagos válidos y analítica enriquecida)', () => {
    it('debe usar límites UTC-3 de Argentina, excluir pagos de órdenes CANCELADO y calcular métricas enriquecidas', async () => {
      // 2026-11-30T23:30:00-03:00 === 2026-12-01T02:30:00.000Z (pertenece a Noviembre en Argentina)
      const lateNovArgentinaUtc = new Date('2026-12-01T02:30:00.000Z');
      const octMidUtc = new Date('2026-10-15T15:00:00.000Z');

      prisma.ordenServicio.findMany
        // 1) ordenesDelMes
        .mockResolvedValueOnce([
          {
            estado: EstadoOrden.ENTREGADO,
            totalCotizado: 100000,
            totalAprobado: 100000,
            fechaIngreso: lateNovArgentinaUtc,
            fechaEntregaReal: new Date('2026-12-01T04:30:00.000Z'),
            vehiculo: { tipo: 'AUTO' },
            motivos: [
              {
                estado: EstadoMotivo.APROBADO,
                items: [{ tipo: TipoItem.MANO_DE_OBRA, subtotal: 100000 }],
              },
            ],
            pagos: [{ monto: 70000 }],
          },
          {
            estado: EstadoOrden.COTIZADO,
            totalCotizado: 40000,
            totalAprobado: 0,
            fechaIngreso: new Date('2026-11-20T14:00:00.000Z'),
            fechaEntregaReal: null,
            vehiculo: { tipo: 'MOTO' },
            motivos: [],
            pagos: [{ monto: 10000 }],
          },
          {
            estado: EstadoOrden.CANCELADO,
            totalCotizado: 500000,
            totalAprobado: 500000,
            fechaIngreso: new Date('2026-11-10T14:00:00.000Z'),
            fechaEntregaReal: null,
            vehiculo: { tipo: 'AUTO' },
            motivos: [],
            pagos: [{ monto: 50000 }],
          },
        ])
        // 2) ordenesPrevMes
        .mockResolvedValueOnce([{ totalAprobado: 50000 }])
        // 3) ordenes6Meses
        .mockResolvedValueOnce([
          { fechaIngreso: octMidUtc, totalAprobado: 50000 },
          { fechaIngreso: lateNovArgentinaUtc, totalAprobado: 100000 },
        ]);

      prisma.pagoOrden.findMany
        // 1) pagosDelMes
        .mockResolvedValueOnce([
          {
            monto: 50000,
            metodo: MetodoPago.TRANSFERENCIA,
            esSena: false,
            fechaPago: lateNovArgentinaUtc,
          },
          {
            monto: 20000,
            metodo: MetodoPago.EFECTIVO,
            esSena: true,
            fechaPago: new Date('2026-11-25T16:00:00.000Z'),
          },
          {
            monto: 10000,
            metodo: MetodoPago.TRANSFERENCIA,
            esSena: true,
            fechaPago: new Date('2026-11-21T12:00:00.000Z'),
          },
        ])
        // 2) pagosPrevMes
        .mockResolvedValueOnce([{ monto: 40000 }])
        // 3) pagos6Meses
        .mockResolvedValueOnce([
          { monto: 40000, fechaPago: octMidUtc },
          { monto: 50000, fechaPago: lateNovArgentinaUtc },
          { monto: 30000, fechaPago: new Date('2026-11-25T16:00:00.000Z') },
        ]);

      const stats = await service.getMonthlyStats(2026, 11);

      // Verificar límites UTC-3 (03:00Z = 00:00 ART)
      expect(stats.periodo.desde).toBe('2026-11-01T03:00:00.000Z');
      expect(stats.periodo.hasta).toBe('2026-12-01T03:00:00.000Z');

      // Verificar que las 3 consultas de pagoOrden filtran ordenes CANCELADO y usan límites UTC-3
      expect(prisma.pagoOrden.findMany).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: {
            fechaPago: {
              gte: new Date('2026-11-01T03:00:00.000Z'),
              lt: new Date('2026-12-01T03:00:00.000Z'),
            },
            orden: { estado: { not: EstadoOrden.CANCELADO } },
          },
        }),
      );
      expect(prisma.pagoOrden.findMany).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          where: {
            fechaPago: {
              gte: new Date('2026-10-01T03:00:00.000Z'),
              lt: new Date('2026-11-01T03:00:00.000Z'),
            },
            orden: { estado: { not: EstadoOrden.CANCELADO } },
          },
        }),
      );
      expect(prisma.pagoOrden.findMany).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          where: {
            fechaPago: {
              gte: new Date('2026-06-01T03:00:00.000Z'),
              lt: new Date('2026-12-01T03:00:00.000Z'),
            },
            orden: { estado: { not: EstadoOrden.CANCELADO } },
          },
        }),
      );

      // Resumen enriquecido
      expect(stats.resumen.totalCobradoMes).toBe(80000);
      expect(stats.resumen.cantidadCobrosMes).toBe(3);
      expect(stats.resumen.totalSenasMes).toBe(30000);
      // Saldo pendiente: orden 1 (100000 - 70000 = 30000) + orden 2 (40000 - 10000 = 30000) = 60000 (CANCELADO excluida)
      expect(stats.resumen.saldoPendienteMes).toBe(60000);

      // Comparativa mes anterior: cobrado 80000 vs 40000 => +100%
      expect(stats.comparativaMesAnterior.totalCobradoDeltaPct).toBe(100);

      // Cobros por método ordenados DESC por total y solo con cantidad > 0
      expect(stats.cobrosPorMetodo).toEqual([
        { metodo: MetodoPago.TRANSFERENCIA, total: 60000, cantidad: 2 },
        { metodo: MetodoPago.EFECTIVO, total: 20000, cantidad: 1 },
      ]);

      // Tendencia 6 meses: lateNovArgentinaUtc (2026-12-01T02:30Z = 30 Nov 23:30 ART) cae en Noviembre 2026
      const novBucket = stats.tendencia6Meses.find((b) => b.anio === 2026 && b.mes === 11);
      const octBucket = stats.tendencia6Meses.find((b) => b.anio === 2026 && b.mes === 10);
      expect(novBucket).toBeDefined();
      expect(novBucket?.ingresados).toBe(1);
      expect(novBucket?.montoAprobado).toBe(100000);
      expect(novBucket?.totalCobrado).toBe(80000);
      expect(octBucket?.totalCobrado).toBe(40000);
    });

    it('debe dejar fuera de diciembre los pagos del 30 de noviembre a las 23:30 hora Argentina (02:30Z del 1 de diciembre)', async () => {
      prisma.ordenServicio.findMany.mockResolvedValue([]);
      prisma.pagoOrden.findMany.mockResolvedValue([]);

      const decStats = await service.getMonthlyStats(2026, 12);
      const lateNovArgentinaUtc = new Date('2026-12-01T02:30:00.000Z');
      const decStart = new Date(decStats.periodo.desde);

      expect(decStats.periodo.desde).toBe('2026-12-01T03:00:00.000Z');
      expect(decStats.periodo.hasta).toBe('2027-01-01T03:00:00.000Z');
      expect(lateNovArgentinaUtc.getTime()).toBeLessThan(decStart.getTime());
    });
  });
});
