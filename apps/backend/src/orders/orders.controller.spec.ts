import { HttpException, HttpStatus } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RolUsuario } from '@prisma/client';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ClientDecisionEnum } from './dto/confirm-quote.dto';

describe('OrdersController - Public Tracking, Confirm Rate Limit & RBAC', () => {
  it('debe permitir hasta 20 consultas por IP y responder 429 en la consulta 21', async () => {
    const ordersServiceMock = {
      trackPublicByPatente: jest.fn().mockResolvedValue({ found: false }),
    } as unknown as OrdersService;

    const controller = new OrdersController(ordersServiceMock);

    for (let i = 0; i < 20; i++) {
      const res = await controller.trackPublicByPatente('AA 123 BB', '190.10.20.30');
      expect(res).toEqual({ found: false });
    }

    await expect(
      controller.trackPublicByPatente('AA 123 BB', '190.10.20.30'),
    ).rejects.toThrow(HttpException);

    try {
      await controller.trackPublicByPatente('AA 123 BB', '190.10.20.30');
    } catch (err) {
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    }
  });

  it('debe aplicar rate limit en confirmPublicOrder tras 15 intentos por IP', async () => {
    const ordersServiceMock = {
      confirmPublicOrder: jest.fn().mockResolvedValue({ success: true }),
    } as unknown as OrdersService;

    const controller = new OrdersController(ordersServiceMock);
    const payload = {
      decision: ClientDecisionEnum.SI,
      motivosAprobadosIds: ['m1'],
      firmaBase64: 'data:image/png;base64,iVBORw0KGgo=',
    };

    for (let i = 0; i < 15; i++) {
      await controller.confirmPublicOrder('tok-1', payload, '181.44.20.1', 'UA');
    }

    await expect(
      controller.confirmPublicOrder('tok-1', payload, '181.44.20.1', 'UA'),
    ).rejects.toThrow(HttpException);
  });

  it('debe exigir RolUsuario.ADMIN y RolesGuard en stats/monthly, stats/export-csv y DELETE payments', () => {
    const protectedMethods: Array<keyof OrdersController> = [
      'getMonthlyStats',
      'exportMonthlyCsv',
      'deleteOrderPayment',
    ];

    for (const methodName of protectedMethods) {
      const target = OrdersController.prototype[methodName] as object;
      const roles = Reflect.getMetadata(ROLES_KEY, target) as RolUsuario[] | undefined;
      const guards = Reflect.getMetadata(GUARDS_METADATA, target) as unknown[] | undefined;
      expect(roles).toEqual([RolUsuario.ADMIN]);
      expect(guards).toContain(RolesGuard);
    }
  });
});
