import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, ValidateNested } from 'class-validator';

export class PushKeysDto {
  @ApiProperty({ description: 'Clave pública P-256 ECDH del navegador en Base64 URL-safe' })
  @IsString()
  @IsNotEmpty({ message: 'La clave p256dh es obligatoria.' })
  @MaxLength(256)
  p256dh!: string;

  @ApiProperty({ description: 'Secreto de autenticación del navegador en Base64 URL-safe' })
  @IsString()
  @IsNotEmpty({ message: 'La clave auth es obligatoria.' })
  @MaxLength(128)
  auth!: string;
}

export class SubscribePushDto {
  @ApiProperty({ description: 'URL HTTPS del servicio push del navegador' })
  @IsString()
  @IsNotEmpty({ message: 'El endpoint es obligatorio.' })
  @MaxLength(1024)
  endpoint!: string;

  @ApiProperty({ type: PushKeysDto })
  @ValidateNested()
  @Type(() => PushKeysDto)
  keys!: PushKeysDto;
}

export class UnsubscribePushDto {
  @ApiProperty({ description: 'Endpoint a dar de baja' })
  @IsString()
  @IsNotEmpty({ message: 'El endpoint es obligatorio.' })
  @MaxLength(1024)
  endpoint!: string;
}
