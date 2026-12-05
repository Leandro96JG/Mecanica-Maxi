import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Limitador simple en memoria por ventana deslizante para proteger endpoints públicos
 * (login, tracking por patente) contra abuso/enumeración sin depender de Redis.
 */
export class IpRateLimiter {
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts = 10,
    private readonly windowMs = 15 * 60 * 1000,
    private readonly maxEntries = 5000,
    private readonly errorMessage = 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.',
  ) {}

  consume(key: string, now = Date.now()): void {
    const cutoff = now - this.windowMs;

    if (this.attempts.size >= this.maxEntries && !this.attempts.has(key)) {
      this.prune(cutoff);
    }

    const recent = (this.attempts.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxAttempts) {
      this.attempts.set(key, recent);
      throw new HttpException(this.errorMessage, HttpStatus.TOO_MANY_REQUESTS);
    }

    recent.push(now);
    this.attempts.set(key, recent);
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private prune(cutoff: number): void {
    for (const [k, list] of this.attempts.entries()) {
      const valid = list.filter((ts) => ts > cutoff);
      if (valid.length === 0) {
        this.attempts.delete(k);
      } else {
        this.attempts.set(k, valid);
      }
    }
  }
}
