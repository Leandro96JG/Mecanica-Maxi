import { EstadoMotivo, TipoItem } from '@prisma/client';

export interface RawItemInput {
  tipo: TipoItem;
  descripcion: string;
  precioUnitario: number;
  cantidad: number;
  descuentoPorcentaje?: number;
  impuestoPorcentaje?: number;
}

export interface CalculatedItem {
  tipo: TipoItem;
  descripcion: string;
  precioUnitario: number;
  cantidad: number;
  descuentoPorcentaje: number;
  baseImponible: number;
  impuestoPorcentaje: number;
  subtotal: number;
}

export interface MotivoWithItems {
  id?: string;
  titulo: string;
  diagnostico: string;
  estado: EstadoMotivo;
  items: CalculatedItem[];
}

/**
 * Calcula la base imponible y subtotal con impuestos de un ítem de presupuesto.
 */
export function calculateItemFinancials(item: RawItemInput): CalculatedItem {
  const desc = item.descuentoPorcentaje ?? 0;
  const imp = item.impuestoPorcentaje ?? 0; // Default 0% (Base Imponible = Total en Tuulapp local)
  const cant = item.cantidad > 0 ? item.cantidad : 1;

  // Base imponible con descuento aplicado: (P * Q) * (1 - Desc/100)
  const baseImponible = Math.round((item.precioUnitario * cant * (1 - desc / 100)) * 100) / 100;

  // Subtotal con impuesto: Base + (Base * Imp/100)
  const subtotal = Math.round((baseImponible * (1 + imp / 100)) * 100) / 100;

  return {
    tipo: item.tipo,
    descripcion: item.descripcion,
    precioUnitario: item.precioUnitario,
    cantidad: cant,
    descuentoPorcentaje: desc,
    baseImponible,
    impuestoPorcentaje: imp,
    subtotal,
  };
}

/**
 * Calcula en paralelo el Presupuesto Cotizado (100% de los ítems)
 * vs el Presupuesto Aprobado (solo ítems de motivos aprobados).
 */
export function calculateDualTotals(motivos: { estado: EstadoMotivo; items: { subtotal: number }[] }[]): {
  totalCotizado: number;
  totalAprobado: number;
} {
  let totalCotizado = 0;
  let totalAprobado = 0;

  for (const motivo of motivos) {
    const subtotalMotivo = motivo.items.reduce((acc, item) => acc + Number(item.subtotal), 0);
    totalCotizado += subtotalMotivo;

    if (motivo.estado === EstadoMotivo.APROBADO) {
      totalAprobado += subtotalMotivo;
    }
  }

  return {
    totalCotizado: Math.round(totalCotizado * 100) / 100,
    totalAprobado: Math.round(totalAprobado * 100) / 100,
  };
}
