import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter } from 'events';
import { v2 as cloudinary } from 'cloudinary';
import { MediaService } from './media.service';
import { PrismaService } from '../prisma/prisma.service';

describe('MediaService', () => {
  const createConfigService = (values: Record<string, string | undefined>) =>
    ({
      get: jest.fn((key: string) => values[key]),
    }) as unknown as ConfigService;

  const prismaMock = {} as unknown as PrismaService;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('debe activar modo mock fallback cuando las credenciales son placeholders de .env.example', async () => {
    const service = new MediaService(
      createConfigService({
        CLOUDINARY_CLOUD_NAME: 'tu_cloud_name',
        CLOUDINARY_API_KEY: 'tu_api_key',
        CLOUDINARY_API_SECRET: 'tu_api_secret',
      }),
      prismaMock,
    );

    const url = await service.uploadSignatureImage('#202612130001', 'data:image/png;base64,iVBORw0KGgo=');
    expect(url.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('debe subir a Cloudinary enviando solo folder y resource_type sin parámetros conflictivos', async () => {
    let capturedOptions: Record<string, unknown> | undefined;

    jest.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(((
      options: Record<string, unknown>,
      cb: (err: unknown, res?: unknown) => void,
    ) => {
      capturedOptions = options;
      const stream = new EventEmitter() as EventEmitter & { end: (buf: Buffer) => void };
      stream.end = () => {
        cb(null, {
          secure_url: 'https://res.cloudinary.com/real-cloud/image/upload/v1/firma.png',
          public_id: 'mecanica-gordillo/ordenes/202612130001/firmas/firma',
          bytes: 1200,
        });
      };
      return stream as never;
    }) as never);

    const service = new MediaService(
      createConfigService({
        CLOUDINARY_CLOUD_NAME: ' "real-cloud" ',
        CLOUDINARY_API_KEY: '9988776655',
        CLOUDINARY_API_SECRET: 'secret-real',
      }),
      prismaMock,
    );

    const url = await service.uploadSignatureImage('#202612130001', 'data:image/x-png;base64,iVBORw0KGgo=');

    expect(url).toBe('https://res.cloudinary.com/real-cloud/image/upload/v1/firma.png');
    expect(capturedOptions).toEqual({
      folder: 'mecanica-gordillo/ordenes/202612130001/firmas',
      resource_type: 'image',
    });
  });

  it('debe aceptar CLOUDINARY_URL y convertir errores planos HTTP 401 en BadGatewayException con log claro', async () => {
    jest.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(((
      _options: Record<string, unknown>,
      cb: (err: unknown, res?: unknown) => void,
    ) => {
      const stream = new EventEmitter() as EventEmitter & { end: (buf: Buffer) => void };
      stream.end = () => cb({ http_code: 401, message: 'Invalid Signature', name: 'Error' });
      return stream as never;
    }) as never);

    const service = new MediaService(
      createConfigService({
        CLOUDINARY_URL: 'cloudinary://9988776655:secret-real@real-cloud',
      }),
      prismaMock,
    );

    const loggerErrorSpy = jest.spyOn(
      (service as unknown as { logger: { error: (m: string) => void } }).logger,
      'error',
    );

    await expect(
      service.uploadSignatureImage('#202612130001', 'data:image/png;base64,iVBORw0KGgo='),
    ).rejects.toThrow(BadGatewayException);

    expect(loggerErrorSpy).toHaveBeenCalledWith(expect.stringContaining('[HTTP 401]: Invalid Signature'));
  });

  it('debe convertir fallos de Cloudinary en BadGatewayException en lugar de error crudo 500', async () => {
    jest.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(((
      _options: Record<string, unknown>,
      cb: (err: unknown, res?: unknown) => void,
    ) => {
      const stream = new EventEmitter() as EventEmitter & { end: (buf: Buffer) => void };
      stream.end = () => cb(new Error('Invalid transformation component'));
      return stream as never;
    }) as never);

    const service = new MediaService(
      createConfigService({
        CLOUDINARY_CLOUD_NAME: 'real-cloud',
        CLOUDINARY_API_KEY: '9988776655',
        CLOUDINARY_API_SECRET: 'secret-real',
      }),
      prismaMock,
    );

    await expect(
      service.uploadSignatureImage('#202612130001', 'data:image/png;base64,iVBORw0KGgo='),
    ).rejects.toThrow(BadGatewayException);
  });

  it('debe rechazar firma base64 vacía o inválida con BadRequestException', async () => {
    const service = new MediaService(createConfigService({}), prismaMock);

    await expect(service.uploadSignatureImage('#202612130001', 'data:image/png;base64,')).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.uploadSignatureImage('#202612130001', '   ')).rejects.toThrow(BadRequestException);
  });
});
