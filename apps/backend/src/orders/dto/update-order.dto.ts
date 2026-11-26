import { IsArray, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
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
