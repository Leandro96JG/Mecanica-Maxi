import { IsEmail, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateClientDto {
  @ApiPropertyOptional({ example: 'Roberto Carlos Fernández' })
  @IsString()
  @IsOptional()
  nombre?: string;

  @ApiPropertyOptional({ example: '+5493804556677' })
  @IsString()
  @IsOptional()
  telefono?: string;

  @ApiPropertyOptional({ example: 'cliente@gmail.com' })
  @IsEmail({}, { message: 'El correo no tiene un formato válido' })
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: 'La Rioja' })
  @IsString()
  @IsOptional()
  localidad?: string;

  @ApiPropertyOptional({ example: 'Av. Facundo Quiroga 120' })
  @IsString()
  @IsOptional()
  direccion?: string;

  @ApiPropertyOptional({ example: 'Prefiere mensajes por la tarde' })
  @IsString()
  @IsOptional()
  notas?: string;
}
