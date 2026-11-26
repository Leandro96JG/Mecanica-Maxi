import {
  Controller,
  Post,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  Body,
  UseGuards,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBearerAuth, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { TipoEvidencia } from '@prisma/client';

@ApiTags('Multimedia & Cloudinary (Evidencias y Firmas)')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('upload/:ordenId')
  @ApiOperation({ summary: 'Subir fotografía WebP de evidencia comprimida en cliente a Cloudinary' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'tipo', enum: TipoEvidencia, required: false, example: TipoEvidencia.INGRESO })
  @ApiQuery({ name: 'descripcion', required: false })
  @UseInterceptors(FileInterceptor('file'))
  async uploadEvidence(
    @Param('ordenId') ordenId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('tipo') tipo?: TipoEvidencia,
    @Query('descripcion') descripcion?: string,
  ) {
    if (!file) {
      throw new BadRequestException('El archivo de imagen es obligatorio');
    }
    return this.mediaService.uploadEvidence(ordenId, file, tipo || TipoEvidencia.INGRESO, descripcion);
  }

  @Public()
  @Post('signature/:ordenId')
  @ApiOperation({ summary: 'Subir firma táctil del cliente en PNG a Cloudinary' })
  @ApiResponse({ status: 200, description: 'Firma subida exitosamente' })
  async uploadSignature(
    @Param('ordenId') ordenId: string,
    @Body('firmaBase64') firmaBase64: string,
  ) {
    if (!firmaBase64) {
      throw new BadRequestException('El campo firmaBase64 es obligatorio');
    }
    return this.mediaService.uploadSignature(ordenId, firmaBase64);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete('evidences/:id')
  @ApiOperation({ summary: 'Eliminar una fotografía de evidencia registrada' })
  async deleteEvidence(@Param('id') id: string) {
    return this.mediaService.deleteEvidence(id);
  }
}
