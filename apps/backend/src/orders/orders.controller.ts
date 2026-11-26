import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Request, Ip, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { ConfirmQuoteDto } from './dto/confirm-quote.dto';
import { UpdateOrderBudgetDto, UpdateOrderDetailsDto, UpdateOrderStatusDto } from './dto/update-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { EstadoOrden } from '@prisma/client';

@ApiTags('Órdenes de Servicio y Presupuestos')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // -------------------------------------------------------------
  // RUTAS ADMINISTRATIVAS PRIVADAS (Maxi y Mecánicos)
  // -------------------------------------------------------------

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Crear nueva orden con correlativo atómico #YYYYMMDDXXXX y cotización dual' })
  @ApiResponse({ status: 201, description: 'Orden creada exitosamente' })
  async createOrder(@Body() dto: CreateOrderDto, @Request() req: any) {
    const usuarioId = req.user?.id;
    return this.ordersService.createOrder(dto, usuarioId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Listar órdenes del taller con filtro por estado' })
  @ApiQuery({ name: 'estado', enum: EstadoOrden, required: false })
  async listOrders(@Query('estado') estado?: EstadoOrden) {
    return this.ordersService.listOrders(estado);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('stats/monthly')
  @ApiOperation({ summary: 'Métricas mensuales de Maxi: vehículos ingresados, estados y cotizado vs aprobado' })
  @ApiQuery({ name: 'year', required: false, example: 2026 })
  @ApiQuery({ name: 'month', required: false, example: 11 })
  async getMonthlyStats(
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    const now = new Date();
    const y = year ? parseInt(year, 10) : now.getFullYear();
    const m = month ? parseInt(month, 10) : now.getMonth() + 1;
    return this.ordersService.getMonthlyStats(y, m);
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
  @Patch(':id')
  @ApiOperation({ summary: 'Editar datos de recepción (kilometraje, combustible, observaciones) de una orden' })
  async updateOrderDetails(@Param('id') id: string, @Body() dto: UpdateOrderDetailsDto) {
    return this.ordersService.updateOrderDetails(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una orden no firmada (duplicada o de prueba)' })
  async deleteOrder(@Param('id') id: string) {
    return this.ordersService.deleteOrder(id);
  }

  // -------------------------------------------------------------
  // RUTAS PÚBLICAS PARA EL CLIENTE (Vía WhatsApp - Sin Login)
  // -------------------------------------------------------------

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
    return this.ordersService.confirmPublicOrder(hashToken, dto, ip, userAgent);
  }
}
