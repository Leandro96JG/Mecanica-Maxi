import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';

@ApiTags('Equipo y Mecánicos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('mechanics')
  @ApiOperation({ summary: 'Listar mecánicos activos para asignar órdenes' })
  listMechanics() {
    return this.usersService.listMechanics();
  }

  @UseGuards(RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Get()
  @ApiOperation({ summary: 'Listar todo el equipo del taller (solo ADMIN)' })
  listAll() {
    return this.usersService.listAll();
  }

  @UseGuards(RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Crear nuevo mecánico o administrador (solo ADMIN)' })
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Editar rol, estado activo o clave de usuario (solo ADMIN)' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }
}
