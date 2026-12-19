import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { CreateOrderDto, CreateMotivoDto } from './dto/create-order.dto';
import { ConfirmQuoteDto, ClientDecisionEnum } from './dto/confirm-quote.dto';
import {
  AddAdditionalMotivoDto,
  CreateOrderPaymentDto,
  UpdateMotivoEstadoDto,
  UpdateOrderBudgetDto,
  UpdateOrderDetailsDto,
  UpdateOrderStatusDto,
} from './dto/update-order.dto';
import { calculateItemFinancials, calculateDualTotals } from './utils/quote-calculator';
import { normalizePlateCandidates, normalizePlateSearch } from '../fichero/utils/plate-normalizer';
import { EstadoOrden, EstadoMotivo, MetodoPago, Prisma, TipoItem } from '@prisma/client';

const ARGENTINA_UTC_OFFSET_HOURS = 3;
const ARGENTINA_UTC_OFFSET_MS = ARGENTINA_UTC_OFFSET_HOURS * 60 * 60 * 1000;

function getArgentinaMonthStartUtc(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1, ARGENTINA_UTC_OFFSET_HOURS, 0, 0));
}

function getArgentinaYearMonthKey(dateInput: Date | string): string {
  const shifted = new Date(new Date(dateInput).getTime() - ARGENTINA_UTC_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${shifted.getUTCMonth() + 1}`;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function calcDeltaPct(current: number, previous: number): number | null {
  return previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
}

export interface PublicVehicleTrackResponse {
  found: boolean;
  vehiculo?: {
    patente: string;
    marcaModelo: string;
    anio: number;
    tipo: string;
  };
  orden?: {
    codigoOrden: string;
    estado: EstadoOrden;
    pasoActual: 1 | 2 | 3 | 4 | 5;
    etiquetaEstado: string;
    mensajeCliente: string;
    fechaIngreso: Date;
    fechaEstimadaEntrega: Date | null;
    fechaEntregaReal: Date | null;
    ultimaActualizacion: Date;
    requiereAprobacionCliente: boolean;
  };
}

const PUBLIC_TRACK_STATUS_MAP: Record<
  EstadoOrden,
  { pasoActual: 1 | 2 | 3 | 4 | 5; etiquetaEstado: string; mensajeCliente: string }
> = {
  EN_TALLER: {
    pasoActual: 1,
    etiquetaEstado: 'En revisión técnica',
    mensajeCliente: 'Recibimos tu vehículo en el taller y estamos realizando la revisión técnica.',
  },
  COTIZADO: {
    pasoActual: 2,
    etiquetaEstado: 'Presupuesto listo para aprobar',
    mensajeCliente:
      'Tu presupuesto ya está listo. Revisá el enlace que te enviamos por WhatsApp para aprobar los trabajos.',
  },
  APROBADO: {
    pasoActual: 3,
    etiquetaEstado: 'Presupuesto aprobado',
    mensajeCliente: 'Confirmaste los trabajos. Tu vehículo ingresa a reparación en boxes.',
  },
  EN_REPARACION: {
    pasoActual: 4,
    etiquetaEstado: 'En reparación',
    mensajeCliente: 'Nuestro equipo está trabajando actualmente en tu vehículo.',
  },
  LISTO: {
    pasoActual: 5,
    etiquetaEstado: 'Listo para retirar',
    mensajeCliente: '¡Tu vehículo está terminado! Podés coordinar el retiro con el taller por WhatsApp.',
  },
  ENTREGADO: {
    pasoActual: 5,
    etiquetaEstado: 'Entregado',
    mensajeCliente: 'Esta orden ya fue finalizada y entregada.',
  },
  CANCELADO: {
    pasoActual: 1,
    etiquetaEstado: 'Orden cancelada',
    mensajeCliente: 'Esta orden fue cancelada. Si tenés dudas, escribinos por WhatsApp.',
  },
};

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
  mecanico: {
    select: { id: true, nombre: true, rol: true },
  },
  motivos: {
    orderBy: { ordenVisual: 'asc' as const },
    include: { items: true },
  },
  evidencias: {
    orderBy: { createdAt: 'asc' as const },
  },
  firma: true,
  pagos: {
    orderBy: { fechaPago: 'desc' as const },
  },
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
          usuarioId: dto.usuarioId || usuarioId || null,
          estado: estadoInicial,
          kilometrajeIngreso: dto.kilometrajeIngreso,
          nivelCombustible: dto.nivelCombustible || '1/2',
          fechaEstimadaEntrega: dto.fechaEstimadaEntrega ? new Date(dto.fechaEstimadaEntrega) : null,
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
   * Seguimiento público por patente (Zero-Trust: sin PII, sin precios, sin hashToken).
   */
  async trackPublicByPatente(patenteRaw: string): Promise<PublicVehicleTrackResponse> {
    const clean = normalizePlateSearch(patenteRaw || '');
    if (clean.length < 5) {
      throw new BadRequestException('Ingresá una patente válida (ej. AA 123 BB o ABC 123).');
    }

    const candidates = normalizePlateCandidates(patenteRaw);
    const vehiculo = await this.prisma.vehiculo.findFirst({
      where: {
        OR: candidates.map((candidate) => ({
          patente: { equals: candidate, mode: 'insensitive' },
        })),
      },
      select: {
        patente: true,
        marca: true,
        modelo: true,
        anio: true,
        tipo: true,
        ordenes: {
          orderBy: { fechaIngreso: 'desc' },
          take: 5,
          select: {
            codigoOrden: true,
            estado: true,
            fechaIngreso: true,
            fechaEstimadaEntrega: true,
            fechaEntregaReal: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!vehiculo || vehiculo.ordenes.length === 0) {
      return { found: false };
    }

    // Priorizar la orden activa más reciente sobre entregadas o canceladas
    const ordenActiva =
      vehiculo.ordenes.find(
        (o) => o.estado !== EstadoOrden.ENTREGADO && o.estado !== EstadoOrden.CANCELADO,
      ) ?? vehiculo.ordenes[0];

    const statusMeta = PUBLIC_TRACK_STATUS_MAP[ordenActiva.estado];

    return {
      found: true,
      vehiculo: {
        patente: vehiculo.patente,
        marcaModelo: `${vehiculo.marca} ${vehiculo.modelo}`.trim(),
        anio: vehiculo.anio,
        tipo: vehiculo.tipo,
      },
      orden: {
        codigoOrden: ordenActiva.codigoOrden,
        estado: ordenActiva.estado,
        pasoActual: statusMeta.pasoActual,
        etiquetaEstado: statusMeta.etiquetaEstado,
        mensajeCliente: statusMeta.mensajeCliente,
        fechaIngreso: ordenActiva.fechaIngreso,
        fechaEstimadaEntrega: ordenActiva.fechaEstimadaEntrega,
        fechaEntregaReal: ordenActiva.fechaEntregaReal,
        ultimaActualizacion: ordenActiva.updatedAt,
        requiereAprobacionCliente: ordenActiva.estado === EstadoOrden.COTIZADO,
      },
    };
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
        telefonoWhatsApp: process.env.TALLER_WHATSAPP || '+5493804201750',
        direccion:
          process.env.TALLER_DIRECCION ||
          'Barrio Argentino, entre calle Cdad de San Rafael y Pcia de Formosa, La Rioja, Argentina',
      },
      orden: {
        id: orden.id,
        codigoOrden: orden.codigoOrden,
        hashToken: orden.hashToken,
        fechaIngreso: orden.fechaIngreso,
        fechaEstimadaEntrega: orden.fechaEstimadaEntrega,
        fechaEntregaReal: orden.fechaEntregaReal,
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

    if (orden.estado === EstadoOrden.EN_TALLER || orden.motivos.length === 0) {
      throw new BadRequestException('Esta orden todavía no tiene un presupuesto cargado para aprobar');
    }

    if (dto.decision === ClientDecisionEnum.NO) {
      return {
        success: true,
        codigoOrden: orden.codigoOrden,
        estado: EstadoOrden.COTIZADO,
        requiereRevision: true,
        totalAprobado: 0,
        totalCotizado: Number(orden.totalCotizado),
        fechaFirma: null,
        firmaUrl: null,
        esAprobacionTotal: false,
        motivosAprobadosCount: 0,
        motivosTotalCount: orden.motivos.length,
      };
    }

    const aprobadosIdsSet = new Set(dto.motivosAprobadosIds || []);
    if (aprobadosIdsSet.size === 0) {
      throw new BadRequestException('Debe seleccionar al menos un trabajo para aprobar el presupuesto');
    }

    const validMotivoIds = new Set(orden.motivos.map((m) => m.id));
    for (const id of aprobadosIdsSet) {
      if (!validMotivoIds.has(id)) {
        throw new ConflictException(
          'El presupuesto fue actualizado por el taller. Recargá la página para revisar los ítems vigentes antes de firmar.',
        );
      }
    }

    // 2. Subida de firma a Cloudinary / almacenamiento (FUERA de la transacción atómica)
    const firmaUrl = await this.mediaService.uploadSignatureImage(orden.codigoOrden, dto.firmaBase64);

    // 3. Transacción atómica en PostgreSQL para actualizar estados, snapshots y recálculos
    try {
      return await this.prisma.$transaction(async (tx) => {
        const firmaExistente = await tx.firmaCliente.findUnique({
          where: { ordenId: orden.id },
          select: { id: true },
        });
        if (firmaExistente) {
          throw new ConflictException('Esta orden ya fue certificada y firmada digitalmente');
        }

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

        const nuevoEstadoOrden = EstadoOrden.APROBADO;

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

        // Registrar la firma digital de conformidad y auditoría inmutable (solo headers del servidor)
        const firma = await tx.firmaCliente.create({
          data: {
            ordenId: orden.id,
            firmaUrl,
            fechaHora: new Date(),
            ipOrigen: clientIp || '127.0.0.1',
            userAgent: clientUserAgent || 'Desconocido',
            motivosAprobadosSnapshot: snapshotMotivos,
          },
        });

        const esAprobacionTotal = totalAprobado === totalCotizado;
        const aprobadosCount = snapshotMotivos.filter((m) => m.aprobado).length;

        return {
          success: true,
          codigoOrden: orden.codigoOrden,
          estado: nuevoEstadoOrden,
          requiereRevision: false,
          totalAprobado,
          totalCotizado,
          fechaFirma: firma.fechaHora,
          firmaUrl,
          esAprobacionTotal,
          motivosAprobadosCount: aprobadosCount,
          motivosTotalCount: snapshotMotivos.length,
        };
      });
    } catch (err) {
      await this.mediaService.deleteAssetByUrl?.(firmaUrl);
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Esta orden ya fue certificada y firmada digitalmente');
      }
      throw err;
    }
  }

  /**
   * Métricas y control mensual para el dashboard de Maxi (incluye comparativa MoM, tendencia 6 meses y cobros).
   * Usa límites de mes en hora oficial de Argentina (UTC-3).
   */
  async getMonthlyStats(year: number, month: number) {
    if (month < 1 || month > 12) {
      throw new BadRequestException('El mes debe estar comprendido entre 1 y 12');
    }

    const startDate = getArgentinaMonthStartUtc(year, month);
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    const endDate = getArgentinaMonthStartUtc(nextYear, nextMonth);

    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevStartDate = getArgentinaMonthStartUtc(prevYear, prevMonth);

    // Ventana de 6 meses para tendencia (incluye el mes consultado y los 5 anteriores) en UTC-3
    const trendStart = new Date(Date.UTC(year, month - 6, 1, ARGENTINA_UTC_OFFSET_HOURS, 0, 0));

    const ordenesDelMes = await this.prisma.ordenServicio.findMany({
      where: {
        fechaIngreso: {
          gte: startDate,
          lt: endDate,
        },
      },
      select: {
        estado: true,
        totalCotizado: true,
        totalAprobado: true,
        fechaIngreso: true,
        fechaEntregaReal: true,
        vehiculo: {
          select: { tipo: true },
        },
        motivos: {
          where: { estado: EstadoMotivo.APROBADO },
          select: {
            estado: true,
            items: {
              select: { tipo: true, subtotal: true },
            },
          },
        },
        pagos: {
          select: { monto: true },
        },
      },
    });

    const [ordenesPrevMes, ordenes6Meses, pagosDelMes, pagosPrevMes, pagos6Meses] = await Promise.all([
      this.prisma.ordenServicio.findMany({
        where: {
          fechaIngreso: { gte: prevStartDate, lt: startDate },
          estado: { not: EstadoOrden.CANCELADO },
        },
        select: { totalAprobado: true },
      }),
      this.prisma.ordenServicio.findMany({
        where: {
          fechaIngreso: { gte: trendStart, lt: endDate },
          estado: { not: EstadoOrden.CANCELADO },
        },
        select: { fechaIngreso: true, totalAprobado: true },
      }),
      this.prisma.pagoOrden
        ? this.prisma.pagoOrden.findMany({
            where: {
              fechaPago: { gte: startDate, lt: endDate },
              orden: { estado: { not: EstadoOrden.CANCELADO } },
            },
            select: { monto: true, metodo: true, esSena: true, fechaPago: true },
          })
        : Promise.resolve([]),
      this.prisma.pagoOrden
        ? this.prisma.pagoOrden.findMany({
            where: {
              fechaPago: { gte: prevStartDate, lt: startDate },
              orden: { estado: { not: EstadoOrden.CANCELADO } },
            },
            select: { monto: true },
          })
        : Promise.resolve([]),
      this.prisma.pagoOrden
        ? this.prisma.pagoOrden.findMany({
            where: {
              fechaPago: { gte: trendStart, lt: endDate },
              orden: { estado: { not: EstadoOrden.CANCELADO } },
            },
            select: { monto: true, fechaPago: true },
          })
        : Promise.resolve([]),
    ]);

    const ordenesValidas = ordenesDelMes.filter((o) => o.estado !== EstadoOrden.CANCELADO);
    const totalVehiculosIngresados = ordenesValidas.length;

    const WIP_ESTADOS = new Set<EstadoOrden>([
      EstadoOrden.EN_TALLER,
      EstadoOrden.COTIZADO,
      EstadoOrden.APROBADO,
      EstadoOrden.EN_REPARACION,
      EstadoOrden.LISTO,
    ]);
    const vehiculosEnTallerActivos = ordenesValidas.filter((o) => WIP_ESTADOS.has(o.estado)).length;
    const vehiculosEntregados = ordenesValidas.filter((o) => o.estado === EstadoOrden.ENTREGADO).length;

    const desgloseVehiculos = {
      AUTO: 0,
      MOTO: 0,
      CAMIONETA: 0,
      UTILITARIO: 0,
    };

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
    let saldoPendienteMes = 0;
    let manoDeObraAprobada = 0;
    let repuestosAprobados = 0;
    let ordenesAprobadasCount = 0;
    let sumaEstadiaHoras = 0;
    let entregadasConFechaCount = 0;

    for (const orden of ordenesDelMes) {
      desgloseEstados[orden.estado] = (desgloseEstados[orden.estado] || 0) + 1;
      if (orden.estado === EstadoOrden.CANCELADO) continue;

      desgloseVehiculos[orden.vehiculo.tipo] = (desgloseVehiculos[orden.vehiculo.tipo] || 0) + 1;
      const cot = Number(orden.totalCotizado);
      const apr = Number(orden.totalAprobado);
      montoCotizadoMes += cot;
      montoAprobadoMes += apr;
      if (apr > 0 || APPROVED_POST_STATES.has(orden.estado)) {
        ordenesAprobadasCount += 1;
      }

      const objetivo = apr > 0 ? apr : cot;
      const cobradoOrden = (orden.pagos || []).reduce((acc, p) => acc + Number(p.monto), 0);
      saldoPendienteMes += Math.max(0, objetivo - cobradoOrden);

      if (orden.estado === EstadoOrden.ENTREGADO && orden.fechaEntregaReal && orden.fechaIngreso) {
        const diffMs = new Date(orden.fechaEntregaReal).getTime() - new Date(orden.fechaIngreso).getTime();
        if (diffMs >= 0) {
          sumaEstadiaHoras += diffMs / (1000 * 60 * 60);
          entregadasConFechaCount += 1;
        }
      }

      for (const m of orden.motivos || []) {
        if (m.estado !== EstadoMotivo.APROBADO) continue;
        for (const it of m.items || []) {
          if (it.tipo === TipoItem.MANO_DE_OBRA) {
            manoDeObraAprobada += Number(it.subtotal);
          } else {
            repuestosAprobados += Number(it.subtotal);
          }
        }
      }
    }

    const pagosValidosMes = pagosDelMes || [];
    const totalCobradoMes = pagosValidosMes.reduce((acc, p) => acc + Number(p.monto), 0);
    const cantidadCobrosMes = pagosValidosMes.length;
    const totalSenasMes = pagosValidosMes.reduce(
      (acc, p) => (p.esSena ? acc + Number(p.monto) : acc),
      0,
    );

    const cobrosPorMetodoMap = new Map<MetodoPago, { total: number; cantidad: number }>();
    for (const pago of pagosValidosMes) {
      if (!pago.metodo) continue;
      const current = cobrosPorMetodoMap.get(pago.metodo) || { total: 0, cantidad: 0 };
      current.total += Number(pago.monto);
      current.cantidad += 1;
      cobrosPorMetodoMap.set(pago.metodo, current);
    }

    const cobrosPorMetodo = Array.from(cobrosPorMetodoMap.entries())
      .filter(([, data]) => data.cantidad > 0)
      .map(([metodo, data]) => ({
        metodo,
        total: roundCurrency(data.total),
        cantidad: data.cantidad,
      }))
      .sort((a, b) => b.total - a.total || b.cantidad - a.cantidad);

    const ticketPromedioAprobado =
      ordenesAprobadasCount > 0 ? roundCurrency(montoAprobadoMes / ordenesAprobadasCount) : 0;
    const tasaAprobacionPorcentaje =
      montoCotizadoMes > 0 ? Math.round((montoAprobadoMes / montoCotizadoMes) * 100) : 0;
    const tiempoPromedioEstadiaHoras =
      entregadasConFechaCount > 0 ? Math.round((sumaEstadiaHoras / entregadasConFechaCount) * 10) / 10 : 0;

    // Comparativa mes anterior
    const prevIngresados = (ordenesPrevMes || []).length;
    const prevAprobado = (ordenesPrevMes || []).reduce((acc, o) => acc + Number(o.totalAprobado), 0);
    const prevCobrado = (pagosPrevMes || []).reduce((acc, p) => acc + Number(p.monto), 0);
    const totalIngresadosDeltaPct = calcDeltaPct(totalVehiculosIngresados, prevIngresados);
    const montoAprobadoDeltaPct = calcDeltaPct(montoAprobadoMes, prevAprobado);
    const totalCobradoDeltaPct = calcDeltaPct(totalCobradoMes, prevCobrado);

    // Tendencia últimos 6 meses (agrupada por hora de Argentina UTC-3)
    const monthLabels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const buckets = new Map<
      string,
      {
        anio: number;
        mes: number;
        label: string;
        ingresados: number;
        montoAprobado: number;
        totalCobrado: number;
      }
    >();
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(Date.UTC(year, month - 1 - offset, 1));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const key = `${y}-${m}`;
      buckets.set(key, {
        anio: y,
        mes: m,
        label: `${monthLabels[m - 1]} ${String(y).slice(-2)}`,
        ingresados: 0,
        montoAprobado: 0,
        totalCobrado: 0,
      });
    }
    for (const o of ordenes6Meses || []) {
      const key = getArgentinaYearMonthKey(o.fechaIngreso);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.ingresados += 1;
        bucket.montoAprobado += Number(o.totalAprobado);
      }
    }
    for (const p of pagos6Meses || []) {
      const key = getArgentinaYearMonthKey(p.fechaPago);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.totalCobrado += Number(p.monto);
      }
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
        montoCotizadoTotal: roundCurrency(montoCotizadoMes),
        montoAprobadoTotal: roundCurrency(montoAprobadoMes),
        totalCobradoMes: roundCurrency(totalCobradoMes),
        cantidadCobrosMes,
        totalSenasMes: roundCurrency(totalSenasMes),
        saldoPendienteMes: roundCurrency(saldoPendienteMes),
        ticketPromedioAprobado,
        tasaAprobacionPorcentaje,
        tiempoPromedioEstadiaHoras,
      },
      desglosePorVehiculo: desgloseVehiculos,
      desglosePorEstado: desgloseEstados,
      desglosePorTipoItem: {
        manoDeObraAprobada: roundCurrency(manoDeObraAprobada),
        repuestosAprobados: roundCurrency(repuestosAprobados),
      },
      cobrosPorMetodo,
      comparativaMesAnterior: {
        totalIngresadosDeltaPct,
        montoAprobadoDeltaPct,
        totalCobradoDeltaPct,
      },
      tendencia6Meses: Array.from(buckets.values()).map((b) => ({
        ...b,
        montoAprobado: roundCurrency(b.montoAprobado),
        totalCobrado: roundCurrency(b.totalCobrado),
      })),
    };
  }

  /**
   * Exporta las órdenes de un mes a CSV sanitizado contra CSV-injection.
   */
  async exportMonthlyCsv(year: number, month: number): Promise<string> {
    if (month < 1 || month > 12) {
      throw new BadRequestException('El mes debe estar comprendido entre 1 y 12');
    }
    const startDate = getArgentinaMonthStartUtc(year, month);
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    const endDate = getArgentinaMonthStartUtc(nextYear, nextMonth);

    const orders = await this.prisma.ordenServicio.findMany({
      where: { fechaIngreso: { gte: startDate, lt: endDate } },
      orderBy: { fechaIngreso: 'asc' },
      include: {
        vehiculo: true,
        cliente: true,
        pagos: true,
      },
    });

    const escapeCsv = (val: unknown): string => {
      const str = String(val ?? '');
      const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };

    const header = [
      'Codigo',
      'FechaIngreso',
      'Patente',
      'Vehiculo',
      'Tipo',
      'Cliente',
      'Estado',
      'TotalCotizado',
      'TotalAprobado',
      'TotalCobrado',
      'FechaEntregaReal',
    ].join(',');

    const rows = orders.map((o) => {
      const cobrado = (o.pagos || []).reduce((acc, p) => acc + Number(p.monto), 0);
      return [
        escapeCsv(o.codigoOrden),
        escapeCsv(o.fechaIngreso.toISOString().slice(0, 10)),
        escapeCsv(o.vehiculo?.patente),
        escapeCsv(`${o.vehiculo?.marca || ''} ${o.vehiculo?.modelo || ''}`.trim()),
        escapeCsv(o.vehiculo?.tipo),
        escapeCsv(o.cliente?.nombre),
        escapeCsv(o.estado),
        Number(o.totalCotizado),
        Number(o.totalAprobado),
        cobrado,
        escapeCsv(o.fechaEntregaReal ? o.fechaEntregaReal.toISOString().slice(0, 10) : ''),
      ].join(',');
    });

    return [header, ...rows].join('\n');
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
          select: { id: true, nombre: true, email: true, rol: true },
        },
        motivos: {
          orderBy: { ordenVisual: 'asc' },
          include: { items: true },
        },
        evidencias: {
          orderBy: { createdAt: 'asc' },
        },
        firma: true,
        pagos: {
          orderBy: { fechaPago: 'desc' },
        },
      },
    });

    if (!orden) throw new NotFoundException('Orden no encontrada');
    return orden;
  }

  /**
   * Lista órdenes de servicio para el panel del taller (modo simple o paginado con búsqueda).
   */
  async listOrders(estado?: EstadoOrden) {
    return this.prisma.ordenServicio.findMany({
      where: estado ? { estado } : undefined,
      orderBy: { fechaIngreso: 'desc' },
      include: ORDER_CARD_INCLUDE,
      take: 100,
    });
  }

  async listOrdersPaged(params: {
    estado?: EstadoOrden;
    q?: string;
    usuarioId?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 40));
    const skip = (page - 1) * limit;
    const cleanQ = params.q?.trim();
    const plateQ = cleanQ ? normalizePlateSearch(cleanQ) : '';

    const where: Prisma.OrdenServicioWhereInput = {
      ...(params.estado ? { estado: params.estado } : {}),
      ...(params.usuarioId ? { usuarioId: params.usuarioId } : {}),
      ...(cleanQ
        ? {
            OR: [
              { codigoOrden: { contains: cleanQ, mode: 'insensitive' } },
              { vehiculo: { patente: { contains: cleanQ, mode: 'insensitive' } } },
              ...(plateQ
                ? [{ vehiculo: { patente: { contains: plateQ, mode: 'insensitive' as const } } }]
                : []),
              { vehiculo: { marca: { contains: cleanQ, mode: 'insensitive' } } },
              { vehiculo: { modelo: { contains: cleanQ, mode: 'insensitive' } } },
              { cliente: { nombre: { contains: cleanQ, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.ordenServicio.findMany({
        where,
        orderBy: { fechaIngreso: 'desc' },
        include: ORDER_CARD_INCLUDE,
        skip,
        take: limit,
      }),
      this.prisma.ordenServicio.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /**
   * Feed ligero de firmas recientes para notificaciones en vivo del dashboard.
   */
  async getRecentActivity(since?: string) {
    const sinceDate = since ? new Date(since) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const validDate = Number.isNaN(sinceDate.getTime())
      ? new Date(Date.now() - 24 * 60 * 60 * 1000)
      : sinceDate;

    const firmas = await this.prisma.firmaCliente.findMany({
      where: { fechaHora: { gte: validDate } },
      orderBy: { fechaHora: 'desc' },
      take: 15,
      include: {
        orden: {
          select: {
            id: true,
            codigoOrden: true,
            totalAprobado: true,
            vehiculo: { select: { patente: true, marca: true, modelo: true } },
            cliente: { select: { nombre: true } },
          },
        },
      },
    });

    return firmas.map((f) => ({
      id: f.id,
      ordenId: f.ordenId,
      fechaHora: f.fechaHora,
      codigoOrden: f.orden.codigoOrden,
      patente: f.orden.vehiculo.patente,
      vehiculo: `${f.orden.vehiculo.marca} ${f.orden.vehiculo.modelo}`.trim(),
      clienteNombre: f.orden.cliente.nombre,
      totalAprobado: Number(f.orden.totalAprobado),
    }));
  }

  /**
   * Registra un cobro o seña asociado a una orden de servicio.
   */
  async addOrderPayment(orderId: string, dto: CreateOrderPaymentDto, userId?: string) {
    const orden = await this.prisma.ordenServicio.findUnique({ where: { id: orderId } });
    if (!orden) throw new NotFoundException('Orden no encontrada');
    if (orden.estado === EstadoOrden.CANCELADO) {
      throw new ConflictException('No se pueden registrar pagos en una orden cancelada');
    }

    await this.prisma.pagoOrden.create({
      data: {
        ordenId: orderId,
        monto: dto.monto,
        metodo: dto.metodo,
        esSena: Boolean(dto.esSena),
        nota: dto.nota?.trim() || null,
        registradoPorId: userId || null,
      },
    });

    return this.getOrderById(orderId);
  }

  /**
   * Elimina un cobro/seña registrado por error.
   */
  async deleteOrderPayment(orderId: string, paymentId: string) {
    const payment = await this.prisma.pagoOrden.findFirst({
      where: { id: paymentId, ordenId: orderId },
    });
    if (!payment) throw new NotFoundException('Pago no encontrado en esta orden');

    await this.prisma.pagoOrden.delete({ where: { id: paymentId } });
    return this.getOrderById(orderId);
  }

  /**
   * Actualiza el estado de un motivo (APROBADO o RECHAZADO) incluso post-firma sin alterar el registro inmutable FirmaCliente.
   */
  async updateMotivoEstado(orderId: string, motivoId: string, dto: UpdateMotivoEstadoDto) {
    if (dto.estado !== EstadoMotivo.APROBADO && dto.estado !== EstadoMotivo.RECHAZADO) {
      throw new BadRequestException('El estado del trabajo debe ser APROBADO o RECHAZADO');
    }

    await this.prisma.$transaction(async (tx) => {
      const orden = await tx.ordenServicio.findUnique({
        where: { id: orderId },
        include: {
          motivos: {
            orderBy: { ordenVisual: 'asc' },
            include: { items: true },
          },
        },
      });

      if (!orden) {
        throw new NotFoundException('Orden no encontrada');
      }

      if (orden.estado === EstadoOrden.CANCELADO) {
        throw new ConflictException('No se pueden modificar trabajos de una orden cancelada');
      }

      const motivoExistente = orden.motivos.find((m) => m.id === motivoId);
      if (!motivoExistente) {
        throw new NotFoundException('Trabajo no encontrado en esta orden');
      }

      await tx.motivoIngreso.update({
        where: { id: motivoId },
        data: { estado: dto.estado },
      });

      const motivosParaCalculo = orden.motivos.map((m) => ({
        estado: m.id === motivoId ? dto.estado : m.estado,
        items: m.items.map((it) => ({ subtotal: Number(it.subtotal) })),
      }));

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivosParaCalculo);
      const shouldPromoteToApproved =
        orden.estado === EstadoOrden.COTIZADO && totalAprobado > 0;

      await tx.ordenServicio.update({
        where: { id: orderId },
        data: {
          totalCotizado,
          totalAprobado,
          ...(shouldPromoteToApproved ? { estado: EstadoOrden.APROBADO } : {}),
        },
      });
    });

    return this.getOrderById(orderId);
  }

  /**
   * Agrega un trabajo adicional aprobado (post-firma o en curso) preservando la firma original intacta.
   */
  async addAdditionalMotivo(orderId: string, dto: AddAdditionalMotivoDto) {
    const tituloLimpio = (dto.titulo || '').trim();
    if (tituloLimpio.length < 2) {
      throw new BadRequestException('El título del trabajo debe tener al menos 2 caracteres');
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Debés agregar al menos un ítem al trabajo adicional');
    }

    await this.prisma.$transaction(async (tx) => {
      const orden = await tx.ordenServicio.findUnique({
        where: { id: orderId },
        include: {
          motivos: {
            orderBy: { ordenVisual: 'asc' },
            include: { items: true },
          },
        },
      });

      if (!orden) {
        throw new NotFoundException('Orden no encontrada');
      }

      if (orden.estado === EstadoOrden.CANCELADO) {
        throw new ConflictException('No se pueden agregar trabajos a una orden cancelada');
      }

      const nextOrdenVisual =
        orden.motivos.reduce((max, m) => Math.max(max, m.ordenVisual ?? 0), 0) + 1;
      const itemsCalculados = dto.items.map((item) => calculateItemFinancials(item));

      await tx.motivoIngreso.create({
        data: {
          ordenId: orderId,
          titulo: tituloLimpio,
          diagnostico: (dto.diagnostico || '').trim(),
          estado: EstadoMotivo.APROBADO,
          ordenVisual: nextOrdenVisual,
          items: {
            create: itemsCalculados.map((it) => ({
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
        },
      });

      const motivosParaCalculo = [
        ...orden.motivos.map((m) => ({
          estado: m.estado,
          items: m.items.map((it) => ({ subtotal: Number(it.subtotal) })),
        })),
        {
          estado: EstadoMotivo.APROBADO,
          items: itemsCalculados.map((it) => ({ subtotal: Number(it.subtotal) })),
        },
      ];

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivosParaCalculo);
      const shouldPromoteToApproved =
        orden.estado === EstadoOrden.COTIZADO && totalAprobado > 0;

      await tx.ordenServicio.update({
        where: { id: orderId },
        data: {
          totalCotizado,
          totalAprobado,
          ...(shouldPromoteToApproved ? { estado: EstadoOrden.APROBADO } : {}),
        },
      });
    });

    return this.getOrderById(orderId);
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

    if (orden.estado === EstadoOrden.CANCELADO && dto.estado !== EstadoOrden.CANCELADO) {
      throw new BadRequestException('No se puede reactivar una orden cancelada');
    }

    if (dto.estado === EstadoOrden.CANCELADO && orden.estado === EstadoOrden.ENTREGADO) {
      throw new BadRequestException('No se puede cancelar una orden que ya fue entregada');
    }

    if (
      (dto.estado === EstadoOrden.EN_REPARACION ||
        dto.estado === EstadoOrden.LISTO ||
        dto.estado === EstadoOrden.ENTREGADO) &&
      !APPROVED_POST_STATES.has(orden.estado)
    ) {
      throw new BadRequestException('La orden debe estar aprobada antes de pasar a reparación o entrega');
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
          ...(dto.fechaEstimadaEntrega !== undefined && {
            fechaEstimadaEntrega: dto.fechaEstimadaEntrega
              ? new Date(dto.fechaEstimadaEntrega)
              : null,
          }),
          ...(dto.usuarioId !== undefined && {
            usuarioId: dto.usuarioId || null,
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
