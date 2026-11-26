import { IsArray, IsEnum, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoOrden } from '@prisma/client';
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
}
