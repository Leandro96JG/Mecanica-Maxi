import { IsBoolean, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoItem } from '@prisma/client';

export class CreateCatalogoItemDto {
  @ApiProperty({ example: 'Service 10.000 KM' })
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @ApiProperty({ enum: TipoItem, example: TipoItem.MANO_DE_OBRA })
  @IsEnum(TipoItem)
  tipo: TipoItem;

  @ApiProperty({ example: 'Cambio de aceite sintético + filtro de aceite y aire' })
  @IsString()
  @IsNotEmpty()
  descripcion: string;

  @ApiProperty({ example: 45000 })
  @IsNumber()
  @Min(0)
  precioBase: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}

export class UpdateCatalogoItemDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  titulo?: string;

  @ApiPropertyOptional({ enum: TipoItem })
  @IsEnum(TipoItem)
  @IsOptional()
  tipo?: TipoItem;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  descripcion?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  precioBase?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
