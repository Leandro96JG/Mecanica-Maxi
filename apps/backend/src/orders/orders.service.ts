import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { CreateOrderDto, CreateMotivoDto } from './dto/create-order.dto';
import { ConfirmQuoteDto, ClientDecisionEnum } from './dto/confirm-quote.dto';
import { UpdateOrderBudgetDto, UpdateOrderDetailsDto, UpdateOrderStatusDto } from './dto/update-order.dto';
import { calculateItemFinancials, calculateDualTotals } from './utils/quote-calculator';
import { EstadoOrden, EstadoMotivo, Prisma } from '@prisma/client';

const APPROVED_POST_STATES = new Set<EstadoOrden>([
  EstadoOrden.APROBADO,
  EstadoOrden.EN_REPARACION,
  EstadoOrden.LISTO,
  EstadoOrden.ENTREGADO,
]);

const LOCKED_BUDGET_STATES = new Set<EstadoOrden>([
  EstadoOrden.APROBADO,
  EstadoOrden.EN_REPARACION,
  EstadoOrden.LISTO,
  EstadoOrden.ENTREGADO,
  EstadoOrden.CANCELADO,
]);

const DELETABLE_STATES = new Set<EstadoOrden>([
  EstadoOrden.EN_TALLER,
  EstadoOrden.COTIZADO,
  EstadoOrden.CANCELADO,
]);

const ORDER_CARD_INCLUDE = {
  vehiculo: true,
  cliente: true,
  motivos: {
    orderBy: { ordenVisual: 'asc' as const },
    include: { items: true },
  },
  evidencias: {
    orderBy: { createdAt: 'asc' as const },
  },
  firma: true,
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  /**
   * Generador transaccional y atómico del código correlativo #YYYYMMDDXXXX.
   * Evita colisiones de concurrencia mediante incremento atómico en PostgreSQL.
   */
  async generateNextOrderCode(tx: Prisma.TransactionClient): Promise<string> {
    const hoyStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    const secuencia = await tx.secuenciaDiariaOrden.upsert({
      where: { fecha: hoyStr },
      update: {
        ultimoNumero: { increment: 1 },
      },
      create: {
        fecha: hoyStr,
        ultimoNumero: 1,
      },
    });

    const correlativo = String(secuencia.ultimoNumero).padStart(4, '0');
    return `#${hoyStr}${correlativo}`;
  }

  private buildMotivosCreatePayload(motivos: CreateMotivoDto[]) {
    const motivosData = (motivos || []).map((motivo, index) => {
      const itemsCalculados = (motivo.items || []).map((item) => calculateItemFinancials(item));
      return {
        titulo: motivo.titulo,
        diagnostico: motivo.diagnostico || '',
        estado: motivo.estado || EstadoMotivo.PENDIENTE,
        ordenVisual: index + 1,
        items: itemsCalculados,
      };
    });

    const { totalCotizado, totalAprobado } = calculateDualTotals(motivosData);

    const prismaCreateData = motivosData.map((m) => ({
      titulo: m.titulo,
      diagnostico: m.diagnostico,
      estado: m.estado,
      ordenVisual: m.ordenVisual,
      items: {
        create: m.items.map((it) => ({
          tipo: it.tipo,
          descripcion: it.descripcion,
          precioUnitario: it.precioUnitario,
          cantidad: it.cantidad,
          descuentoPorcentaje: it.descuentoPorcentaje,
          baseImponible: it.baseImponible,
          impuestoPorcentaje: it.impuestoPorcentaje,
          subtotal: it.subtotal,
        })),
      },
    }));

    return { totalCotizado, totalAprobado, prismaCreateData };
  }

  /**
   * Crea una nueva Orden de Servicio en el taller con cálculo financiero dual.
   */
  async createOrder(dto: CreateOrderDto, usuarioId?: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Validar existencia del vehículo y cliente
      const vehiculo = await tx.vehiculo.findUnique({ where: { id: dto.vehiculoId } });
      if (!vehiculo) throw new NotFoundException('Vehículo no encontrado');

      const cliente = await tx.cliente.findUnique({ where: { id: dto.clienteId } });
      if (!cliente) throw new NotFoundException('Cliente no encontrado');

      // 2. Generar código correlativo y token único para WhatsApp
      const codigoOrden = await this.generateNextOrderCode(tx);
      const hashToken = crypto.randomBytes(24).toString('hex');

      // 3. Procesar motivos e ítems con cálculo financiero estricto
      const { totalCotizado, totalAprobado, prismaCreateData } = this.buildMotivosCreatePayload(
        dto.motivos || [],
      );

      // 4. Crear la orden de servicio en la base de datos
      const estadoInicial = prismaCreateData.length > 0 ? EstadoOrden.COTIZADO : EstadoOrden.EN_TALLER;
      const orden = await tx.ordenServicio.create({
        data: {
          codigoOrden,
          vehiculoId: dto.vehiculoId,
          clienteId: dto.clienteId,
          usuarioId: usuarioId || null,
          estado: estadoInicial,
          kilometrajeIngreso: dto.kilometrajeIngreso,
          nivelCombustible: dto.nivelCombustible || '1/2',
          observacionesRecepcion: dto.observacionesRecepcion || null,
          totalCotizado,
          totalAprobado,
          hashToken,
          motivos: {
            create: prismaCreateData,
          },
        },
        include: ORDER_CARD_INCLUDE,
      });

      // 6. Actualizar kilometraje actual del vehículo si es mayor
      if (dto.kilometrajeIngreso > vehiculo.kilometrajeActual) {
        await tx.vehiculo.update({
          where: { id: dto.vehiculoId },
          data: { kilometrajeActual: dto.kilometrajeIngreso },
        });
      }

      return orden;
    });
  }

  /**
   * Recalcula y actualiza de forma atómica los totales Cotizado y Aprobado de una orden.
   */
  async recalculateOrderTotals(orderId: string, txClient?: Prisma.TransactionClient) {
    const tx = txClient || this.prisma;

    const orden = await tx.ordenServicio.findUnique({
      where: { id: orderId },
      include: {
        motivos: {
          include: { items: true },
        },
      },
    });

    if (!orden) throw new NotFoundException('Orden no encontrada');

    const motivosParaCalculo = orden.motivos.map((m) => ({
      estado: m.estado,
      items: m.items.map((it) => ({ subtotal: Number(it.subtotal) })),
    }));

    const { totalCotizado, totalAprobado } = calculateDualTotals(motivosParaCalculo);

    return tx.ordenServicio.update({
      where: { id: orderId },
      data: { totalCotizado, totalAprobado },
    });
  }

  /**
   * Vista pública de la orden para el cliente por WhatsApp (/orden/:hashToken).
   */
  async getPublicOrder(hashToken: string) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { hashToken },
      include: {
        vehiculo: true,
        cliente: true,
        motivos: {
          orderBy: { ordenVisual: 'asc' },
          include: { items: true },
        },
        evidencias: {
          orderBy: { createdAt: 'desc' },
        },
        firma: true,
      },
    });

    if (!orden) {
      throw new NotFoundException('El enlace de la orden no es válido o ha expirado');
    }

    return {
      taller: {
        nombre: process.env.TALLER_NOMBRE || 'Mecánica Gordillo',
        eslogan: 'Servicios & Mantenimiento Automotriz',
        localidad: process.env.TALLER_CIUDAD || 'La Rioja, Argentina',
        telefonoWhatsApp: process.env.TALLER_WHATSAPP || '+5493804556677',
        direccion: process.env.TALLER_DIRECCION || '',
      },
      orden: {
        id: orden.id,
        codigoOrden: orden.codigoOrden,
        hashToken: orden.hashToken,
        fechaIngreso: orden.fechaIngreso,
        estado: orden.estado,
        kilometraje: orden.kilometrajeIngreso,
        nivelCombustible: orden.nivelCombustible,
        observaciones: orden.observacionesRecepcion,
        totalCotizado: Number(orden.totalCotizado),
        totalAprobado: Number(orden.totalAprobado),
        estaAprobada: Boolean(orden.firma) || APPROVED_POST_STATES.has(orden.estado),
      },
      vehiculo: {
        patente: orden.vehiculo.patente,
        marcaModelo: `${orden.vehiculo.marca} ${orden.vehiculo.modelo}`,
        anio: orden.vehiculo.anio,
        tipo: orden.vehiculo.tipo,
      },
      cliente: {
        nombre: orden.cliente.nombre,
        localidad: orden.cliente.localidad,
      },
      motivos: orden.motivos.map((m) => ({
        id: m.id,
        titulo: m.titulo,
        diagnostico: m.diagnostico,
        estado: m.estado,
        aprobado: m.estado === EstadoMotivo.APROBADO,
        subtotalMotivo: m.items.reduce((acc, it) => acc + Number(it.subtotal), 0),
        items: m.items.map((it) => ({
          id: it.id,
          tipo: it.tipo,
          descripcion: it.descripcion,
          precioUnitario: Number(it.precioUnitario),
          cantidad: Number(it.cantidad),
          descuentoPorcentaje: Number(it.descuentoPorcentaje),
          baseImponible: Number(it.baseImponible),
          subtotal: Number(it.subtotal),
        })),
      })),
      evidencias: orden.evidencias.map((ev) => ({
        id: ev.id,
        url: ev.url,
        tipo: ev.tipo,
        descripcion: ev.descripcion,
      })),
      firma: orden.firma
        ? {
            fechaHora: orden.firma.fechaHora,
            firmaUrl: orden.firma.firmaUrl,
            ipOrigen: orden.firma.ipOrigen,
            motivosAprobadosSnapshot: orden.firma.motivosAprobadosSnapshot,
          }
        : null,
    };
  }

  /**
   * Confirmación y firma digital del cliente desde su smartphone (/orden/:hashToken/confirm).
   * Desacopla la subida a Cloudinary fuera de la transacción para evitar bloqueos largos de BD.
   */
  async confirmPublicOrder(hashToken: string, dto: ConfirmQuoteDto, clientIp?: string, clientUserAgent?: string) {
    // 1. Verificación previa de existencia e inmutabilidad
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { hashToken },
      include: {
        motivos: {
          include: { items: true },
        },
        evidencias: {
          orderBy: { createdAt: 'asc' },
        },
        firma: true,
      },
    });

    if (!orden) {
      throw new NotFoundException('Orden no encontrada');
    }

    if (LOCKED_BUDGET_STATES.has(orden.estado) || orden.firma) {
      throw new ConflictException('Esta orden ya fue certificada y firmada digitalmente');
    }

    const aprobadosIdsSet = new Set(dto.motivosAprobadosIds || []);
    if (dto.decision === ClientDecisionEnum.SI && aprobadosIdsSet.size === 0) {
      throw new BadRequestException('Debe seleccionar al menos un trabajo para aprobar el presupuesto');
    }

    // 2. Subida de firma a Cloudinary / almacenamiento (FUERA de la transacción atómica)
    const firmaUrl = await this.mediaService.uploadSignatureImage(orden.codigoOrden, dto.firmaBase64);

    // 3. Transacción atómica en PostgreSQL para actualizar estados, snapshots y recálculos
    return this.prisma.$transaction(async (tx) => {
      const snapshotMotivos = [];

      for (const motivo of orden.motivos) {
        const esAprobado = aprobadosIdsSet.has(motivo.id);
        const nuevoEstado = esAprobado ? EstadoMotivo.APROBADO : EstadoMotivo.RECHAZADO;

        await tx.motivoIngreso.update({
          where: { id: motivo.id },
          data: { estado: nuevoEstado },
        });

        snapshotMotivos.push({
          motivoId: motivo.id,
          titulo: motivo.titulo,
          aprobado: esAprobado,
          subtotal: motivo.items.reduce((acc, it) => acc + Number(it.subtotal), 0),
        });
      }

      // Determinar nuevo estado general de la orden
      const nuevoEstadoOrden = dto.decision === ClientDecisionEnum.SI ? EstadoOrden.APROBADO : EstadoOrden.COTIZADO;

      // Recalcular importes Cotizado vs Aprobado
      const motivosActualizados = orden.motivos.map((m) => ({
        estado: aprobadosIdsSet.has(m.id) ? EstadoMotivo.APROBADO : EstadoMotivo.RECHAZADO,
        items: m.items.map((it) => ({ subtotal: Number(it.subtotal) })),
      }));

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivosActualizados);

      await tx.ordenServicio.update({
        where: { id: orden.id },
        data: {
          estado: nuevoEstadoOrden,
          totalCotizado,
          totalAprobado,
        },
      });

      // Registrar la firma digital de conformidad y auditoría inmutable
      const firma = await tx.firmaCliente.create({
        data: {
          ordenId: orden.id,
          firmaUrl,
          fechaHora: new Date(),
          ipOrigen: dto.ipOrigen || clientIp || '127.0.0.1',
          userAgent: dto.userAgent || clientUserAgent || 'Desconocido',
          motivosAprobadosSnapshot: snapshotMotivos,
        },
      });

      const esAprobacionTotal = totalAprobado === totalCotizado;
      const aprobadosCount = snapshotMotivos.filter((m) => m.aprobado).length;

      return {
        success: true,
        codigoOrden: orden.codigoOrden,
        estado: nuevoEstadoOrden,
        totalAprobado,
        totalCotizado,
        fechaFirma: firma.fechaHora,
        firmaUrl,
        esAprobacionTotal,
        motivosAprobadosCount: aprobadosCount,
        motivosTotalCount: snapshotMotivos.length,
      };
    });
  }

  /**
   * Métricas y control mensual para el dashboard de Maxi.
   */
  async getMonthlyStats(year: number, month: number) {
    if (month < 1 || month > 12) {
      throw new BadRequestException('El mes debe estar comprendido entre 1 y 12');
    }

    const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
    const endDate = new Date(Date.UTC(month === 12 ? year + 1 : year, month === 12 ? 0 : month, 1, 0, 0, 0));

    const ordenesDelMes = await this.prisma.ordenServicio.findMany({
      where: {
        fechaIngreso: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        vehiculo: true,
      },
    });

    // Cálculos de métricas (excluye órdenes canceladas de los conteos y montos)
    const ordenesValidas = ordenesDelMes.filter((o) => o.estado !== EstadoOrden.CANCELADO);
    const totalVehiculosIngresados = ordenesValidas.length;

    const WIP_ESTADOS = new Set<EstadoOrden>([EstadoOrden.EN_TALLER, EstadoOrden.COTIZADO, EstadoOrden.APROBADO, EstadoOrden.EN_REPARACION, EstadoOrden.LISTO]);
    const vehiculosEnTallerActivos = ordenesValidas.filter((o) => WIP_ESTADOS.has(o.estado)).length;
    const vehiculosEntregados = ordenesValidas.filter((o) => o.estado === EstadoOrden.ENTREGADO).length;

    // Desglose por tipo de vehículo
    const desgloseVehiculos = {
      AUTO: 0,
      MOTO: 0,
      CAMIONETA: 0,
      UTILITARIO: 0,
    };

    // Desglose por estado de orden
    const desgloseEstados = {
      EN_TALLER: 0,
      COTIZADO: 0,
      APROBADO: 0,
      EN_REPARACION: 0,
      LISTO: 0,
      ENTREGADO: 0,
      CANCELADO: 0,
    };

    let montoCotizadoMes = 0;
    let montoAprobadoMes = 0;

    for (const orden of ordenesDelMes) {
      desgloseEstados[orden.estado] = (desgloseEstados[orden.estado] || 0) + 1;
      if (orden.estado === EstadoOrden.CANCELADO) continue;

      desgloseVehiculos[orden.vehiculo.tipo] = (desgloseVehiculos[orden.vehiculo.tipo] || 0) + 1;
      montoCotizadoMes += Number(orden.totalCotizado);
      montoAprobadoMes += Number(orden.totalAprobado);
    }

    return {
      periodo: {
        anio: year,
        mes: month,
        desde: startDate.toISOString(),
        hasta: endDate.toISOString(),
      },
      resumen: {
        totalIngresados: totalVehiculosIngresados,
        enTaller: vehiculosEnTallerActivos,
        entregados: vehiculosEntregados,
        montoCotizadoTotal: Math.round(montoCotizadoMes * 100) / 100,
        montoAprobadoTotal: Math.round(montoAprobadoMes * 100) / 100,
      },
      desglosePorVehiculo: desgloseVehiculos,
      desglosePorEstado: desgloseEstados,
    };
  }

  /**
   * Obtiene una orden por su ID interno (para el dashboard administrativo).
   */
  async getOrderById(id: string) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id },
      include: {
        vehiculo: true,
        cliente: true,
        mecanico: {
          select: { id: true, nombre: true, email: true },
        },
        motivos: {
          orderBy: { ordenVisual: 'asc' },
          include: { items: true },
        },
        evidencias: true,
        firma: true,
      },
    });

    if (!orden) throw new NotFoundException('Orden no encontrada');
    return orden;
  }

  /**
   * Lista órdenes de servicio activas para el panel del taller.
   */
  async listOrders(estado?: EstadoOrden) {
    return this.prisma.ordenServicio.findMany({
      where: estado ? { estado } : undefined,
      orderBy: { fechaIngreso: 'desc' },
      include: ORDER_CARD_INCLUDE,
      take: 50,
    });
  }

  /**
   * Carga o actualiza el presupuesto de una orden antes de que el cliente la firme.
   */
  async updateOrderBudget(orderId: string, dto: UpdateOrderBudgetDto) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id: orderId },
      include: { firma: true },
    });

    if (!orden) {
      throw new NotFoundException('Orden no encontrada');
    }

    if (LOCKED_BUDGET_STATES.has(orden.estado) || orden.firma) {
      throw new ConflictException('No se puede editar el presupuesto porque la orden ya fue firmada o cerrada');
    }

    const { totalCotizado, totalAprobado, prismaCreateData } = this.buildMotivosCreatePayload(
      dto.motivos || [],
    );

    const nuevoEstado = prismaCreateData.length > 0 ? EstadoOrden.COTIZADO : EstadoOrden.EN_TALLER;

    return this.prisma.$transaction(async (tx) => {
      await tx.motivoIngreso.deleteMany({ where: { ordenId: orderId } });

      return tx.ordenServicio.update({
        where: { id: orderId },
        data: {
          estado: nuevoEstado,
          totalCotizado,
          totalAprobado,
          motivos: {
            create: prismaCreateData,
          },
        },
        include: ORDER_CARD_INCLUDE,
      });
    });
  }

  /**
   * Actualiza el estado operativo de una orden (En reparación, Listo, Entregado, Cancelado).
   */
  async updateOrderStatus(orderId: string, dto: UpdateOrderStatusDto) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id: orderId },
    });

    if (!orden) {
      throw new NotFoundException('Orden no encontrada');
    }

    return this.prisma.ordenServicio.update({
      where: { id: orderId },
      data: {
        estado: dto.estado,
        fechaEntregaReal:
          dto.estado === EstadoOrden.ENTREGADO
            ? new Date()
            : orden.estado === EstadoOrden.ENTREGADO
              ? null
              : orden.fechaEntregaReal,
      },
      include: ORDER_CARD_INCLUDE,
    });
  }

  /**
   * Edita datos de recepción (kilometraje, combustible, observaciones) de una orden.
   */
  async updateOrderDetails(orderId: string, dto: UpdateOrderDetailsDto) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id: orderId },
      include: { vehiculo: true },
    });

    if (!orden) {
      throw new NotFoundException('Orden no encontrada');
    }

    return this.prisma.$transaction(async (tx) => {
      if (
        dto.kilometrajeIngreso !== undefined &&
        dto.kilometrajeIngreso > orden.vehiculo.kilometrajeActual
      ) {
        await tx.vehiculo.update({
          where: { id: orden.vehiculoId },
          data: { kilometrajeActual: dto.kilometrajeIngreso },
        });
      }

      return tx.ordenServicio.update({
        where: { id: orderId },
        data: {
          ...(dto.kilometrajeIngreso !== undefined && {
            kilometrajeIngreso: dto.kilometrajeIngreso,
          }),
          ...(dto.nivelCombustible !== undefined && {
            nivelCombustible: dto.nivelCombustible || '1/2',
          }),
          ...(dto.observacionesRecepcion !== undefined && {
            observacionesRecepcion: dto.observacionesRecepcion.trim() || null,
          }),
        },
        include: ORDER_CARD_INCLUDE,
      });
    });
  }

  /**
   * Elimina una orden no firmada (duplicada o de prueba). Si ya fue firmada, exige cancelar.
   */
  async deleteOrder(orderId: string) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id: orderId },
      include: { firma: true },
    });

    if (!orden) {
      throw new NotFoundException('Orden no encontrada');
    }

    if (orden.firma || !DELETABLE_STATES.has(orden.estado)) {
      throw new ConflictException(
        'No se puede eliminar una orden firmada o en curso. Cancelala para conservar el respaldo.'
      );
    }

    await this.prisma.ordenServicio.delete({ where: { id: orderId } });
    return { deleted: true, id: orderId };
  }
}
