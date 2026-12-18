import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { EstadoAnuncio, Prisma, RolUsuario } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PushService } from '../push/push.service';
import { CreateAnuncioDto, SendAnuncioPushDto, UpdateAnuncioDto } from './dto/anuncios.dto';

const PUSH_RESEND_COOLDOWN_MS = 5 * 60 * 1000;

@Injectable()
export class AnunciosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pushService: PushService,
  ) {}

  async findPublicActive() {
    const now = new Date();
    return this.prisma.anuncio.findMany({
      where: {
        estado: EstadoAnuncio.PUBLICADO,
        OR: [{ vigenteHasta: null }, { vigenteHasta: { gt: now } }],
      },
      orderBy: [{ destacadoBanner: 'desc' }, { publicadoAt: 'desc' }, { createdAt: 'desc' }],
      take: 20,
      select: {
        id: true,
        titulo: true,
        mensaje: true,
        tipo: true,
        destacadoBanner: true,
        ctaTipo: true,
        ctaTexto: true,
        vigenteHasta: true,
        publicadoAt: true,
      },
    });
  }

  async findAllAdmin(estado?: EstadoAnuncio) {
    const where: Prisma.AnuncioWhereInput = estado ? { estado } : {};
    const [items, pendingDraftsCount] = await Promise.all([
      this.prisma.anuncio.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          creadoPor: { select: { id: true, nombre: true, rol: true } },
          publicadoPor: { select: { id: true, nombre: true, rol: true } },
        },
      }),
      this.prisma.anuncio.count({
        where: { estado: EstadoAnuncio.BORRADOR },
      }),
    ]);

    return { items, pendingDraftsCount };
  }

  async create(dto: CreateAnuncioDto, user: { id: string; rol: RolUsuario }) {
    const vigenteHasta = this.parseVigenteHasta(dto.vigenteHasta);

    return this.prisma.anuncio.create({
      data: {
        titulo: dto.titulo.trim(),
        mensaje: dto.mensaje.trim(),
        tipo: dto.tipo,
        estado: EstadoAnuncio.BORRADOR,
        destacadoBanner: dto.destacadoBanner ?? false,
        ctaTipo: dto.ctaTipo,
        ctaTexto: dto.ctaTexto?.trim() || null,
        vigenteHasta,
        creadoPorId: user.id,
      },
      include: {
        creadoPor: { select: { id: true, nombre: true, rol: true } },
        publicadoPor: { select: { id: true, nombre: true, rol: true } },
      },
    });
  }

  async update(
    id: string,
    dto: UpdateAnuncioDto,
    user: { id: string; rol: RolUsuario },
  ) {
    const existing = await this.prisma.anuncio.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('El anuncio solicitado no existe.');
    }

    if (user.rol !== RolUsuario.ADMIN && existing.estado !== EstadoAnuncio.BORRADOR) {
      throw new ForbiddenException(
        'Solo los administradores pueden editar anuncios publicados o archivados.',
      );
    }

    const vigenteHasta =
      dto.vigenteHasta === undefined ? undefined : this.parseVigenteHasta(dto.vigenteHasta);

    const data: Prisma.AnuncioUpdateInput = {
      ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
      ...(dto.mensaje !== undefined ? { mensaje: dto.mensaje.trim() } : {}),
      ...(dto.tipo !== undefined ? { tipo: dto.tipo } : {}),
      ...(dto.destacadoBanner !== undefined ? { destacadoBanner: dto.destacadoBanner } : {}),
      ...(dto.ctaTipo !== undefined ? { ctaTipo: dto.ctaTipo } : {}),
      ...(dto.ctaTexto !== undefined ? { ctaTexto: dto.ctaTexto?.trim() || null } : {}),
      ...(vigenteHasta !== undefined ? { vigenteHasta } : {}),
    };

    const willBeFeaturedPublished =
      dto.destacadoBanner === true && existing.estado === EstadoAnuncio.PUBLICADO;

    if (!willBeFeaturedPublished) {
      return this.prisma.anuncio.update({
        where: { id },
        data,
        include: {
          creadoPor: { select: { id: true, nombre: true, rol: true } },
          publicadoPor: { select: { id: true, nombre: true, rol: true } },
        },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.anuncio.updateMany({
        where: {
          estado: EstadoAnuncio.PUBLICADO,
          destacadoBanner: true,
          id: { not: id },
        },
        data: { destacadoBanner: false },
      });

      return tx.anuncio.update({
        where: { id },
        data,
        include: {
          creadoPor: { select: { id: true, nombre: true, rol: true } },
          publicadoPor: { select: { id: true, nombre: true, rol: true } },
        },
      });
    });
  }

  async publish(id: string, adminId: string) {
    const existing = await this.prisma.anuncio.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('El anuncio solicitado no existe.');
    }

    const now = new Date();
    if (existing.vigenteHasta && existing.vigenteHasta.getTime() <= now.getTime()) {
      throw new BadRequestException(
        'Este anuncio ya venció. Actualizá su fecha de vigencia antes de publicarlo.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (existing.destacadoBanner) {
        await tx.anuncio.updateMany({
          where: {
            estado: EstadoAnuncio.PUBLICADO,
            destacadoBanner: true,
            id: { not: id },
          },
          data: { destacadoBanner: false },
        });
      }

      return tx.anuncio.update({
        where: { id },
        data: {
          estado: EstadoAnuncio.PUBLICADO,
          publicadoPorId: adminId,
          publicadoAt: now,
        },
        include: {
          creadoPor: { select: { id: true, nombre: true, rol: true } },
          publicadoPor: { select: { id: true, nombre: true, rol: true } },
        },
      });
    });
  }

  async archive(id: string) {
    const existing = await this.prisma.anuncio.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('El anuncio solicitado no existe.');
    }

    return this.prisma.anuncio.update({
      where: { id },
      data: {
        estado: EstadoAnuncio.ARCHIVADO,
        destacadoBanner: false,
      },
      include: {
        creadoPor: { select: { id: true, nombre: true, rol: true } },
        publicadoPor: { select: { id: true, nombre: true, rol: true } },
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.anuncio.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('El anuncio solicitado no existe.');
    }

    await this.prisma.anuncio.delete({ where: { id } });
    return { deleted: true, id };
  }

  async sendPush(id: string, dto: SendAnuncioPushDto) {
    if (!this.pushService.isConfigured()) {
      throw new ServiceUnavailableException(
        'Las notificaciones Web Push no están configuradas en el servidor.',
      );
    }

    const anuncio = await this.prisma.anuncio.findUnique({ where: { id } });
    if (!anuncio) {
      throw new NotFoundException('El anuncio solicitado no existe.');
    }

    if (anuncio.estado !== EstadoAnuncio.PUBLICADO) {
      throw new BadRequestException(
        'Solo se pueden enviar notificaciones Push de anuncios publicados.',
      );
    }

    const now = new Date();
    if (anuncio.vigenteHasta && anuncio.vigenteHasta.getTime() <= now.getTime()) {
      throw new BadRequestException(
        'No se puede enviar Push de un anuncio que ya venció.',
      );
    }

    if (anuncio.pushEnviadoAt) {
      if (!dto.forceResend) {
        throw new ConflictException(
          'Este anuncio ya fue enviado por notificación Push. Confirmá reenvío explícito si deseás volver a enviarlo.',
        );
      }

      const elapsedMs = now.getTime() - anuncio.pushEnviadoAt.getTime();
      if (elapsedMs < PUSH_RESEND_COOLDOWN_MS) {
        throw new ConflictException(
          'Esperá al menos 5 minutos antes de reenviar este anuncio.',
        );
      }
    }

    const lock = await this.prisma.anuncio.updateMany({
      where: {
        id,
        estado: EstadoAnuncio.PUBLICADO,
        pushEnProgreso: false,
      },
      data: { pushEnProgreso: true },
    });

    if (lock.count === 0) {
      throw new ConflictException('Ya hay un envío Push en curso para este anuncio.');
    }

    try {
      const summary = await this.pushService.broadcastAnuncio({
        id: anuncio.id,
        titulo: anuncio.titulo,
        mensaje: anuncio.mensaje,
      });

      const sentAt = new Date();
      await this.prisma.anuncio.update({
        where: { id },
        data: {
          pushEnviadoAt: sentAt,
          pushEnviados: summary.enviados,
          pushFallidos: summary.fallidos,
        },
      });

      return {
        anuncioId: anuncio.id,
        ...summary,
        pushEnviadoAt: sentAt.toISOString(),
      };
    } finally {
      await this.prisma.anuncio.updateMany({
        where: { id },
        data: { pushEnProgreso: false },
      });
    }
  }

  private parseVigenteHasta(raw?: string | null): Date | null {
    if (!raw) {
      return null;
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('La fecha de vigencia no es válida.');
    }
    return parsed;
  }
}
