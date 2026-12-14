import { Body, Controller, Delete, Get, Ip, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EstadoTurno, RolUsuario } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { IpRateLimiter } from '../common/utils/ip-rate-limiter';
import { TurnosService } from './turnos.service';
import { CreatePublicTurnoDto, UpdateTurnoDto } from './dto/turnos.dto';

@ApiTags('Agenda de Turnos')
@Controller('turnos')
export class TurnosController {
  private readonly publicLimiter = new IpRateLimiter(
    10,
    15 * 60 * 1000,
    2000,
    'Demasiadas solicitudes de turno desde esta IP. Intentá de nuevo en unos minutos.',
  );

  constructor(private readonly turnosService: TurnosService) {}

  @Public()
  @Post('public')
  @ApiOperation({ summary: 'Solicitar turno online desde la web pública' })
  createPublic(@Body() dto: CreatePublicTurnoDto, @Ip() ip: string) {
    this.publicLimiter.consume(ip || 'unknown');
    return this.turnosService.createPublic(dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Listar turnos solicitados y confirmados del taller' })
  list(@Query('estado') estado?: EstadoTurno) {
    return this.turnosService.list(estado);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Crear turno desde el taller' })
  createInternal(@Body() dto: CreatePublicTurnoDto) {
    return this.turnosService.createPublic(dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar estado, fecha o notas de un turno' })
  update(@Param('id') id: string, @Body() dto: UpdateTurnoDto) {
    return this.turnosService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un turno' })
  remove(@Param('id') id: string) {
    return this.turnosService.remove(id);
  }
}
