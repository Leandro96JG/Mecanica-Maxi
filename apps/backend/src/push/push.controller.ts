import { Body, Controller, Get, Headers, Ip, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { IpRateLimiter } from '../common/utils/ip-rate-limiter';
import { SubscribePushDto, UnsubscribePushDto } from './dto/push.dto';
import { PushService } from './push.service';

@ApiTags('Notificaciones Web Push')
@Controller('push')
export class PushController {
  private readonly publicLimiter = new IpRateLimiter(
    20,
    15 * 60 * 1000,
    3000,
    'Demasiadas operaciones de suscripción desde esta IP. Intentá nuevamente en unos minutos.',
  );

  constructor(private readonly pushService: PushService) {}

  @Public()
  @Get('vapid-public-key')
  @ApiOperation({ summary: 'Obtener la clave pública VAPID para suscripción Push en frontend' })
  getPublicConfig() {
    return this.pushService.getPublicConfig();
  }

  @Public()
  @Post('subscribe')
  @ApiOperation({ summary: 'Registrar o actualizar una suscripción Web Push pública' })
  subscribe(
    @Body() dto: SubscribePushDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ) {
    this.publicLimiter.consume(ip || 'unknown');
    return this.pushService.subscribe(dto, userAgent);
  }

  @Public()
  @Post('unsubscribe')
  @ApiOperation({ summary: 'Desactivar una suscripción Web Push existente' })
  unsubscribe(@Body() dto: UnsubscribePushDto, @Ip() ip: string) {
    this.publicLimiter.consume(ip || 'unknown');
    return this.pushService.unsubscribe(dto.endpoint);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Get('stats')
  @ApiOperation({ summary: 'Obtener estado de configuración VAPID y cantidad de dispositivos suscriptos' })
  getStats() {
    return this.pushService.getStats();
  }
}
