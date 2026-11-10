import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignTitularDto {
  @ApiProperty({ example: 'uuid-vehiculo', description: 'ID del vehículo' })
  @IsString()
  @IsNotEmpty({ message: 'El ID del vehículo es obligatorio' })
  vehiculoId: string;

  @ApiProperty({ example: 'uuid-cliente', description: 'ID del nuevo cliente titular' })
  @IsString()
  @IsNotEmpty({ message: 'El ID del cliente es obligatorio' })
  clienteId: string;
}
