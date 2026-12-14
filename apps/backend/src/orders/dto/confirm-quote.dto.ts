import { IsArray, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum ClientDecisionEnum {
  SI = 'SI',
  NO = 'NO',
}

export class ConfirmQuoteDto {
  @ApiProperty({ enum: ClientDecisionEnum, example: ClientDecisionEnum.SI, description: 'SI: Aprueba el trabajo | NO: Requiere revisión con el taller' })
  @IsEnum(ClientDecisionEnum)
  decision: ClientDecisionEnum;

  @ApiProperty({ type: [String], example: ['uuid-motivo-1'], description: 'Array de IDs de los motivos aprobados por el cliente' })
  @IsArray()
  @IsString({ each: true })
  motivosAprobadosIds: string[];

  @ApiProperty({ example: 'data:image/png;base64,iVBORw0KGgoAAAANSU...', description: 'Data URL o URL de la firma táctil digital' })
  @IsString()
  @IsNotEmpty({ message: 'La firma de conformidad es obligatoria para confirmar' })
  firmaBase64: string;
}
