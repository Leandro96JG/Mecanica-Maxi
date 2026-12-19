import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CategoriaTrabajo, EtapaFotoTrabajo, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import {
  CreateTrabajoDto,
  ListTrabajosAdminQueryDto,
  ListTrabajosPublicQueryDto,
  UpdateTrabajoDto,
} from './dto/trabajos.dto';

export const MAX_FOTOS_POR_TRABAJO = 6;

export const PUBLIC_TRABAJO_SELECT = {
  id: true,
  titulo: true,
  descripcion: true,
  vehiculo: true,
  categoria: true,
  destacado: true,
  createdAt: true,
  fotos: {
    orderBy: [
      { esPortada: 'desc' as const },
      { ordenVisual: 'asc' as const },
      { createdAt: 'asc' as const },
    ],
    select: {
      id: true,
      url: true,
      etiqueta: true,
      esPortada: true,
      ordenVisual: true,
    },
  },
} satisfies Prisma.TrabajoRealizadoSelect;

export const ADMIN_TRABAJO_SELECT = {
  id: true,
  titulo: true,
  descripcion: true,
  vehiculo: true,
  categoria: true,
  publicado: true,
  destacado: true,
  ordenId: true,
  creadoPorId: true,
  createdAt: true,
  updatedAt: true,
  orden: {
    select: {
      id: true,
      codigoOrden: true,
    },
  },
  creadoPor: {
    select: {
      id: true,
      nombre: true,
    },
  },
  fotos: {
    orderBy: [
      { esPortada: 'desc' as const },
      { ordenVisual: 'asc' as const },
      { createdAt: 'asc' as const },
    ],
    select: {
      id: true,
      url: true,
      publicId: true,
      evidenciaFotoId: true,
      etiqueta: true,
      esPortada: true,
      ordenVisual: true,
      createdAt: true,
    },
  },
} satisfies Prisma.TrabajoRealizadoSelect;

@Injectable()
export class TrabajosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  async findPublic(query: ListTrabajosPublicQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(24, Math.max(1, query.limit ?? 12));
    const search = query.q?.trim();

    const where: Prisma.TrabajoRealizadoWhereInput = {
      publicado: true,
      fotos: { some: {} },
    };

    if (query.categoria) {
      where.categoria = query.categoria;
    }

    if (search) {
      where.OR = [
        { titulo: { contains: search, mode: 'insensitive' } },
        { vehiculo: { contains: search, mode: 'insensitive' } },
        { descripcion: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.trabajoRealizado.findMany({
        where,
        select: PUBLIC_TRABAJO_SELECT,
        orderBy: [{ destacado: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.trabajoRealizado.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findPublicById(id: string) {
    const trabajo = await this.prisma.trabajoRealizado.findFirst({
      where: {
        id,
        publicado: true,
        fotos: { some: {} },
      },
      select: PUBLIC_TRABAJO_SELECT,
    });

    if (!trabajo) {
      throw new NotFoundException('Trabajo no encontrado');
    }

    return trabajo;
  }

  async findAdmin(query: ListTrabajosAdminQueryDto) {
    const limit = Math.min(200, Math.max(1, query.limit ?? 100));
    const search = query.q?.trim();
    const where: Prisma.TrabajoRealizadoWhereInput = {};

    if (query.estado === 'publicados') {
      where.publicado = true;
    } else if (query.estado === 'ocultos') {
      where.publicado = false;
    }

    if (query.categoria) {
      where.categoria = query.categoria;
    }

    if (search) {
      where.OR = [
        { titulo: { contains: search, mode: 'insensitive' } },
        { vehiculo: { contains: search, mode: 'insensitive' } },
        { descripcion: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.trabajoRealizado.findMany({
      where,
      select: ADMIN_TRABAJO_SELECT,
      orderBy: [{ destacado: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
  }

  async create(dto: CreateTrabajoDto, userId?: string) {
    const titulo = dto.titulo.trim();
    if (titulo.length < 3) {
      throw new BadRequestException('El título debe tener al menos 3 caracteres.');
    }

    const descripcion = this.normalizeOptionalText(dto.descripcion);
    const vehiculo = this.normalizeOptionalText(dto.vehiculo);

    if (dto.ordenId) {
      const orden = await this.prisma.ordenServicio.findUnique({
        where: { id: dto.ordenId },
        select: { id: true },
      });
      if (!orden) {
        throw new NotFoundException('Orden de servicio no encontrada');
      }
    }

    const evidenciasInput = dto.evidencias ?? [];
    if (evidenciasInput.length > MAX_FOTOS_POR_TRABAJO) {
      throw new BadRequestException(
        `Podés incluir como máximo ${MAX_FOTOS_POR_TRABAJO} fotos por trabajo.`,
      );
    }

    if (evidenciasInput.length > 0 && !dto.ordenId) {
      throw new BadRequestException(
        'Debés indicar la orden de origen para reutilizar sus fotos.',
      );
    }

    const fotosToCreate: Prisma.TrabajoFotoCreateWithoutTrabajoInput[] = [];

    if (evidenciasInput.length > 0 && dto.ordenId) {
      const uniqueIds = Array.from(
        new Set(evidenciasInput.map((item) => item.evidenciaFotoId)),
      );
      if (uniqueIds.length !== evidenciasInput.length) {
        throw new BadRequestException('No se pueden repetir fotos de evidencia.');
      }

      const dbEvidencias = await this.prisma.evidenciaFoto.findMany({
        where: {
          id: { in: uniqueIds },
          ordenId: dto.ordenId,
        },
        select: {
          id: true,
          url: true,
        },
      });

      if (dbEvidencias.length !== uniqueIds.length) {
        throw new BadRequestException(
          'Una o más fotos seleccionadas no pertenecen a la orden indicada.',
        );
      }

      const evidenciaById = new Map(dbEvidencias.map((ev) => [ev.id, ev]));
      const explicitCoverIndex = evidenciasInput.findIndex((item) => item.esPortada === true);
      const coverIndex = explicitCoverIndex >= 0 ? explicitCoverIndex : 0;

      evidenciasInput.forEach((item, index) => {
        const ev = evidenciaById.get(item.evidenciaFotoId);
        if (!ev) return;
        fotosToCreate.push({
          url: ev.url,
          publicId: null,
          evidenciaFoto: { connect: { id: ev.id } },
          etiqueta: item.etiqueta ?? null,
          esPortada: index === coverIndex,
          ordenVisual: index,
        });
      });
    }

    return this.prisma.trabajoRealizado.create({
      data: {
        titulo,
        descripcion,
        vehiculo,
        categoria: dto.categoria ?? CategoriaTrabajo.MECANICA_GENERAL,
        publicado: dto.publicado ?? true,
        destacado: dto.destacado ?? false,
        ordenId: dto.ordenId ?? null,
        creadoPorId: userId ?? null,
        ...(fotosToCreate.length > 0 ? { fotos: { create: fotosToCreate } } : {}),
      },
      select: ADMIN_TRABAJO_SELECT,
    });
  }

  async uploadPhoto(
    trabajoId: string,
    file: Express.Multer.File,
    options: { etiqueta?: EtapaFotoTrabajo; esPortada?: boolean } = {},
  ) {
    const trabajo = await this.prisma.trabajoRealizado.findUnique({
      where: { id: trabajoId },
      select: {
        id: true,
        _count: { select: { fotos: true } },
      },
    });

    if (!trabajo) {
      throw new NotFoundException('Trabajo no encontrado');
    }

    const existingCount = trabajo._count.fotos;
    if (existingCount >= MAX_FOTOS_POR_TRABAJO) {
      throw new BadRequestException(
        `Este trabajo ya alcanzó el límite máximo de ${MAX_FOTOS_POR_TRABAJO} fotos.`,
      );
    }

    const folder = `mecanica-gordillo/trabajos/${trabajoId}`;
    const uploaded = await this.mediaService.uploadImageBuffer(
      file.buffer,
      folder,
      file.mimetype,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        const currentCount = await tx.trabajoFoto.count({
          where: { trabajoId },
        });

        if (currentCount >= MAX_FOTOS_POR_TRABAJO) {
          throw new BadRequestException(
            `Este trabajo ya alcanzó el límite máximo de ${MAX_FOTOS_POR_TRABAJO} fotos.`,
          );
        }

        const shouldBeCover = currentCount === 0 || options.esPortada === true;

        if (shouldBeCover && currentCount > 0) {
          await tx.trabajoFoto.updateMany({
            where: { trabajoId },
            data: { esPortada: false },
          });
        }

        return tx.trabajoFoto.create({
          data: {
            trabajoId,
            url: uploaded.url,
            publicId: uploaded.publicId,
            evidenciaFotoId: null,
            etiqueta: options.etiqueta ?? null,
            esPortada: shouldBeCover,
            ordenVisual: currentCount,
          },
          select: {
            id: true,
            url: true,
            publicId: true,
            evidenciaFotoId: true,
            etiqueta: true,
            esPortada: true,
            ordenVisual: true,
            createdAt: true,
          },
        });
      });
    } catch (err) {
      await this.mediaService.destroyAsset(uploaded.publicId);
      throw err;
    }
  }

  async update(id: string, dto: UpdateTrabajoDto) {
    const existing = await this.prisma.trabajoRealizado.findUnique({
      where: { id },
      select: {
        id: true,
        fotos: {
          select: { id: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Trabajo no encontrado');
    }

    const data: Prisma.TrabajoRealizadoUpdateInput = {};
    if (dto.titulo !== undefined) {
      const trimmed = dto.titulo.trim();
      if (trimmed.length < 3) {
        throw new BadRequestException('El título debe tener al menos 3 caracteres.');
      }
      data.titulo = trimmed;
    }
    if (dto.descripcion !== undefined) {
      data.descripcion = this.normalizeOptionalText(dto.descripcion);
    }
    if (dto.vehiculo !== undefined) {
      data.vehiculo = this.normalizeOptionalText(dto.vehiculo);
    }
    if (dto.categoria !== undefined) {
      data.categoria = dto.categoria;
    }
    if (dto.publicado !== undefined) {
      data.publicado = dto.publicado;
    }
    if (dto.destacado !== undefined) {
      data.destacado = dto.destacado;
    }

    const fotoUpdates = dto.fotos ?? [];
    if (fotoUpdates.length > 0) {
      const seenIds = new Set<string>();
      const validIds = new Set(existing.fotos.map((f) => f.id));
      for (const item of fotoUpdates) {
        if (seenIds.has(item.id)) {
          throw new BadRequestException(
            'No se pueden repetir fotos en la actualización.',
          );
        }
        seenIds.add(item.id);
        if (!validIds.has(item.id)) {
          throw new BadRequestException(
            'Una o más fotos no pertenecen a este trabajo.',
          );
        }
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (fotoUpdates.length > 0) {
        const requestedCover = fotoUpdates.find((item) => item.esPortada === true);
        if (requestedCover) {
          await tx.trabajoFoto.updateMany({
            where: { trabajoId: id },
            data: { esPortada: false },
          });
        }

        for (const item of fotoUpdates) {
          const fotoData: Prisma.TrabajoFotoUpdateInput = {};
          if (item.etiqueta !== undefined) {
            fotoData.etiqueta = item.etiqueta;
          }
          if (item.ordenVisual !== undefined) {
            fotoData.ordenVisual = item.ordenVisual;
          }
          if (requestedCover) {
            fotoData.esPortada = item.id === requestedCover.id;
          }
          if (Object.keys(fotoData).length > 0) {
            await tx.trabajoFoto.update({
              where: { id: item.id },
              data: fotoData,
            });
          }
        }
      }

      return tx.trabajoRealizado.update({
        where: { id },
        data,
        select: ADMIN_TRABAJO_SELECT,
      });
    });
  }

  async removePhoto(trabajoId: string, fotoId: string) {
    const foto = await this.prisma.trabajoFoto.findFirst({
      where: {
        id: fotoId,
        trabajoId,
      },
      select: {
        id: true,
        publicId: true,
        evidenciaFotoId: true,
        esPortada: true,
      },
    });

    if (!foto) {
      throw new NotFoundException('Foto no encontrada en este trabajo');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.trabajoFoto.delete({ where: { id: foto.id } });

      if (foto.esPortada) {
        const nextFoto = await tx.trabajoFoto.findFirst({
          where: { trabajoId },
          orderBy: [{ ordenVisual: 'asc' }, { createdAt: 'asc' }],
          select: { id: true },
        });
        if (nextFoto) {
          await tx.trabajoFoto.update({
            where: { id: nextFoto.id },
            data: { esPortada: true },
          });
        }
      }
    });

    if (foto.publicId && !foto.evidenciaFotoId) {
      await this.mediaService.destroyAsset(foto.publicId);
    }

    return { deleted: true, id: foto.id };
  }

  async remove(id: string) {
    const trabajo = await this.prisma.trabajoRealizado.findUnique({
      where: { id },
      select: {
        id: true,
        fotos: {
          select: {
            publicId: true,
            evidenciaFotoId: true,
          },
        },
      },
    });

    if (!trabajo) {
      throw new NotFoundException('Trabajo no encontrado');
    }

    await this.prisma.trabajoRealizado.delete({ where: { id } });

    const ownedPublicIds = trabajo.fotos
      .filter((f) => Boolean(f.publicId) && !f.evidenciaFotoId)
      .map((f) => f.publicId as string);

    await Promise.all(
      ownedPublicIds.map((publicId) => this.mediaService.destroyAsset(publicId)),
    );

    return { deleted: true, id };
  }

  private normalizeOptionalText(value?: string | null): string | null {
    if (value === undefined || value === null) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
}
