import { HttpException, HttpStatus } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RolUsuario } from '@prisma/client';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AnunciosController } from './anuncios.controller';
import { AnunciosService } from './anuncios.service';

describe('AnunciosController — RBAC, @Public() & Rate Limit', () => {
  it('restringe publish, archive, remove y sendPush exclusivamente a RolUsuario.ADMIN con RolesGuard', () => {
    const adminOnlyMethods: Array<keyof AnunciosController> = [
      'publish',
      'archive',
      'remove',
      'sendPush',
    ];

    for (const methodName of adminOnlyMethods) {
      const target = AnunciosController.prototype[methodName] as object;
      const roles = Reflect.getMetadata(ROLES_KEY, target) as RolUsuario[] | undefined;
      const guards = Reflect.getMetadata(GUARDS_METADATA, target) as unknown[] | undefined;

      expect(roles).toEqual([RolUsuario.ADMIN]);
      expect(guards).toContain(RolesGuard);
    }
  });

  it('marca findPublicActive como @Public() y aplica rate limit tras 60 consultas por IP', () => {
    const target = AnunciosController.prototype.findPublicActive as object;
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, target)).toBe(true);

    const serviceMock = {
      findPublicActive: jest.fn().mockResolvedValue([]),
    } as unknown as AnunciosService;

    const controller = new AnunciosController(serviceMock);
    for (let i = 0; i < 60; i++) {
      controller.findPublicActive('190.10.10.1');
    }

    try {
      controller.findPublicActive('190.10.10.1');
      fail('Debió lanzar HttpException 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    }
  });
});
