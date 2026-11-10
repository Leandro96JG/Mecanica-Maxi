import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { FicheroService } from './fichero.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { AssignTitularDto } from './dto/assign-titular.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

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

  @Post('asignar-titular')
  @ApiOperation({ summary: 'Asignar o transferir titularidad de un vehículo' })
  async assignTitular(@Body() dto: AssignTitularDto) {
    return this.ficheroService.assignTitular(dto);
  }
}
