import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { CategoriaTrabajo, EtapaFotoTrabajo } from '@prisma/client';

const parseOptionalBoolean = ({ value }: { value: unknown }): boolean | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return value as boolean;
};

export class TrabajoEvidenciaInputDto {
  @IsUUID()
  evidenciaFotoId!: string;

  @IsOptional()
  @IsEnum(EtapaFotoTrabajo)
  etiqueta?: EtapaFotoTrabajo | null;

  @IsOptional()
  @IsBoolean()
  esPortada?: boolean;
}

export class CreateTrabajoDto {
  @IsString()
  @MinLength(3)
  @MaxLength(140)
  titulo!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  descripcion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vehiculo?: string;

  @IsOptional()
  @IsEnum(CategoriaTrabajo)
  categoria?: CategoriaTrabajo;

  @IsOptional()
  @IsBoolean()
  publicado?: boolean;

  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  @IsOptional()
  @IsUUID()
  ordenId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => TrabajoEvidenciaInputDto)
  evidencias?: TrabajoEvidenciaInputDto[];
}

export class UpdateTrabajoFotoItemDto {
  @IsUUID()
  id!: string;

  @IsOptional()
  @IsEnum(EtapaFotoTrabajo)
  etiqueta?: EtapaFotoTrabajo | null;

  @IsOptional()
  @IsBoolean()
  esPortada?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  ordenVisual?: number;
}

export class UpdateTrabajoDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(140)
  titulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  descripcion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  vehiculo?: string | null;

  @IsOptional()
  @IsEnum(CategoriaTrabajo)
  categoria?: CategoriaTrabajo;

  @IsOptional()
  @IsBoolean()
  publicado?: boolean;

  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateTrabajoFotoItemDto)
  fotos?: UpdateTrabajoFotoItemDto[];
}

export class ListTrabajosPublicQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  limit?: number;

  @IsOptional()
  @IsEnum(CategoriaTrabajo)
  categoria?: CategoriaTrabajo;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}

export class ListTrabajosAdminQueryDto {
  @IsOptional()
  @IsIn(['todos', 'publicados', 'ocultos'])
  estado?: 'todos' | 'publicados' | 'ocultos';

  @IsOptional()
  @IsEnum(CategoriaTrabajo)
  categoria?: CategoriaTrabajo;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}

export class UploadTrabajoFotoQueryDto {
  @IsOptional()
  @IsEnum(EtapaFotoTrabajo)
  etiqueta?: EtapaFotoTrabajo;

  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean()
  esPortada?: boolean;
}
