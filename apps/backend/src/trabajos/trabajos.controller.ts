import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Ip,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { RolUsuario } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { IpRateLimiter } from '../common/utils/ip-rate-limiter';
import {
  CreateTrabajoDto,
  ListTrabajosAdminQueryDto,
  ListTrabajosPublicQueryDto,
  UpdateTrabajoDto,
  UploadTrabajoFotoQueryDto,
} from './dto/trabajos.dto';
import { TrabajosService } from './trabajos.service';

const ALLOWED_IMAGE_MIME = /^image\/(jpeg|jpg|png|webp|gif|heic|heif)$/i;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

interface AuthenticatedRequest {
  user?: {
    id?: string;
    rol?: RolUsuario;
  };
}

@Controller('trabajos')
export class TrabajosController {
  private readonly publicLimiter = new IpRateLimiter(
    60,
    15 * 60 * 1000,
    1000,
    'Demasiadas consultas a la galería. Intentá en unos minutos.',
  );

  constructor(private readonly trabajosService: TrabajosService) {}

  @Public()
  @Get('public')
  getPublic(@Query() query: ListTrabajosPublicQueryDto, @Ip() ip: string) {
    this.publicLimiter.consume(ip || 'unknown');
    return this.trabajosService.findPublic(query);
  }

  @Public()
  @Get('public/:id')
  getPublicById(@Param('id') id: string, @Ip() ip: string) {
    this.publicLimiter.consume(ip || 'unknown');
    return this.trabajosService.findPublicById(id);
  }

  @Get()
  findAdmin(@Query() query: ListTrabajosAdminQueryDto) {
    return this.trabajosService.findAdmin(query);
  }

  @Post()
  create(@Body() dto: CreateTrabajoDto, @Request() req: AuthenticatedRequest) {
    return this.trabajosService.create(dto, req.user?.id);
  }

  @Post(':id/fotos')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_IMAGE_MIME.test(file.mimetype)) {
          return cb(
            new BadRequestException(
              'Formato de imagen no soportado. Usá JPG, PNG, WebP o HEIC.',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  uploadPhoto(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Query() query: UploadTrabajoFotoQueryDto,
  ) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo de imagen.');
    }
    return this.trabajosService.uploadPhoto(id, file, {
      etiqueta: query.etiqueta,
      esPortada: query.esPortada,
    });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTrabajoDto) {
    return this.trabajosService.update(id, dto);
  }

  @Delete(':id/fotos/:fotoId')
  removePhoto(@Param('id') id: string, @Param('fotoId') fotoId: string) {
    return this.trabajosService.removePhoto(id, fotoId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  remove(@Param('id') id: string) {
    return this.trabajosService.remove(id);
  }
}
