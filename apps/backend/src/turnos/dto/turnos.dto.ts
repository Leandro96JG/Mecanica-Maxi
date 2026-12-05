import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoTurno } from '@prisma/client';

export class CreatePublicTurnoDto {
  @ApiPropertyOptional({ example: 'AA 123 BB' })
  @IsString()
  @IsOptional()
  patente?: string;

  @ApiPropertyOptional({ example: 'Toyota Corolla 2021' })
  @IsString()
  @IsOptional()
  marcaModelo?: string;

  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  clienteNombre: string;

  @ApiProperty({ example: '3804556677' })
  @IsString()
  @MinLength(6, { message: 'El teléfono / WhatsApp debe tener al menos 6 dígitos' })
  clienteTelefono: string;

  @ApiProperty({ example: 'Service 10.000 km y revisión de frenos' })
  @IsString()
  @IsNotEmpty({ message: 'Contanos brevemente qué necesita tu vehículo' })
  motivoConsulta: string;

  @ApiProperty({ example: '2026-12-01' })
  @IsDateString()
  fechaTurno: string;

  @ApiPropertyOptional({ example: 'MAÑANA' })
  @IsString()
  @IsOptional()
  franjaHoraria?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notas?: string;
}

export class UpdateTurnoDto {
  @ApiPropertyOptional({ enum: EstadoTurno })
  @IsEnum(EstadoTurno)
  @IsOptional()
  estado?: EstadoTurno;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  fechaTurno?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  franjaHoraria?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notas?: string;
}
