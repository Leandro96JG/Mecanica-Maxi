import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CtaAnuncio, TipoAnuncio } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAnuncioDto {
  @ApiProperty({ maxLength: 100, example: '20% OFF en Service 10.000 KM' })
  @IsString()
  @IsNotEmpty({ message: 'El título es obligatorio.' })
  @MaxLength(100, { message: 'El título no puede superar los 100 caracteres.' })
  titulo!: string;

  @ApiProperty({ maxLength: 500 })
  @IsString()
  @IsNotEmpty({ message: 'El mensaje es obligatorio.' })
  @MaxLength(500, { message: 'El mensaje no puede superar los 500 caracteres.' })
  mensaje!: string;

  @ApiPropertyOptional({ enum: TipoAnuncio, default: TipoAnuncio.AVISO })
  @IsOptional()
  @IsEnum(TipoAnuncio)
  tipo?: TipoAnuncio;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  destacadoBanner?: boolean;

  @ApiPropertyOptional({ enum: CtaAnuncio, default: CtaAnuncio.NINGUNO })
  @IsOptional()
  @IsEnum(CtaAnuncio)
  ctaTipo?: CtaAnuncio;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60, { message: 'El texto del botón no puede superar los 60 caracteres.' })
  ctaTexto?: string;

  @ApiPropertyOptional({ description: 'Fecha ISO de vencimiento opcional' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de vigencia debe tener formato ISO válido.' })
  vigenteHasta?: string;
}

export class UpdateAnuncioDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El título no puede estar vacío.' })
  @MaxLength(100, { message: 'El título no puede superar los 100 caracteres.' })
  titulo?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El mensaje no puede estar vacío.' })
  @MaxLength(500, { message: 'El mensaje no puede superar los 500 caracteres.' })
  mensaje?: string;

  @ApiPropertyOptional({ enum: TipoAnuncio })
  @IsOptional()
  @IsEnum(TipoAnuncio)
  tipo?: TipoAnuncio;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  destacadoBanner?: boolean;

  @ApiPropertyOptional({ enum: CtaAnuncio })
  @IsOptional()
  @IsEnum(CtaAnuncio)
  ctaTipo?: CtaAnuncio;

  @ApiPropertyOptional({ maxLength: 60, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(60, { message: 'El texto del botón no puede superar los 60 caracteres.' })
  ctaTexto?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha de vigencia debe tener formato ISO válido.' })
  vigenteHasta?: string | null;
}

export class SendAnuncioPushDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  forceResend?: boolean;
}
