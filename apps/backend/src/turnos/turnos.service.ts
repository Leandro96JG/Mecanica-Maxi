import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EstadoTurno } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { formatStandardPlate } from '../fichero/utils/plate-normalizer';
import { CreatePublicTurnoDto, UpdateTurnoDto } from './dto/turnos.dto';

@Injectable()
export class TurnosService {
  constructor(private readonly prisma: PrismaService) {}

  async createPublic(dto: CreatePublicTurnoDto) {
    const fecha = new Date(dto.fechaTurno);
    if (Number.isNaN(fecha.getTime())) {
      throw new BadRequestException('La fecha del turno no es válida');
    }

    const patenteFormatted = dto.patente?.trim()
      ? formatStandardPlate(dto.patente)
      : null;

    return this.prisma.turno.create({
      data: {
        patente: patenteFormatted,
        marcaModelo: dto.marcaModelo?.trim() || null,
        clienteNombre: dto.clienteNombre.trim(),
        clienteTelefono: dto.clienteTelefono.trim(),
        motivoConsulta: dto.motivoConsulta.trim(),
        fechaTurno: fecha,
        franjaHoraria: dto.franjaHoraria?.trim() || 'MAÑANA',
        estado: EstadoTurno.PENDIENTE,
        notas: dto.notas?.trim() || null,
      },
    });
  }

  async list(estado?: EstadoTurno) {
    return this.prisma.turno.findMany({
      where: estado ? { estado } : undefined,
      orderBy: [{ fechaTurno: 'asc' }, { createdAt: 'desc' }],
      take: 100,
    });
  }

  async update(id: string, dto: UpdateTurnoDto) {
    const existing = await this.prisma.turno.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Turno no encontrado');

    return this.prisma.turno.update({
      where: { id },
      data: {
        ...(dto.estado !== undefined && { estado: dto.estado }),
        ...(dto.fechaTurno !== undefined && { fechaTurno: new Date(dto.fechaTurno) }),
        ...(dto.franjaHoraria !== undefined && { franjaHoraria: dto.franjaHoraria.trim() }),
        ...(dto.notas !== undefined && { notas: dto.notas.trim() || null }),
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.turno.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Turno no encontrado');
    await this.prisma.turno.delete({ where: { id } });
    return { deleted: true, id };
  }
}
