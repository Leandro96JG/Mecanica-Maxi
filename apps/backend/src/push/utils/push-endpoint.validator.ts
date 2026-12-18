import { BadRequestException } from '@nestjs/common';

const MAX_ENDPOINT_LENGTH = 1024;

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.localhost')
  ) {
    return true;
  }

  // IPv6 loopback, unique local (fc00::/7), link-local (fe80::/10), mapped IPv4 (::ffff:*)
  if (lower.includes(':')) {
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe8') ||
      lower.startsWith('fe9') ||
      lower.startsWith('fea') ||
      lower.startsWith('feb') ||
      lower.startsWith('::ffff:')
    ) {
      return true;
    }
    return false;
  }

  // IPv4 literal check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((n) => Number(n));
    if (octets.some((o) => o < 0 || o > 255)) {
      return true;
    }
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Valida que el endpoint de suscripción Web Push sea una URL HTTPS pública válida
 * para mitigar riesgos SSRF antes de persistir o despachar notificaciones.
 */
export function assertSafePushEndpoint(rawEndpoint: string): string {
  const trimmed = rawEndpoint.trim();
  if (!trimmed || trimmed.length > MAX_ENDPOINT_LENGTH) {
    throw new BadRequestException('El endpoint de suscripción Push no es válido.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new BadRequestException('El endpoint de suscripción Push no es una URL válida.');
  }

  if (parsed.protocol !== 'https:') {
    throw new BadRequestException('El endpoint de suscripción Push debe usar HTTPS.');
  }

  if (parsed.username || parsed.password) {
    throw new BadRequestException('El endpoint de suscripción Push no puede incluir credenciales.');
  }

  if (parsed.port && parsed.port !== '443') {
    throw new BadRequestException('El endpoint de suscripción Push usa un puerto no permitido.');
  }

  if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) {
    throw new BadRequestException('El endpoint de suscripción Push apunta a un destino no permitido.');
  }

  return parsed.toString();
}
