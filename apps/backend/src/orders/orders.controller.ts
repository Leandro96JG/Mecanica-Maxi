import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Request, Ip, Headers, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import type { Response } from 'express';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { ConfirmQuoteDto } from './dto/confirm-quote.dto';
import {
  AddAdditionalMotivoDto,
  CreateOrderPaymentDto,
  UpdateMotivoEstadoDto,
  UpdateOrderBudgetDto,
  UpdateOrderDetailsDto,
  UpdateOrderStatusDto,
} from './dto/update-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { IpRateLimiter } from '../common/utils/ip-rate-limiter';
import { EstadoOrden, RolUsuario } from '@prisma/client';

interface AuthenticatedRequest {
  user?: {
    id?: string;
    rol?: RolUsuario;
  };
}

@ApiTags('Órdenes de Servicio y Presupuestos')
@Controller('orders')
export class OrdersController {
  private readonly trackRateLimiter = new IpRateLimiter(
    20,
    15 * 60 * 1000,
    5000,
    'Demasiadas consultas por patente. Esperá unos minutos e intentá de nuevo.',
  );

  private readonly confirmRateLimiter = new IpRateLimiter(
    15,
    10 * 60 * 1000,
    5000,
    'Demasiados intentos de confirmación. Esperá unos minutos e intentá de nuevo.',
  );

  constructor(private readonly ordersService: OrdersService) {}

  // -------------------------------------------------------------
  // RUTAS ADMINISTRATIVAS PRIVADAS (Maxi y Mecánicos)
  // -------------------------------------------------------------

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Crear nueva orden con correlativo atómico #YYYYMMDDXXXX y cotización dual' })
  @ApiResponse({ status: 201, description: 'Orden creada exitosamente' })
  async createOrder(@Body() dto: CreateOrderDto, @Request() req: AuthenticatedRequest) {
    const usuarioId = req.user?.id;
    return this.ordersService.createOrder(dto, usuarioId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Listar órdenes del taller con filtro por estado o paginación' })
  @ApiQuery({ name: 'estado', enum: EstadoOrden, required: false })
  async listOrders(
    @Query('estado') estado?: EstadoOrden,
    @Query('q') q?: string,
    @Query('usuarioId') usuarioId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('paged') paged?: string,
  ) {
    if (paged === 'true' || paged === '1' || q || usuarioId || page || limit) {
      return this.ordersService.listOrdersPaged({
        estado,
        q,
        usuarioId,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 40,
      });
    }
    return this.ordersService.listOrders(estado);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('activity/recent')
  @ApiOperation({ summary: 'Feed de firmas recientes de clientes para notificaciones en vivo' })
  async getRecentActivity(@Query('since') since?: string) {
    return this.ordersService.getRecentActivity(since);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Get('stats/monthly')
  @ApiOperation({ summary: 'Métricas mensuales de Maxi: vehículos ingresados, estados, tendencia y cobros' })
  @ApiQuery({ name: 'year', required: false, example: 2026 })
  @ApiQuery({ name: 'month', required: false, example: 11 })
  async getMonthlyStats(
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    const nowArg = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const y = year ? parseInt(year, 10) : nowArg.getUTCFullYear();
    const m = month ? parseInt(month, 10) : nowArg.getUTCMonth() + 1;
    return this.ordersService.getMonthlyStats(y, m);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Get('stats/export-csv')
  @ApiOperation({ summary: 'Exportar resumen mensual en CSV' })
  async exportMonthlyCsv(
    @Res() res: Response,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    const nowArg = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const y = year ? parseInt(year, 10) : nowArg.getUTCFullYear();
    const m = month ? parseInt(month, 10) : nowArg.getUTCMonth() + 1;
    const csv = await this.ordersService.exportMonthlyCsv(y, m);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="mecanica-gordillo-${y}-${String(m).padStart(2, '0')}.csv"`,
    );
    res.send('\uFEFF' + csv);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle interno de una orden por ID' })
  async getOrderById(@Param('id') id: string) {
    return this.ordersService.getOrderById(id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id/budget')
  @ApiOperation({ summary: 'Cargar o actualizar presupuesto de una orden antes de su firma' })
  async updateOrderBudget(@Param('id') id: string, @Body() dto: UpdateOrderBudgetDto) {
    return this.ordersService.updateOrderBudget(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id/status')
  @ApiOperation({ summary: 'Actualizar estado operativo de la orden (en reparación, listo, entregado, cancelado)' })
  async updateOrderStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateOrderStatus(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post(':id/payments')
  @ApiOperation({ summary: 'Registrar cobro o seña en una orden' })
  async addOrderPayment(
    @Param('id') id: string,
    @Body() dto: CreateOrderPaymentDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.ordersService.addOrderPayment(id, dto, req.user?.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Delete(':id/payments/:paymentId')
  @ApiOperation({ summary: 'Eliminar cobro registrado en una orden' })
  async deleteOrderPayment(@Param('id') id: string, @Param('paymentId') paymentId: string) {
    return this.ordersService.deleteOrderPayment(id, paymentId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id/motivos/:motivoId/estado')
  @ApiOperation({ summary: 'Aprobar o rechazar un trabajo de la orden (incluso después de la firma del cliente)' })
  async updateMotivoEstado(
    @Param('id') id: string,
    @Param('motivoId') motivoId: string,
    @Body() dto: UpdateMotivoEstadoDto,
  ) {
    return this.ordersService.updateMotivoEstado(id, motivoId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post(':id/motivos/adicional')
  @ApiOperation({ summary: 'Agregar un trabajo adicional aprobado a una orden (conservando la firma original)' })
  async addAdditionalMotivo(
    @Param('id') id: string,
    @Body() dto: AddAdditionalMotivoDto,
  ) {
    return this.ordersService.addAdditionalMotivo(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Editar datos de recepción (kilometraje, combustible, observaciones, fecha estimada, mecánico)' })
  async updateOrderDetails(@Param('id') id: string, @Body() dto: UpdateOrderDetailsDto) {
    return this.ordersService.updateOrderDetails(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una orden no firmada (solo ADMIN)' })
  async deleteOrder(@Param('id') id: string) {
    return this.ordersService.deleteOrder(id);
  }

  // -------------------------------------------------------------
  // RUTAS PÚBLICAS PARA EL CLIENTE (Vía WhatsApp / Patente - Sin Login)
  // -------------------------------------------------------------

  @Public()
  @Get('public/track')
  @ApiOperation({ summary: 'Seguimiento público del estado del vehículo por patente (sin PII ni montos)' })
  @ApiQuery({ name: 'patente', required: true, example: 'AA 123 BB' })
  @ApiResponse({ status: 200, description: 'Estado público del vehículo sin exponer datos personales ni precios' })
  async trackPublicByPatente(@Query('patente') patente: string, @Ip() ip: string) {
    this.trackRateLimiter.consume(ip || 'unknown');
    return this.ordersService.trackPublicByPatente(patente);
  }

  @Public()
  @Get('public/:hashToken')
  @ApiOperation({ summary: 'Vista interactiva del cliente por WhatsApp (/orden/:hashToken)' })
  @ApiResponse({ status: 200, description: 'Datos del taller, vehículo, motivos desglosados y cotización dual' })
  async getPublicOrder(@Param('hashToken') hashToken: string) {
    return this.ordersService.getPublicOrder(hashToken);
  }

  @Public()
  @Post('public/:hashToken/confirm')
  @ApiOperation({ summary: 'Confirmación y firma táctil digital del cliente desde el celular' })
  @ApiResponse({ status: 200, description: 'Presupuesto aprobado/actualizado con firma y snapshot' })
  async confirmPublicOrder(
    @Param('hashToken') hashToken: string,
    @Body() dto: ConfirmQuoteDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string,
  ) {
    this.confirmRateLimiter.consume(ip || 'unknown');
    return this.ordersService.confirmPublicOrder(hashToken, dto, ip, userAgent);
  }
}
