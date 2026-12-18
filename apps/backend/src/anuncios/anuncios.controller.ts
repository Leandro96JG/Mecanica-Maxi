import {
  Body,
  Controller,
  Delete,
  Get,
  Ip,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { EstadoAnuncio, RolUsuario } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { IpRateLimiter } from '../common/utils/ip-rate-limiter';
import { AnunciosService } from './anuncios.service';
import { CreateAnuncioDto, SendAnuncioPushDto, UpdateAnuncioDto } from './dto/anuncios.dto';

interface AuthenticatedRequest {
  user?: {
    id?: string;
    rol?: RolUsuario;
  };
}

@ApiTags('Anuncios y Promociones')
@Controller('anuncios')
export class AnunciosController {
  private readonly publicLimiter = new IpRateLimiter(
    60,
    60 * 1000,
    3000,
    'Demasiadas consultas de anuncios desde esta IP. Intentá nuevamente en un momento.',
  );

  constructor(private readonly anunciosService: AnunciosService) {}

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Listar anuncios publicados y vigentes para la web pública' })
  findPublicActive(@Ip() ip: string) {
    this.publicLimiter.consume(ip || 'unknown');
    return this.anunciosService.findPublicActive();
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Listar todos los anuncios y cantidad de borradores pendientes' })
  @ApiQuery({ name: 'estado', enum: EstadoAnuncio, required: false })
  findAllAdmin(@Query('estado') estado?: EstadoAnuncio) {
    return this.anunciosService.findAllAdmin(estado);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Crear un nuevo borrador de anuncio (ADMIN y MECANICO)' })
  create(@Body() dto: CreateAnuncioDto, @Request() req: AuthenticatedRequest) {
    const user = this.requireUser(req);
    return this.anunciosService.create(dto, user);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({
    summary: 'Editar anuncio (MECANICO solo borradores; ADMIN cualquier estado)',
  })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAnuncioDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = this.requireUser(req);
    return this.anunciosService.update(id, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Post(':id/publish')
  @ApiOperation({ summary: 'Publicar un anuncio en la web pública (solo ADMIN)' })
  publish(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = this.requireUser(req);
    return this.anunciosService.publish(id, user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Post(':id/archive')
  @ApiOperation({ summary: 'Archivar un anuncio publicado (solo ADMIN)' })
  archive(@Param('id') id: string) {
    return this.anunciosService.archive(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un anuncio definitivamente (solo ADMIN)' })
  remove(@Param('id') id: string) {
    return this.anunciosService.remove(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Post(':id/send-push')
  @ApiOperation({ summary: 'Enviar notificación Web Push a los suscriptores (solo ADMIN)' })
  sendPush(@Param('id') id: string, @Body() dto: SendAnuncioPushDto) {
    return this.anunciosService.sendPush(id, dto);
  }

  private requireUser(req: AuthenticatedRequest): { id: string; rol: RolUsuario } {
    if (!req.user?.id || !req.user?.rol) {
      throw new UnauthorizedException('Usuario autenticado inválido.');
    }
    return { id: req.user.id, rol: req.user.rol };
  }
}
