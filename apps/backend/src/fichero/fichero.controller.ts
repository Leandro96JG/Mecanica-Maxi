import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { RolUsuario } from '@prisma/client';
import { FicheroService } from './fichero.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { AssignTitularDto } from './dto/assign-titular.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Fichero Histórico (Vehículos y Clientes)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('fichero')
export class FicheroController {
  constructor(private readonly ficheroService: FicheroService) {}

  @Get('buscar')
  @ApiOperation({ summary: 'Búsqueda instantánea unificada por patente, cliente o teléfono' })
  @ApiQuery({ name: 'q', required: true, description: 'Término de búsqueda (patente, nombre o teléfono)' })
  async buscar(@Query('q') query: string) {
    return this.ficheroService.buscar(query);
  }

  @Get('vehiculos/:patente')
  @ApiOperation({ summary: 'Obtener ficha técnica, titular actual e historial por patente' })
  async getVehicleByPlate(@Param('patente') patente: string) {
    return this.ficheroService.getVehicleByPlate(patente);
  }

  @Post('vehiculos')
  @ApiOperation({ summary: 'Registrar un nuevo vehículo (con patente o flag Sin Patente)' })
  @ApiResponse({ status: 201, description: 'Vehículo registrado exitosamente' })
  async createVehicle(@Body() dto: CreateVehicleDto) {
    return this.ficheroService.createVehicle(dto);
  }

  @Patch('vehiculos/:id')
  @ApiOperation({ summary: 'Actualizar datos o patente de un vehículo registrado' })
  async updateVehicle(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.ficheroService.updateVehicle(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Delete('vehiculos/:id')
  @ApiOperation({ summary: 'Eliminar vehículo del fichero (solo si no tiene órdenes)' })
  async deleteVehicle(@Param('id') id: string) {
    return this.ficheroService.deleteVehicle(id);
  }

  @Get('clientes')
  @ApiOperation({ summary: 'Listar clientes del taller' })
  @ApiQuery({ name: 'q', required: false, description: 'Filtro por nombre o teléfono' })
  async listClients(@Query('q') query?: string) {
    return this.ficheroService.listClients(query);
  }

  @Post('clientes')
  @ApiOperation({ summary: 'Crear un nuevo cliente' })
  @ApiResponse({ status: 201, description: 'Cliente registrado exitosamente' })
  async createClient(@Body() dto: CreateClientDto) {
    return this.ficheroService.createClient(dto);
  }

  @Patch('clientes/:id')
  @ApiOperation({ summary: 'Actualizar nombre o WhatsApp/teléfono de un cliente' })
  async updateClient(@Param('id') id: string, @Body() dto: UpdateClientDto) {
    return this.ficheroService.updateClient(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Delete('clientes/:id')
  @ApiOperation({ summary: 'Eliminar cliente del fichero (solo si no tiene órdenes)' })
  async deleteClient(@Param('id') id: string) {
    return this.ficheroService.deleteClient(id);
  }

  @Post('asignar-titular')
  @ApiOperation({ summary: 'Asignar o transferir titularidad de un vehículo' })
  async assignTitular(@Body() dto: AssignTitularDto) {
    return this.ficheroService.assignTitular(dto);
  }
}
