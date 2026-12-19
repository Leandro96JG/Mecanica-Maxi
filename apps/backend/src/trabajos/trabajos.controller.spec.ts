import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolUsuario } from '@prisma/client';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import {
  ListTrabajosAdminQueryDto,
  UpdateTrabajoDto,
  UploadTrabajoFotoQueryDto,
} from './dto/trabajos.dto';
import { TrabajosController } from './trabajos.controller';

describe('TrabajosController (RBAC & Public metadata)', () => {
  const reflector = new Reflector();

  it('marca getPublic y getPublicById como @Public()', () => {
    expect(
      reflector.get<boolean>(IS_PUBLIC_KEY, TrabajosController.prototype.getPublic),
    ).toBe(true);
    expect(
      reflector.get<boolean>(IS_PUBLIC_KEY, TrabajosController.prototype.getPublicById),
    ).toBe(true);
  });

  it('no marca como públicas las rutas administrativas', () => {
    expect(
      reflector.get<boolean>(IS_PUBLIC_KEY, TrabajosController.prototype.findAdmin),
    ).toBeUndefined();
    expect(
      reflector.get<boolean>(IS_PUBLIC_KEY, TrabajosController.prototype.create),
    ).toBeUndefined();
    expect(
      reflector.get<boolean>(IS_PUBLIC_KEY, TrabajosController.prototype.update),
    ).toBeUndefined();
    expect(
      reflector.get<boolean>(IS_PUBLIC_KEY, TrabajosController.prototype.remove),
    ).toBeUndefined();
  });

  it('restringe DELETE /trabajos/:id exclusivamente a RolUsuario.ADMIN', () => {
    expect(
      reflector.get<RolUsuario[]>(ROLES_KEY, TrabajosController.prototype.remove),
    ).toEqual([RolUsuario.ADMIN]);
  });
});

describe('Trabajos DTOs con ValidationPipe de main.ts', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  });

  it('transforma esPortada="false" a false, "true" a true y undefined a undefined', async () => {
    const asFalse = (await pipe.transform(
      { esPortada: 'false' },
      { type: 'query', metatype: UploadTrabajoFotoQueryDto },
    )) as UploadTrabajoFotoQueryDto;
    expect(asFalse.esPortada).toBe(false);

    const asZero = (await pipe.transform(
      { esPortada: '0' },
      { type: 'query', metatype: UploadTrabajoFotoQueryDto },
    )) as UploadTrabajoFotoQueryDto;
    expect(asZero.esPortada).toBe(false);

    const asTrue = (await pipe.transform(
      { esPortada: 'true' },
      { type: 'query', metatype: UploadTrabajoFotoQueryDto },
    )) as UploadTrabajoFotoQueryDto;
    expect(asTrue.esPortada).toBe(true);

    const asUndefined = (await pipe.transform(
      {},
      { type: 'query', metatype: UploadTrabajoFotoQueryDto },
    )) as UploadTrabajoFotoQueryDto;
    expect(asUndefined.esPortada).toBeUndefined();
  });

  it('valida limit en ListTrabajosAdminQueryDto entre 1 y 200', async () => {
    const valid = (await pipe.transform(
      { limit: '50' },
      { type: 'query', metatype: ListTrabajosAdminQueryDto },
    )) as ListTrabajosAdminQueryDto;
    expect(valid.limit).toBe(50);

    await expect(
      pipe.transform(
        { limit: '201' },
        { type: 'query', metatype: ListTrabajosAdminQueryDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rechaza UpdateTrabajoDto con más de 6 fotos', async () => {
    const sevenPhotos = Array.from({ length: 7 }, (_, i) => ({
      id: `00000000-0000-4000-8000-00000000000${i + 1}`,
      ordenVisual: i,
    }));

    await expect(
      pipe.transform(
        { fotos: sevenPhotos },
        { type: 'body', metatype: UpdateTrabajoDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
