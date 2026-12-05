import { IsString, IsNotEmpty, IsArray, ValidateNested, IsNumber, IsEnum, Min, Max, IsOptional, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoItem, EstadoMotivo } from '@prisma/client';

export class CreateItemDto {
  @ApiProperty({ enum: TipoItem, example: TipoItem.REPUESTO })
  @IsEnum(TipoItem)
  tipo: TipoItem;

  @ApiProperty({ example: 'Aceite Sintético Motul 5W30 4L' })
  @IsString()
  @IsNotEmpty({ message: 'La descripción del ítem es obligatoria' })
  descripcion: string;

  @ApiProperty({ example: 45000, description: 'Precio unitario en ARS' })
  @IsNumber()
  @Min(0)
  precioUnitario: number;

  @ApiProperty({ example: 1, default: 1 })
  @IsNumber()
  @Min(0.01)
  cantidad: number = 1;

  @ApiPropertyOptional({ example: 0, default: 0, description: 'Porcentaje de descuento (0 a 100)' })
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  descuentoPorcentaje?: number = 0;

  @ApiPropertyOptional({ example: 0, default: 0, description: 'Porcentaje de IVA / Impuesto (0, 10.5 o 21)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  impuestoPorcentaje?: number = 0;
}

export class CreateMotivoDto {
  @ApiProperty({ example: 'Service Periódico 10.000 KM' })
  @IsString()
  @IsNotEmpty({ message: 'El título del motivo es obligatorio' })
  titulo: string;

  @ApiPropertyOptional({ example: 'Cambio de aceite, filtro de aceite y filtro de aire.' })
  @IsString()
  @IsOptional()
  diagnostico?: string = '';

  @ApiPropertyOptional({ enum: EstadoMotivo, default: EstadoMotivo.PENDIENTE })
  @IsEnum(EstadoMotivo)
  @IsOptional()
  estado?: EstadoMotivo = EstadoMotivo.PENDIENTE;

  @ApiProperty({ type: [CreateItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateItemDto)
  items: CreateItemDto[];
}

export class CreateOrderDto {
  @ApiProperty({ example: 'uuid-vehiculo', description: 'ID del vehículo en taller' })
  @IsString()
  @IsNotEmpty({ message: 'El ID del vehículo es obligatorio' })
  vehiculoId: string;

  @ApiProperty({ example: 'uuid-cliente', description: 'ID del cliente titular' })
  @IsString()
  @IsNotEmpty({ message: 'El ID del cliente es obligatorio' })
  clienteId: string;

  @ApiProperty({ example: 84200, description: 'Kilometraje registrado al ingresar al taller' })
  @IsNumber()
  @Min(0)
  kilometrajeIngreso: number;

  @ApiPropertyOptional({ example: '1/2', description: 'Nivel de combustible' })
  @IsString()
  @IsOptional()
  nivelCombustible?: string;

  @ApiPropertyOptional({ example: 'Cliente refiere ruido en pastillas delanteras' })
  @IsString()
  @IsOptional()
  observacionesRecepcion?: string;

  @ApiPropertyOptional({ example: '2026-12-01T18:00:00.000Z', description: 'Fecha estimada de entrega' })
  @IsDateString()
  @IsOptional()
  fechaEstimadaEntrega?: string;

  @ApiPropertyOptional({ description: 'ID del mecánico asignado (opcional)' })
  @IsString()
  @IsOptional()
  usuarioId?: string;

  @ApiPropertyOptional({ type: [CreateMotivoDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMotivoDto)
  @IsOptional()
  motivos?: CreateMotivoDto[] = [];
}

export class UpdateMotivoStatusDto {
  @ApiProperty({ enum: EstadoMotivo, example: EstadoMotivo.APROBADO })
  @IsEnum(EstadoMotivo)
  estado: EstadoMotivo;
}
