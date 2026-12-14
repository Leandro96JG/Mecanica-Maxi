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
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolUsuario, TipoEvidencia } from '@prisma/client';

const ALLOWED_IMAGE_MIME = /^image\/(jpeg|jpg|png|webp|gif|heic|heif)$/i;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

@ApiTags('Multimedia & Cloudinary (Evidencias y Firmas)')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload/:ordenId')
  @ApiOperation({ summary: 'Subir fotografía WebP de evidencia comprimida en cliente a Cloudinary' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'tipo', enum: TipoEvidencia, required: false, example: TipoEvidencia.INGRESO })
  @ApiQuery({ name: 'descripcion', required: false })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_IMAGE_MIME.test(file.mimetype || '')) {
          return cb(new BadRequestException('Solo se permiten imágenes (JPEG, PNG, WebP, GIF, HEIC)'), false);
        }
        cb(null, true);
      },
    }),
  )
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

  @Post('signature/:ordenId')
  @ApiOperation({ summary: 'Subir firma administrativa en PNG a Cloudinary' })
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

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Delete('evidences/:id')
  @ApiOperation({ summary: 'Eliminar una fotografía de evidencia registrada' })
  async deleteEvidence(@Param('id') id: string) {
    return this.mediaService.deleteEvidence(id);
  }
}
