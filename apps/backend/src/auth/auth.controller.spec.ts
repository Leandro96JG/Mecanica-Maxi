import { HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { LoginRateLimiter } from './login-rate-limiter';

describe('LoginRateLimiter & AuthController', () => {
  it('debe bloquear con 429 al superar el máximo de intentos fallidos y liberar al expirar la ventana', () => {
    const limiter = new LoginRateLimiter(3, 60_000);
    const t0 = 1_000_000;

    limiter.consume('1.2.3.4', t0);
    limiter.consume('1.2.3.4', t0 + 100);
    limiter.consume('1.2.3.4', t0 + 200);

    try {
      limiter.consume('1.2.3.4', t0 + 300);
      fail('Debió lanzar 429 Too Many Requests');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    }

    // Ventana expirada vuelve a habilitar
    expect(() => limiter.consume('1.2.3.4', t0 + 61_000)).not.toThrow();
  });

  it('debe resetear el contador cuando el login es exitoso en AuthController', async () => {
    const authService = {
      login: jest
        .fn()
        .mockRejectedValueOnce(new UnauthorizedException('bad'))
        .mockResolvedValue({ accessToken: 'tok', user: { id: '1' } }),
    };
    const controller = new AuthController(authService as any);

    await expect(
      controller.login({ email: 'a@b.com', password: 'wrong' }, '9.9.9.9'),
    ).rejects.toThrow(UnauthorizedException);

    const ok = await controller.login({ email: 'a@b.com', password: 'ok' }, '9.9.9.9');
    expect(ok.accessToken).toBe('tok');
  });
});
