import { HttpException, HttpStatus } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EstadoMotivo, RolUsuario, TipoItem } from '@prisma/client';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ClientDecisionEnum } from './dto/confirm-quote.dto';
import { AddAdditionalMotivoDto, UpdateMotivoEstadoDto } from './dto/update-order.dto';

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

  it('debe proteger updateMotivoEstado y addAdditionalMotivo solo con JwtAuthGuard (habilitado para ADMIN y MECANICO)', () => {
    const allowedBothRolesMethods: Array<keyof OrdersController> = [
      'updateMotivoEstado',
      'addAdditionalMotivo',
    ];

    for (const methodName of allowedBothRolesMethods) {
      const target = OrdersController.prototype[methodName] as object;
      const roles = Reflect.getMetadata(ROLES_KEY, target) as RolUsuario[] | undefined;
      const guards = Reflect.getMetadata(GUARDS_METADATA, target) as unknown[] | undefined;
      expect(guards).toContain(JwtAuthGuard);
      expect(guards).not.toContain(RolesGuard);
      expect(roles).toBeUndefined();
    }
  });

  it('debe validar UpdateMotivoEstadoDto aceptando APROBADO/RECHAZADO y rechazando PENDIENTE', async () => {
    const validDto = plainToInstance(UpdateMotivoEstadoDto, { estado: EstadoMotivo.APROBADO });
    expect(await validate(validDto)).toHaveLength(0);

    const invalidDto = plainToInstance(UpdateMotivoEstadoDto, { estado: EstadoMotivo.PENDIENTE });
    expect((await validate(invalidDto)).length).toBeGreaterThan(0);
  });

  it('debe validar AddAdditionalMotivoDto exigiendo titulo >= 2 caracteres e items no vacío', async () => {
    const validDto = plainToInstance(AddAdditionalMotivoDto, {
      titulo: 'Cambio de correa',
      diagnostico: 'Desgaste visible',
      items: [
        {
          tipo: TipoItem.REPUESTO,
          descripcion: 'Correa poly-v',
          precioUnitario: 25000,
          cantidad: 1,
        },
      ],
    });
    expect(await validate(validDto)).toHaveLength(0);

    const invalidShortTitle = plainToInstance(AddAdditionalMotivoDto, {
      titulo: 'A',
      items: [
        {
          tipo: TipoItem.MANO_DE_OBRA,
          descripcion: 'Trabajo',
          precioUnitario: 10000,
          cantidad: 1,
        },
      ],
    });
    expect((await validate(invalidShortTitle)).length).toBeGreaterThan(0);

    const invalidEmptyItems = plainToInstance(AddAdditionalMotivoDto, {
      titulo: 'Trabajo adicional',
      items: [],
    });
    expect((await validate(invalidEmptyItems)).length).toBeGreaterThan(0);
  });
});
