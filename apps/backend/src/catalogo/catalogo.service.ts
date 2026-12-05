import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCatalogoItemDto, UpdateCatalogoItemDto } from './dto/catalogo.dto';

@Injectable()
export class CatalogoService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q?: string, onlyActive = false) {
    const clean = q?.trim();
    return this.prisma.catalogoServicio.findMany({
      where: {
        ...(onlyActive ? { activo: true } : {}),
        ...(clean
          ? {
              OR: [
                { titulo: { contains: clean, mode: 'insensitive' } },
                { descripcion: { contains: clean, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ activo: 'desc' }, { titulo: 'asc' }, { descripcion: 'asc' }],
      take: 200,
    });
  }

  async create(dto: CreateCatalogoItemDto) {
    return this.prisma.catalogoServicio.create({
      data: {
        titulo: dto.titulo.trim(),
        tipo: dto.tipo,
        descripcion: dto.descripcion.trim(),
        precioBase: dto.precioBase,
        activo: dto.activo ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateCatalogoItemDto) {
    const existing = await this.prisma.catalogoServicio.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Ítem de catálogo no encontrado');

    return this.prisma.catalogoServicio.update({
      where: { id },
      data: {
        ...(dto.titulo !== undefined && { titulo: dto.titulo.trim() }),
        ...(dto.tipo !== undefined && { tipo: dto.tipo }),
        ...(dto.descripcion !== undefined && { descripcion: dto.descripcion.trim() }),
        ...(dto.precioBase !== undefined && { precioBase: dto.precioBase }),
        ...(dto.activo !== undefined && { activo: dto.activo }),
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.catalogoServicio.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Ítem de catálogo no encontrado');
    await this.prisma.catalogoServicio.delete({ where: { id } });
    return { deleted: true, id };
  }
}
