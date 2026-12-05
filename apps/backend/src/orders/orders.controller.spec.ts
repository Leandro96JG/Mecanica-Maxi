import { HttpException, HttpStatus } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

describe('OrdersController - Public Tracking Rate Limit', () => {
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
});
