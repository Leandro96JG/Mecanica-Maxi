import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TipoVehiculo } from '@prisma/client';

export class UpdateVehicleDto {
  @ApiPropertyOptional({ example: 'AA 123 BB' })
  @IsString()
  @IsOptional()
  patente?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  sinPatenteEnTramite?: boolean;

  @ApiPropertyOptional({ example: 'Toyota' })
  @IsString()
  @IsOptional()
  marca?: string;

  @ApiPropertyOptional({ example: 'Corolla' })
  @IsString()
  @IsOptional()
  modelo?: string;

  @ApiPropertyOptional({ example: 2021 })
  @IsInt()
  @Min(1950)
  @Max(2050)
  @IsOptional()
  anio?: number;

  @ApiPropertyOptional({ enum: TipoVehiculo })
  @IsEnum(TipoVehiculo)
  @IsOptional()
  tipo?: TipoVehiculo;
}
