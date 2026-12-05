import { IsBoolean, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RolUsuario } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: 'carlos@mecanicagordillo.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Carlos Méndez' })
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @ApiProperty({ example: 'ClaveSegura2026!' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ enum: RolUsuario, default: RolUsuario.MECANICO })
  @IsEnum(RolUsuario)
  @IsOptional()
  rol?: RolUsuario = RolUsuario.MECANICO;
}

export class UpdateUserDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nombre?: string;

  @ApiPropertyOptional({ enum: RolUsuario })
  @IsEnum(RolUsuario)
  @IsOptional()
  rol?: RolUsuario;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  activo?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @MinLength(6)
  @IsOptional()
  password?: string;
}
