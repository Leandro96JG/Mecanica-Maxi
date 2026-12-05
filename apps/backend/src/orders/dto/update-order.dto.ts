import { IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoOrden, MetodoPago } from '@prisma/client';
import { CreateMotivoDto } from './create-order.dto';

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
