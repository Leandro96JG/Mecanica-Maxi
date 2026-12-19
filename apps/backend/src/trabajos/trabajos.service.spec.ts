import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CategoriaTrabajo, EtapaFotoTrabajo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import {
  MAX_FOTOS_POR_TRABAJO,
  PUBLIC_TRABAJO_SELECT,
  TrabajosService,
} from './trabajos.service';

describe('TrabajosService', () => {
  let service: TrabajosService;

  const prismaMock = {
    trabajoRealizado: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    trabajoFoto: {
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    ordenServicio: {
      findUnique: jest.fn(),
    },
    evidenciaFoto: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mediaServiceMock = {
    uploadImageBuffer: jest.fn(),
    destroyAsset: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => Promise<unknown>) => callback(prismaMock),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrabajosService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: MediaService, useValue: mediaServiceMock },
      ],
    }).compile();

    service = module.get<TrabajosService>(TrabajosService);
  });

  describe('findPublic (Zero-Trust)', () => {
    it('filtra por publicado=true y al menos 1 foto, usando proyección pública sin PII ni ordenId', async () => {
      prismaMock.trabajoRealizado.findMany.mockResolvedValue([
        {
          id: 't-1',
          titulo: 'Cambio de distribución',
          descripcion: 'Kit completo + bomba de agua',
          vehiculo: 'VW Gol Trend 2018',
          categoria: CategoriaTrabajo.DISTRIBUCION,
          destacado: true,
          createdAt: new Date('2026-12-19T12:00:00Z'),
          fotos: [
            {
              id: 'f-1',
              url: 'https://res.cloudinary.com/demo/image/upload/v1/foto.webp',
              etiqueta: EtapaFotoTrabajo.DESPUES,
              esPortada: true,
              ordenVisual: 0,
            },
          ],
        },
      ]);
      prismaMock.trabajoRealizado.count.mockResolvedValue(1);

      const res = await service.findPublic({
        page: 1,
        limit: 6,
        categoria: CategoriaTrabajo.DISTRIBUCION,
        q: 'Gol',
      });

      expect(prismaMock.trabajoRealizado.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            publicado: true,
            fotos: { some: {} },
            categoria: CategoriaTrabajo.DISTRIBUCION,
          }),
          select: PUBLIC_TRABAJO_SELECT,
          skip: 0,
          take: 6,
        }),
      );

      // Verificación explícita de proyección Zero-Trust
      expect(Object.keys(PUBLIC_TRABAJO_SELECT)).not.toContain('ordenId');
      expect(Object.keys(PUBLIC_TRABAJO_SELECT)).not.toContain('creadoPorId');
      expect(Object.keys(PUBLIC_TRABAJO_SELECT.fotos.select)).not.toContain('publicId');
      expect(Object.keys(PUBLIC_TRABAJO_SELECT.fotos.select)).not.toContain('evidenciaFotoId');

      expect(res.total).toBe(1);
      expect(res.totalPages).toBe(1);
      expect(res.items[0].titulo).toBe('Cambio de distribución');
    });
  });

  describe('create', () => {
    it('crea un trabajo independiente con trim y valores por defecto', async () => {
      prismaMock.trabajoRealizado.create.mockResolvedValue({
        id: 't-free',
        titulo: 'Frenos delanteros',
        vehiculo: 'Ford Fiesta 2016',
        fotos: [],
      });

      await service.create(
        {
          titulo: '  Frenos delanteros  ',
          vehiculo: '  Ford Fiesta 2016  ',
          descripcion: '   ',
          categoria: CategoriaTrabajo.FRENOS,
        },
        'user-1',
      );

      expect(prismaMock.trabajoRealizado.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            titulo: 'Frenos delanteros',
            vehiculo: 'Ford Fiesta 2016',
            descripcion: null,
            categoria: CategoriaTrabajo.FRENOS,
            publicado: true,
            destacado: false,
            ordenId: null,
            creadoPorId: 'user-1',
          }),
        }),
      );
    });

    it('rechaza evidencias si no se especifica ordenId', async () => {
      await expect(
        service.create({
          titulo: 'Service completo',
          evidencias: [{ evidenciaFotoId: 'ev-1' }],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si una evidencia no pertenece a la orden indicada', async () => {
      prismaMock.ordenServicio.findUnique.mockResolvedValue({ id: 'ord-1' });
      prismaMock.evidenciaFoto.findMany.mockResolvedValue([
        { id: 'ev-1', url: 'https://cdn/1.webp' },
      ]);

      await expect(
        service.create({
          titulo: 'Service completo',
          ordenId: 'ord-1',
          evidencias: [{ evidenciaFotoId: 'ev-1' }, { evidenciaFotoId: 'ev-ajena' }],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('crea un trabajo desde orden reutilizando evidencias sin copiar publicId', async () => {
      prismaMock.ordenServicio.findUnique.mockResolvedValue({ id: 'ord-1' });
      prismaMock.evidenciaFoto.findMany.mockResolvedValue([
        { id: 'ev-1', url: 'https://cdn/antes.webp' },
        { id: 'ev-2', url: 'https://cdn/despues.webp' },
      ]);
      prismaMock.trabajoRealizado.create.mockResolvedValue({ id: 't-ord' });

      await service.create(
        {
          titulo: 'Embrague nuevo',
          ordenId: 'ord-1',
          evidencias: [
            { evidenciaFotoId: 'ev-1', etiqueta: EtapaFotoTrabajo.ANTES },
            {
              evidenciaFotoId: 'ev-2',
              etiqueta: EtapaFotoTrabajo.DESPUES,
              esPortada: true,
            },
          ],
        },
        'user-1',
      );

      expect(prismaMock.trabajoRealizado.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ordenId: 'ord-1',
            fotos: {
              create: [
                expect.objectContaining({
                  url: 'https://cdn/antes.webp',
                  publicId: null,
                  evidenciaFoto: { connect: { id: 'ev-1' } },
                  etiqueta: EtapaFotoTrabajo.ANTES,
                  esPortada: false,
                  ordenVisual: 0,
                }),
                expect.objectContaining({
                  url: 'https://cdn/despues.webp',
                  publicId: null,
                  evidenciaFoto: { connect: { id: 'ev-2' } },
                  etiqueta: EtapaFotoTrabajo.DESPUES,
                  esPortada: true,
                  ordenVisual: 1,
                }),
              ],
            },
          }),
        }),
      );
    });
  });

  describe('findAdmin (paginación acotada)', () => {
    it('aplica take=100 por defecto y respeta limit acotado a 200', async () => {
      prismaMock.trabajoRealizado.findMany.mockResolvedValue([]);

      await service.findAdmin({});
      expect(prismaMock.trabajoRealizado.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 100,
        }),
      );

      await service.findAdmin({ limit: 25 });
      expect(prismaMock.trabajoRealizado.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          take: 25,
        }),
      );

      await service.findAdmin({ limit: 500 });
      expect(prismaMock.trabajoRealizado.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          take: 200,
        }),
      );
    });
  });

  describe('update', () => {
    it('rechaza fotos con IDs duplicados con BadRequestException', async () => {
      prismaMock.trabajoRealizado.findUnique.mockResolvedValue({
        id: 't-1',
        fotos: [{ id: 'f-1' }, { id: 'f-2' }],
      });

      await expect(
        service.update('t-1', {
          fotos: [
            { id: 'f-1', ordenVisual: 0 },
            { id: 'f-1', ordenVisual: 1 },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('uploadPhoto', () => {
    const fakeFile = {
      buffer: Buffer.from('fake-webp'),
      mimetype: 'image/webp',
    } as Express.Multer.File;

    it('rechaza si el trabajo ya alcanzó el máximo de 6 fotos', async () => {
      prismaMock.trabajoRealizado.findUnique.mockResolvedValue({
        id: 't-1',
        _count: { fotos: MAX_FOTOS_POR_TRABAJO },
      });

      await expect(service.uploadPhoto('t-1', fakeFile)).rejects.toThrow(
        BadRequestException,
      );
      expect(mediaServiceMock.uploadImageBuffer).not.toHaveBeenCalled();
    });

    it('sube a Cloudinary bajo mecanica-gordillo/trabajos/:id y marca portada si es la primera foto', async () => {
      prismaMock.trabajoRealizado.findUnique.mockResolvedValue({
        id: 't-1',
        _count: { fotos: 0 },
      });
      prismaMock.trabajoFoto.count.mockResolvedValue(0);
      mediaServiceMock.uploadImageBuffer.mockResolvedValue({
        url: 'https://cdn/nueva.webp',
        publicId: 'mecanica-gordillo/trabajos/t-1/nueva',
        bytes: 12000,
      });
      prismaMock.trabajoFoto.create.mockResolvedValue({ id: 'f-new' });

      await service.uploadPhoto('t-1', fakeFile, {
        etiqueta: EtapaFotoTrabajo.DESPUES,
      });

      expect(mediaServiceMock.uploadImageBuffer).toHaveBeenCalledWith(
        fakeFile.buffer,
        'mecanica-gordillo/trabajos/t-1',
        'image/webp',
      );
      expect(prismaMock.trabajoFoto.count).toHaveBeenCalledWith({
        where: { trabajoId: 't-1' },
      });
      expect(prismaMock.trabajoFoto.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            trabajoId: 't-1',
            publicId: 'mecanica-gordillo/trabajos/t-1/nueva',
            evidenciaFotoId: null,
            esPortada: true,
            etiqueta: EtapaFotoTrabajo.DESPUES,
            ordenVisual: 0,
          }),
        }),
      );
    });

    it('re-verifica el límite dentro de $transaction y limpia el asset huérfano en Cloudinary ante concurrencia', async () => {
      prismaMock.trabajoRealizado.findUnique.mockResolvedValue({
        id: 't-1',
        _count: { fotos: MAX_FOTOS_POR_TRABAJO - 1 },
      });
      mediaServiceMock.uploadImageBuffer.mockResolvedValue({
        url: 'https://cdn/huerfana.webp',
        publicId: 'mecanica-gordillo/trabajos/t-1/huerfana',
        bytes: 12000,
      });
      // Otro upload concurrente ya completó la foto #6 antes de abrir esta transacción
      prismaMock.trabajoFoto.count.mockResolvedValue(MAX_FOTOS_POR_TRABAJO);
      mediaServiceMock.destroyAsset.mockResolvedValue(undefined);

      await expect(service.uploadPhoto('t-1', fakeFile)).rejects.toThrow(
        BadRequestException,
      );

      expect(prismaMock.trabajoFoto.create).not.toHaveBeenCalled();
      expect(mediaServiceMock.destroyAsset).toHaveBeenCalledWith(
        'mecanica-gordillo/trabajos/t-1/huerfana',
      );
    });
  });

  describe('protección de EvidenciaFoto al borrar', () => {
    it('remove() destruye en Cloudinary SOLO fotos propias (sin evidenciaFotoId)', async () => {
      prismaMock.trabajoRealizado.findUnique.mockResolvedValue({
        id: 't-1',
        fotos: [
          {
            publicId: 'mecanica-gordillo/trabajos/t-1/propia',
            evidenciaFotoId: null,
          },
          {
            publicId: 'mecanica-gordillo/ordenes/202612190001/evidencias/ajena',
            evidenciaFotoId: 'ev-1',
          },
          {
            publicId: null,
            evidenciaFotoId: 'ev-2',
          },
        ],
      });
      prismaMock.trabajoRealizado.delete.mockResolvedValue({ id: 't-1' });
      mediaServiceMock.destroyAsset.mockResolvedValue(undefined);

      const res = await service.remove('t-1');

      expect(res).toEqual({ deleted: true, id: 't-1' });
      expect(mediaServiceMock.destroyAsset).toHaveBeenCalledTimes(1);
      expect(mediaServiceMock.destroyAsset).toHaveBeenCalledWith(
        'mecanica-gordillo/trabajos/t-1/propia',
      );
    });

    it('removePhoto() no llama destroyAsset cuando la foto viene de una orden', async () => {
      prismaMock.trabajoFoto.findFirst
        .mockResolvedValueOnce({
          id: 'f-1',
          publicId: null,
          evidenciaFotoId: 'ev-1',
          esPortada: true,
        })
        .mockResolvedValueOnce({ id: 'f-2' });

      await service.removePhoto('t-1', 'f-1');

      expect(prismaMock.trabajoFoto.delete).toHaveBeenCalledWith({ where: { id: 'f-1' } });
      expect(prismaMock.trabajoFoto.update).toHaveBeenCalledWith({
        where: { id: 'f-2' },
        data: { esPortada: true },
      });
      expect(mediaServiceMock.destroyAsset).not.toHaveBeenCalled();
    });

    it('findPublicById lanza NotFoundException si no existe o está oculto', async () => {
      prismaMock.trabajoRealizado.findFirst.mockResolvedValue(null);
      await expect(service.findPublicById('no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
