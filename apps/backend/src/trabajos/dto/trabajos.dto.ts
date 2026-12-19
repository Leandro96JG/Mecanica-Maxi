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
import { Transform, TransformFnParams, Type } from 'class-transformer';
import { CategoriaTrabajo, EtapaFotoTrabajo } from '@prisma/client';

const parseOptionalBoolean = ({
  obj,
  key,
  value,
}: TransformFnParams): boolean | undefined => {
  const source =
    obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, key)
      ? (obj as Record<string, unknown>)[key]
      : value;
  if (source === undefined || source === null || source === '') return undefined;
  if (typeof source === 'boolean') return source;
  if (source === 'true' || source === '1') return true;
  if (source === 'false' || source === '0') return false;
  return source as boolean;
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
  @ArrayMaxSize(6)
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

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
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
