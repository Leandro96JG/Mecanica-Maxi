import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoMotivo, EstadoOrden, MetodoPago } from '@prisma/client';
import { CreateItemDto, CreateMotivoDto } from './create-order.dto';

export class UpdateOrderBudgetDto {
  @ApiProperty({ type: [CreateMotivoDto], description: 'Lista completa de trabajos e ítems del presupuesto' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMotivoDto)
  motivos: CreateMotivoDto[];
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: EstadoOrden, example: EstadoOrden.EN_REPARACION })
  @IsEnum(EstadoOrden)
  estado: EstadoOrden;
}

export class UpdateOrderDetailsDto {
  @ApiPropertyOptional({ example: 64500 })
  @IsInt()
  @Min(0)
  @IsOptional()
  kilometrajeIngreso?: number;

  @ApiPropertyOptional({ example: '3/4' })
  @IsString()
  @IsOptional()
  nivelCombustible?: string;

  @ApiPropertyOptional({ example: 'Cliente indicó vibración al frenar' })
  @IsString()
  @IsOptional()
  observacionesRecepcion?: string;

  @ApiPropertyOptional({ example: '2026-12-01T18:00:00.000Z', nullable: true })
  @IsDateString()
  @IsOptional()
  fechaEstimadaEntrega?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsString()
  @IsOptional()
  usuarioId?: string | null;
}

export class CreateOrderPaymentDto {
  @ApiProperty({ example: 50000 })
  @IsNumber()
  @Min(1)
  monto: number;

  @ApiProperty({ enum: MetodoPago, example: MetodoPago.TRANSFERENCIA })
  @IsEnum(MetodoPago)
  metodo: MetodoPago;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  esSena?: boolean = false;

  @ApiPropertyOptional({ example: 'Seña para compra de repuestos' })
  @IsString()
  @IsOptional()
  nota?: string;
}

export class UpdateMotivoEstadoDto {
  @ApiProperty({
    enum: [EstadoMotivo.APROBADO, EstadoMotivo.RECHAZADO],
    example: EstadoMotivo.APROBADO,
    description: 'Nuevo estado del trabajo (APROBADO o RECHAZADO)',
  })
  @IsEnum(EstadoMotivo, { message: 'El estado del trabajo no es válido' })
  @IsIn([EstadoMotivo.APROBADO, EstadoMotivo.RECHAZADO], {
    message: 'El estado del trabajo debe ser APROBADO o RECHAZADO',
  })
  estado: EstadoMotivo;
}

export class AddAdditionalMotivoDto {
  @ApiProperty({
    example: 'Cambio de bujías adicional',
    description: 'Título del trabajo adicional (mínimo 2 caracteres)',
  })
  @IsString()
  @MinLength(2, { message: 'El título del trabajo debe tener al menos 2 caracteres' })
  titulo: string;

  @ApiPropertyOptional({
    example: 'Se detectaron bujías gastadas al desarmar',
    default: '',
  })
  @IsString()
  @IsOptional()
  diagnostico?: string = '';

  @ApiProperty({
    type: [CreateItemDto],
    description: 'Ítems de repuestos o mano de obra del trabajo adicional',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debés agregar al menos un ítem al trabajo adicional' })
  @ValidateNested({ each: true })
  @Type(() => CreateItemDto)
  items: CreateItemDto[];
}
