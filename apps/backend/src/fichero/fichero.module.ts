import { Module } from '@nestjs/common';
import { FicheroService } from './fichero.service';
import { FicheroController } from './fichero.controller';

@Module({
  controllers: [FicheroController],
  providers: [FicheroService],
  exports: [FicheroService],
})
export class FicheroModule {}
