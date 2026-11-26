import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { PrismaService } from '../prisma/prisma.service';
import { TipoEvidencia } from '@prisma/client';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private isCloudinaryConfigured = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    if (cloudName && apiKey && apiSecret && apiKey !== '123456789' && cloudName !== 'demo') {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      this.isCloudinaryConfigured = true;
      this.logger.log('☁️ Cloudinary SDK configurado exitosamente para subidas reales.');
    } else {
      this.isCloudinaryConfigured = false;
      this.logger.warn('⚠️ Cloudinary no configurado o en credenciales demo. Se activó el modo Mock Fallback en desarrollo.');
    }
  }

  /**
   * Sube un buffer a Cloudinary o genera URL simulada en modo fallback.
   */
  private async uploadBuffer(
    buffer: Buffer,
    folder: string,
    format: 'webp' | 'png',
  ): Promise<{ url: string; publicId: string; bytes: number }> {
    if (!this.isCloudinaryConfigured) {
      const mockId = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      // En desarrollo local sin Cloudinary, devolver el Data URL real (WebP/PNG) para ver las fotos y firmas reales
      const mockUrl = `data:image/${format};base64,${buffer.toString('base64')}`;

      return {
        url: mockUrl,
        publicId: `${folder}/${mockId}`,
        bytes: buffer.length,
      };
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          format,
          transformation: [{ quality: 'auto:good' }, { fetch_format: 'auto' }],
        },
        (error, result: UploadApiResponse | undefined) => {
          if (error) return reject(error);
          if (!result) return reject(new Error('Respuesta vacía de Cloudinary'));
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            bytes: result.bytes,
          });
        },
      );

      uploadStream.end(buffer);
    });
  }

  /**
   * Sube una foto de evidencia tomada desde el celular del taller y la asocia a la orden.
   */
  async uploadEvidence(
    ordenId: string,
    file: Express.Multer.File,
    tipo: TipoEvidencia = TipoEvidencia.INGRESO,
    descripcion?: string,
  ) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id: ordenId },
      select: { id: true, codigoOrden: true },
    });

    if (!orden) throw new NotFoundException('Orden no encontrada');

    const validTipos = new Set<string>(Object.values(TipoEvidencia));
    const safeTipo: TipoEvidencia = validTipos.has(tipo) ? tipo : TipoEvidencia.INGRESO;

    const folder = `mecanica-gordillo/ordenes/${orden.codigoOrden.replace('#', '')}/evidencias`;
    const result = await this.uploadBuffer(file.buffer, folder, 'webp');

    return this.prisma.evidenciaFoto.create({
      data: {
        ordenId: orden.id,
        url: result.url,
        publicId: result.publicId,
        tipo: safeTipo,
        descripcion: descripcion || `Evidencia fotográfica (${safeTipo})`,
        pesoBytes: result.bytes,
      },
    });
  }

  /**
   * Sube una firma digital a Cloudinary (fuera de la transacción de base de datos)
   * y devuelve la URL segura final (o dataURL en desarrollo).
   */
  async uploadSignatureImage(codigoOrden: string, base64Data: string): Promise<string> {
    const base64Clean = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    const folder = `mecanica-gordillo/ordenes/${codigoOrden.replace('#', '')}/firmas`;
    const result = await this.uploadBuffer(buffer, folder, 'png');
    return result.url;
  }

  /**
   * Guarda o sube una firma digital del cliente asociada a una orden.
   */
  async uploadSignature(ordenId: string, base64Data: string) {
    const orden = await this.prisma.ordenServicio.findUnique({
      where: { id: ordenId },
      select: { id: true, codigoOrden: true },
    });

    if (!orden) throw new NotFoundException('Orden no encontrada');

    // Limpiar prefijo data URL si existe
    const base64Clean = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');

    const folder = `mecanica-gordillo/ordenes/${orden.codigoOrden.replace('#', '')}/firmas`;
    const result = await this.uploadBuffer(buffer, folder, 'png');

    return this.prisma.firmaCliente.upsert({
      where: { ordenId: orden.id },
      update: {
        firmaUrl: result.url,
        fechaHora: new Date(),
      },
      create: {
        ordenId: orden.id,
        firmaUrl: result.url,
        fechaHora: new Date(),
        motivosAprobadosSnapshot: [],
      },
    });
  }

  /**
   * Elimina una fotografía de evidencia (BD y Cloudinary si aplica).
   */
  async deleteEvidence(id: string) {
    const evidencia = await this.prisma.evidenciaFoto.findUnique({ where: { id } });
    if (!evidencia) throw new NotFoundException('Fotografía no encontrada');

    if (this.isCloudinaryConfigured && evidencia.publicId) {
      try {
        await cloudinary.uploader.destroy(evidencia.publicId);
      } catch (err) {
        this.logger.warn(`No se pudo eliminar ${evidencia.publicId} en Cloudinary: ${String(err)}`);
      }
    }

    await this.prisma.evidenciaFoto.delete({ where: { id } });
    return { deleted: true, id };
  }
}
