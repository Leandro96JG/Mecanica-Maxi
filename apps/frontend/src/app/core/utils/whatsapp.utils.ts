import { OrderCard } from '../models/workshop.models';

export function normalizeArgentinaWhatsAppPhone(raw?: string | null): string {
  const digits = (raw ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (!digits) return '';
  return digits.startsWith('54') ? digits : `549${digits}`;
}

export function buildClientWhatsAppUrl(
  phone: string | null | undefined,
  message: string
): string {
  const normalized = normalizeArgentinaWhatsAppPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

function formatOrderContext(order: OrderCard, origin?: string) {
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const link = `${resolvedOrigin}/orden/${order.hashToken}`;
  const nombre = order.cliente?.nombre?.trim();
  const auto = [order.vehiculo?.marca, order.vehiculo?.modelo]
    .filter(Boolean)
    .join(' ')
    .trim();
  const patente = order.vehiculo?.patente ? ` (${order.vehiculo.patente})` : '';
  const hasPhotos = (order.evidencias?.length ?? 0) > 0;
  const hasBudget = (order.motivos?.length ?? 0) > 0;

  return { link, nombre, auto: auto || 'vehículo', patente, hasPhotos, hasBudget };
}

export function buildOrderReadyMessage(order: OrderCard, origin?: string): string {
  const { link, nombre, auto, patente, hasPhotos } = formatOrderContext(order, origin);
  const saludo = `¡Hola${nombre ? ' ' + nombre : ''}!`;

  if (hasPhotos) {
    return `${saludo} Tu ${auto}${patente} ya quedó listo en Mecánica Gordillo. Podés ver las fotos y resultados del trabajo acá: ${link}`;
  }
  return `${saludo} Tu ${auto}${patente} ya quedó listo para retirar en Mecánica Gordillo. Podés ver el detalle de tu vehículo acá: ${link}`;
}

export function buildOrderWhatsAppMessage(order: OrderCard, origin?: string): string {
  const { link, nombre, auto, patente, hasBudget } = formatOrderContext(order, origin);
  const saludo = `¡Hola${nombre ? ' ' + nombre : ''}!`;

  if (order.estado === 'LISTO') {
    return buildOrderReadyMessage(order, origin);
  }
  if (order.estado === 'ENTREGADO') {
    return `${saludo} Te comparto el resumen y las fotos del trabajo realizado en tu ${auto}${patente} en Mecánica Gordillo: ${link}`;
  }
  if (hasBudget) {
    return `${saludo} Te mando el presupuesto de tu ${auto}${patente}. Podés verlo y aprobarlo desde acá: ${link}`;
  }
  return `${saludo} Registramos el ingreso de tu ${auto}${patente} en Mecánica Gordillo. Podés seguir el estado acá: ${link}`;
}
