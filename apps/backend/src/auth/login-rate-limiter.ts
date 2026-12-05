import { IpRateLimiter } from '../common/utils/ip-rate-limiter';

/**
 * Limitador en memoria para proteger /auth/login contra fuerza bruta.
 */
export class LoginRateLimiter extends IpRateLimiter {
  constructor(
    maxAttempts = 10,
    windowMs = 15 * 60 * 1000,
    maxEntries = 5000,
  ) {
    super(
      maxAttempts,
      windowMs,
      maxEntries,
      'Demasiados intentos de ingreso. Esperá unos minutos e intentá de nuevo.',
    );
  }
}
