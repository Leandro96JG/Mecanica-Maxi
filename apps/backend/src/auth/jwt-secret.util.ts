import { ConfigService } from '@nestjs/config';

const DEV_JWT_FALLBACK = 'mecanica_gordillo_super_secret_jwt_key_2026_dev';

/**
 * Resuelve el secreto JWT exigiendo una clave robusta en producción.
 */
export function resolveJwtSecret(config: ConfigService): string {
  const configured = config.get<string>('JWT_SECRET')?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }

  if (config.get<string>('NODE_ENV') === 'production' || process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET es obligatorio en producción (mínimo 16 caracteres)');
  }

  return DEV_JWT_FALLBACK;
}
