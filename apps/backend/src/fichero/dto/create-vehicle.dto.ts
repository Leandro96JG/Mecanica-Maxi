import { IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoVehiculo } from '@prisma/client';

export class CreateVehicleDto {
  @ApiPropertyOptional({ example: 'AA 123 BB', description: 'Patente Mercosur o Tradicional' })
  @IsString()
  @IsOptional()
  patente?: string;

  @ApiPropertyOptional({ example: false, description: 'True si el vehículo no posee chapa o está en trámite' })
  @IsBoolean()
  @IsOptional()
  sinPatenteEnTramite?: boolean = false;

  @ApiProperty({ example: 'Toyota', description: 'Marca del vehículo' })
  @IsString()
  @IsNotEmpty({ message: 'La marca es obligatoria' })
  marca: string;

  @ApiProperty({ example: 'Hilux 2.8', description: 'Modelo del vehículo' })
  @IsString()
  @IsNotEmpty({ message: 'El modelo es obligatorio' })
  modelo: string;

  @ApiProperty({ example: 2021, description: 'Año de fabricación' })
  @IsInt()
  @Min(1950)
  @Max(2050)
  anio: number;

  @ApiPropertyOptional({ enum: TipoVehiculo, default: TipoVehiculo.AUTO })
  @IsEnum(TipoVehiculo)
  @IsOptional()
  tipo?: TipoVehiculo = TipoVehiculo.AUTO;

  @ApiPropertyOptional({ example: 'Diésel' })
  @IsString()
  @IsOptional()
  combustible?: string;

  @ApiPropertyOptional({ example: '8AJBA3CD4E5678901', description: 'Número de Chasis/Cuadro (VIN)' })
  @IsString()
  @IsOptional()
  vin?: string;

  @ApiPropertyOptional({ example: 'Blanco Perlado' })
  @IsString()
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({ example: 84000, description: 'Kilometraje registrado' })
  @IsInt()
  @Min(0)
  @IsOptional()
  kilometrajeActual?: number = 0;

  @ApiPropertyOptional({ example: 'uuid-cliente', description: 'ID del cliente titular inicial' })
  @IsString()
  @IsOptional()
  clienteId?: string;
}
