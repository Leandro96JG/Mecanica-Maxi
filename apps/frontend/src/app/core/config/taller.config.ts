/**
 * Datos públicos del taller usados en la web comercial.
 *
 * TODO(Maxi): los datos de contacto son de EJEMPLO. Reemplazar por los reales
 * (número de WhatsApp) cuando el cliente los confirme. Es el único lugar a editar.
 */
export const TALLER_INFO = {
  nombre: 'Mecánica Gordillo',
  ciudad: 'La Rioja, Argentina',
  /** Número en formato internacional sin "+" ni espacios (para wa.me). */
  whatsapp: '5493804556677',
  /** Número tal como se muestra en pantalla. */
  whatsappVisible: '+54 9 380 455-6677',
} as const;

export function whatsappLink(mensaje: string): string {
  return `https://wa.me/${TALLER_INFO.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}
