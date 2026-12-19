import { Reflector } from '@nestjs/core';
import { RolUsuario } from '@prisma/client';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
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
