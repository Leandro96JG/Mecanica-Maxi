/**
 * Datos públicos del taller usados en la web comercial y vista pública de órdenes.
 *
 * TODO(Maxi): los datos de contacto, dirección y horarios son de EJEMPLO.
 * Reemplazar por los reales cuando el cliente los confirme. Es el único lugar a editar.
 */
export const TALLER_INFO = {
  nombre: 'Mecánica Gordillo',
  eslogan: 'Servicios & Mantenimiento Automotriz',
  ciudad: 'La Rioja, Argentina',
  /** Número en formato internacional sin "+" ni espacios (para wa.me). */
  whatsapp: '5493804201750',
  /** Número tal como se muestra en pantalla. */
  whatsappVisible: '3804201750',
  direccion: 'Barrio Argentino, entre calle Cdad de San Rafael y Pcia de Formosa, La Rioja, Argentina',
  googleMapsUrl: 'https://maps.app.goo.gl/Vc6YKM3qpj65WcYJ6',
  horarios: [
    'Lunes a Viernes: 08:30 a 13:00 · 17:00 a 20:30 hs',
    'Sábados: 09:00 a 13:00 hs',
  ],
  mediosPago: ['Efectivo', 'Transferencia bancaria', 'Mercado Pago', 'Tarjetas (consultar cuotas)'],
  vehiculosAtendidos: ['Autos', 'Camionetas', 'Utilitarios', 'Motos'],
} as const;

export function whatsappLink(mensaje: string, overridePhone?: string): string {
  const digits = (overridePhone || TALLER_INFO.whatsapp).replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(mensaje)}`;
}
