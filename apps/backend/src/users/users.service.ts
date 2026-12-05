import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  nombre: true,
  rol: true,
  activo: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listMechanics() {
    return this.prisma.usuario.findMany({
      where: { activo: true },
      select: {
        id: true,
        nombre: true,
        rol: true,
      },
      orderBy: { nombre: 'asc' },
    });
  }

  async listAll() {
    return this.prisma.usuario.findMany({
      select: SAFE_USER_SELECT,
      orderBy: [{ activo: 'desc' }, { rol: 'asc' }, { nombre: 'asc' }],
    });
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.usuario.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException(`Ya existe un usuario con el email "${email}"`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.usuario.create({
      data: {
        email,
        nombre: dto.nombre.trim(),
        passwordHash,
        rol: dto.rol ?? 'MECANICO',
        activo: true,
      },
      select: SAFE_USER_SELECT,
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    const existing = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Usuario no encontrado');

    const passwordHash = dto.password ? await bcrypt.hash(dto.password, 10) : undefined;
    return this.prisma.usuario.update({
      where: { id },
      data: {
        ...(dto.nombre !== undefined && { nombre: dto.nombre.trim() }),
        ...(dto.rol !== undefined && { rol: dto.rol }),
        ...(dto.activo !== undefined && { activo: dto.activo }),
        ...(passwordHash && { passwordHash }),
      },
      select: SAFE_USER_SELECT,
    });
  }
}
