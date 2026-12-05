export interface BudgetItemForm {
  tipo: 'REPUESTO' | 'MANO_DE_OBRA';
  descripcion: string;
  precioUnitario: number | null;
  cantidad: number;
  descuentoPorcentaje?: number;
}

export interface BudgetMotivoForm {
  titulo: string;
  diagnostico: string;
  items: BudgetItemForm[];
}

export const JOB_PRESETS: readonly string[] = [
  'Service y aceite',
  'Frenos',
  'Tren delantero',
  'Diagnóstico',
  'Mecánica general',
  'Embrague',
];

export function calculateItemNet(item: BudgetItemForm): number {
  const unit = Number(item.precioUnitario) || 0;
  const qty = Number(item.cantidad) || 1;
  const disc = Math.min(100, Math.max(0, Number(item.descuentoPorcentaje) || 0));
  return unit * qty * (1 - disc / 100);
}

export function calculateBudgetTotal(motivos: readonly BudgetMotivoForm[]): number {
  return motivos.reduce((accM, m) => {
    const sub = m.items.reduce((accI, i) => accI + calculateItemNet(i), 0);
    return accM + sub;
  }, 0);
}

export function sanitizeBudgetMotivos(motivos: readonly BudgetMotivoForm[]) {
  return motivos
    .map((m) => ({
      titulo: m.titulo.trim(),
      diagnostico: m.diagnostico.trim() || undefined,
      items: m.items
        .filter((it) => it.descripcion.trim().length > 0)
        .map((it) => ({
          tipo: it.tipo,
          descripcion: it.descripcion.trim(),
          precioUnitario: Math.max(0, Number(it.precioUnitario) || 0),
          cantidad: Math.max(0.01, Number(it.cantidad) || 1),
          descuentoPorcentaje: Math.min(100, Math.max(0, Number(it.descuentoPorcentaje) || 0)),
          impuestoPorcentaje: 0,
        })),
    }))
    .filter((m) => m.titulo.length > 0 && m.items.length > 0);
}
