import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { MediaModule } from '../media/media.module';
import { TrabajosController } from './trabajos.controller';
import { TrabajosService } from './trabajos.service';

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [TrabajosController],
  providers: [TrabajosService],
  exports: [TrabajosService],
})
export class TrabajosModule {}
