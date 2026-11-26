import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { AssignTitularDto } from './dto/assign-titular.dto';
import { formatStandardPlate, generateSinPatenteCode, normalizePlateSearch } from './utils/plate-normalizer';

@Injectable()
export class FicheroService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Buscador unificado e instantáneo para el mostrador de Maxi.
   * Busca simultáneamente por patente normalizada, nombre o teléfono del cliente.
   */
  async buscar(termino: string) {
    if (!termino || termino.trim().length === 0) {
      return { vehiculos: [], clientes: [] };
    }

    const limpio = termino.trim();
    const plateQuery = normalizePlateSearch(limpio);
    const formattedPlate = formatStandardPlate(limpio);

    // 1. Buscar vehículos que coincidan por patente (con o sin espacios), marca o modelo
    const vehiculos = await this.prisma.vehiculo.findMany({
      where: {
        OR: [
          { patente: { contains: limpio, mode: 'insensitive' } },
          { patente: { contains: plateQuery, mode: 'insensitive' } },
          { patente: { contains: formattedPlate, mode: 'insensitive' } },
          { marca: { contains: limpio, mode: 'insensitive' } },
          { modelo: { contains: limpio, mode: 'insensitive' } },
        ],
      },
      include: {
        titulares: {
          where: { esActual: true },
          include: { cliente: true },
          take: 1,
        },
        _count: {
          select: { ordenes: true },
        },
      },
      take: 10,
    });

    // 2. Buscar clientes por nombre o teléfono
    const clientes = await this.prisma.cliente.findMany({
      where: {
        OR: [
          { nombre: { contains: limpio, mode: 'insensitive' } },
          { telefono: { contains: limpio, mode: 'insensitive' } },
        ],
      },
      include: {
        vehiculosHistoricos: {
          where: { esActual: true },
          include: { vehiculo: true },
        },
      },
      take: 10,
    });

    return {
      vehiculos: vehiculos.map((v) => ({
        id: v.id,
        patente: v.patente,
        marcaModelo: `${v.marca} ${v.modelo}`,
        anio: v.anio,
        tipo: v.tipo,
        kilometrajeActual: v.kilometrajeActual,
        titularActual: v.titulares[0]?.cliente ?? null,
        cantidadOrdenes: v._count.ordenes,
      })),
      clientes: clientes.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        telefono: c.telefono,
        email: c.email,
        localidad: c.localidad,
        vehiculosActivos: c.vehiculosHistoricos.map((vh) => vh.vehiculo.patente),
      })),
    };
  }

  /**
   * Obtiene la ficha técnica completa de un auto/moto por su patente,
   * incluyendo su titular actual y el historial completo de visitas.
   */
  async getVehicleByPlate(patenteRaw: string) {
    const formatted = formatStandardPlate(patenteRaw);
    const searchClean = normalizePlateSearch(patenteRaw);

    const vehicle = await this.prisma.vehiculo.findFirst({
      where: {
        OR: [
          { patente: formatted },
          { patente: { contains: searchClean, mode: 'insensitive' } },
        ],
      },
      include: {
        titulares: {
          where: { esActual: true },
          include: { cliente: true },
          take: 1,
        },
        ordenes: {
          orderBy: { fechaIngreso: 'desc' },
          select: {
            id: true,
            codigoOrden: true,
            estado: true,
            fechaIngreso: true,
            fechaEntregaReal: true,
            kilometrajeIngreso: true,
            totalCotizado: true,
            totalAprobado: true,
            hashToken: true,
          },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException(`No se encontró ningún vehículo con la patente "${patenteRaw}"`);
    }

    return {
      ...vehicle,
      titularActual: vehicle.titulares[0]?.cliente ?? null,
    };
  }

  /**
   * Registra un nuevo vehículo en el taller con blindaje de patente única.
   */
  async createVehicle(dto: CreateVehicleDto) {
    let finalPatente: string;

    if (dto.sinPatenteEnTramite || !dto.patente || dto.patente.trim().length === 0) {
      finalPatente = generateSinPatenteCode();
    } else {
      finalPatente = formatStandardPlate(dto.patente);

      // Verificar si la patente ya existe
      const existing = await this.prisma.vehiculo.findUnique({
        where: { patente: finalPatente },
      });
      if (existing) {
        throw new ConflictException(`Ya existe un vehículo registrado con la patente "${finalPatente}"`);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehiculo.create({
        data: {
          patente: finalPatente,
          sinPatenteEnTramite: dto.sinPatenteEnTramite || false,
          marca: dto.marca,
          modelo: dto.modelo,
          anio: dto.anio,
          tipo: dto.tipo,
          combustible: dto.combustible,
          vin: dto.vin,
          color: dto.color,
          kilometrajeActual: dto.kilometrajeActual || 0,
        },
      });

      // Si se especificó clienteId, vincularlo como titular actual
      if (dto.clienteId) {
        const clienteExists = await tx.cliente.findUnique({ where: { id: dto.clienteId } });
        if (!clienteExists) {
          throw new BadRequestException(`El cliente con ID "${dto.clienteId}" no existe`);
        }

        await tx.vehiculoTitular.create({
          data: {
            vehiculoId: vehicle.id,
            clienteId: dto.clienteId,
            esActual: true,
          },
        });
      }

      return vehicle;
    });
  }

  /**
   * Crea un cliente nuevo en el fichero.
   */
  async createClient(dto: CreateClientDto) {
    return this.prisma.cliente.create({
      data: {
        nombre: dto.nombre,
        telefono: dto.telefono,
        email: dto.email,
        localidad: dto.localidad || 'La Rioja',
        direccion: dto.direccion,
        notas: dto.notas,
      },
    });
  }

  /**
   * Lista clientes con paginación y filtro opcional.
   */
  async listClients(search?: string) {
    return this.prisma.cliente.findMany({
      where: search
        ? {
            OR: [
              { nombre: { contains: search, mode: 'insensitive' } },
              { telefono: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { nombre: 'asc' },
      take: 50,
    });
  }

  /**
   * Asigna o transfiere la titularidad de un auto a un cliente,
   * preservando el historial completo de titularidades anteriores.
   */
  async assignTitular(dto: AssignTitularDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Validar que el vehículo y cliente existan
      const vehicle = await tx.vehiculo.findUnique({ where: { id: dto.vehiculoId } });
      if (!vehicle) throw new NotFoundException('Vehículo no encontrado');

      const client = await tx.cliente.findUnique({ where: { id: dto.clienteId } });
      if (!client) throw new NotFoundException('Cliente no encontrado');

      // 2. Desactivar titularidades vigentes anteriores
      await tx.vehiculoTitular.updateMany({
        where: { vehiculoId: dto.vehiculoId, esActual: true },
        data: { esActual: false, hastaFecha: new Date() },
      });

      // 3. Crear nueva titularidad activa
      return tx.vehiculoTitular.create({
        data: {
          vehiculoId: dto.vehiculoId,
          clienteId: dto.clienteId,
          esActual: true,
        },
        include: { cliente: true, vehiculo: true },
      });
    });
  }
}
