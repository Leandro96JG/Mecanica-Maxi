import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { PrismaService } from '../prisma/prisma.service';
import { TipoEvidencia } from '@prisma/client';

const CLOUDINARY_PLACEHOLDERS = new Set([
  'demo',
  '123456789',
  'tu_cloud_name',
  'tu_api_key',
  'tu_api_secret',
]);

const CLOUDINARY_UPLOAD_TIMEOUT_MS = 25_000;
const CLOUDINARY_DESTROY_TIMEOUT_MS = 10_000;

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private isCloudinaryConfigured = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const cleanEnv = (val?: string): string =>
      (val ?? '').trim().replace(/^['"]|['"]$/g, '').trim();

    let cloudName = cleanEnv(this.configService.get<string>('CLOUDINARY_CLOUD_NAME'));
    let apiKey = cleanEnv(this.configService.get<string>('CLOUDINARY_API_KEY'));
    let apiSecret = cleanEnv(this.configService.get<string>('CLOUDINARY_API_SECRET'));

    const cloudinaryUrl = cleanEnv(this.configService.get<string>('CLOUDINARY_URL'));
    if ((!cloudName || !apiKey || !apiSecret) && cloudinaryUrl.startsWith('cloudinary://')) {
      try {
        const parsed = new URL(cloudinaryUrl);
        cloudName = cloudName || decodeURIComponent(parsed.hostname);
        apiKey = apiKey || decodeURIComponent(parsed.username);
        apiSecret = apiSecret || decodeURIComponent(parsed.password);
      } catch {
        this.logger.warn('⚠️ CLOUDINARY_URL tiene formato inválido; se ignora.');
      }
    }

    const hasValidCreds =
      Boolean(cloudName && apiKey && apiSecret) &&
      !CLOUDINARY_PLACEHOLDERS.has(cloudName) &&
      !CLOUDINARY_PLACEHOLDERS.has(apiKey) &&
      !CLOUDINARY_PLACEHOLDERS.has(apiSecret);

    if (hasValidCreds) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      this.isCloudinaryConfigured = true;
      this.logger.log(`☁️ Cloudinary SDK configurado exitosamente para cloud "${cloudName}".`);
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
      let settled = false;
      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

      const clearTimer = () => {
        if (timeoutHandle !== undefined) {
          clearTimeout(timeoutHandle);
          timeoutHandle = undefined;
        }
      };

      const fail = (err: unknown) => {
        if (settled) return;
        settled = true;
        clearTimer();
        const errObj = err as { message?: string; http_code?: number; name?: string } | null;
        const httpCode = errObj?.http_code;
        const detail =
          errObj?.message ||
          (err instanceof Error ? err.message : (() => {
            try {
              return JSON.stringify(err);
            } catch {
              return String(err);
            }
          })());

        this.logger.error(
          `Error subiendo imagen a Cloudinary (${folder}) [HTTP ${httpCode ?? 'N/A'}]: ${detail}`,
        );
        if (httpCode === 401) {
          this.logger.error(
            'Verificar credenciales CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en el entorno.',
          );
        }

        reject(
          new BadGatewayException(
            'No se pudo almacenar la imagen en el servidor multimedia. Intentá nuevamente.',
          ),
        );
      };

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
        },
        (error, result: UploadApiResponse | undefined) => {
          if (error) return fail(error);
          if (!result) return fail(new Error('Respuesta vacía de Cloudinary'));
          if (settled) return;
          settled = true;
          clearTimer();
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            bytes: result.bytes,
          });
        },
      );

      timeoutHandle = setTimeout(() => {
        if (typeof uploadStream.destroy === 'function') {
          uploadStream.destroy();
        }
        fail(new Error('Tiempo de espera agotado al subir la imagen a Cloudinary'));
      }, CLOUDINARY_UPLOAD_TIMEOUT_MS);

      uploadStream.on('error', fail);
      uploadStream.end(buffer);
    });
  }

  /**
   * Sube un buffer genérico de imagen a Cloudinary (o Data URL en desarrollo).
   */
  async uploadImageBuffer(
    buffer: Buffer,
    folder: string,
    mimetype?: string,
  ): Promise<{ url: string; publicId: string; bytes: number }> {
    const format: 'webp' | 'png' = mimetype === 'image/png' ? 'png' : 'webp';
    return this.uploadBuffer(buffer, folder, format);
  }

  /**
   * Elimina de forma best-effort un recurso de Cloudinary a partir de su publicId.
   */
  async destroyAsset(publicId: string): Promise<void> {
    if (!this.isCloudinaryConfigured || !publicId || publicId.includes('/mock_')) {
      return;
    }
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const destroyPromise = Promise.resolve(cloudinary.uploader.destroy(publicId));
      destroyPromise.catch(() => undefined);

      await Promise.race([
        destroyPromise,
        new Promise<never>((_resolve, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error(`Timeout eliminando ${publicId} en Cloudinary`));
          }, CLOUDINARY_DESTROY_TIMEOUT_MS);
        }),
      ]);
    } catch (err) {
      this.logger.warn(`No se pudo eliminar ${publicId} en Cloudinary: ${String(err)}`);
    } finally {
      if (timeoutHandle !== undefined) {
        clearTimeout(timeoutHandle);
      }
    }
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

  private parseBase64Image(base64Data: string): Buffer {
    const trimmed = (base64Data || '').trim();
    const base64Clean = trimmed.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    if (!base64Clean) {
      throw new BadRequestException('La firma digital enviada está vacía.');
    }

    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0) {
      throw new BadRequestException('La firma digital enviada es inválida o está corrupta.');
    }
    return buffer;
  }

  /**
   * Sube una firma digital a Cloudinary (fuera de la transacción de base de datos)
   * y devuelve la URL segura final (o dataURL en desarrollo).
   */
  async uploadSignatureImage(codigoOrden: string, base64Data: string): Promise<string> {
    const buffer = this.parseBase64Image(base64Data);
    const folder = `mecanica-gordillo/ordenes/${codigoOrden.replace('#', '')}/firmas`;
    const result = await this.uploadBuffer(buffer, folder, 'png');
    return result.url;
  }

  /**
   * Elimina de forma best-effort un recurso de Cloudinary a partir de su URL segura.
   */
  async deleteAssetByUrl(url: string): Promise<void> {
    if (!this.isCloudinaryConfigured || !url.includes('res.cloudinary.com')) return;
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
    if (!match?.[1]) return;
    try {
      await cloudinary.uploader.destroy(match[1]);
    } catch (err) {
      this.logger.warn(`No se pudo limpiar recurso huérfano ${match[1]}: ${String(err)}`);
    }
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

    const buffer = this.parseBase64Image(base64Data);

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
