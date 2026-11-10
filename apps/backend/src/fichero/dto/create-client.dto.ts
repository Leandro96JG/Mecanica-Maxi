import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClientDto {
  @ApiProperty({ example: 'Juan Manuel Fangio', description: 'Nombre y apellido' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio' })
  nombre: string;

  @ApiProperty({ example: '+5493804123456', description: 'Teléfono / WhatsApp' })
  @IsString()
  @IsNotEmpty({ message: 'El teléfono es obligatorio para enviar presupuestos' })
  telefono: string;

  @ApiPropertyOptional({ example: 'cliente@gmail.com', description: 'Correo electrónico' })
  @IsEmail({}, { message: 'El correo no tiene un formato válido' })
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: 'La Rioja Capital', default: 'La Rioja' })
  @IsString()
  @IsOptional()
  localidad?: string;

  @ApiPropertyOptional({ example: 'Av. Facundo Quiroga 120' })
  @IsString()
  @IsOptional()
  direccion?: string;

  @ApiPropertyOptional({ example: 'Cliente referido por taller amigo' })
  @IsString()
  @IsOptional()
  notas?: string;
}
