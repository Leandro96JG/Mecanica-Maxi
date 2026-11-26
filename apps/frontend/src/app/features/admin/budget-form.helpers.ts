export interface BudgetItemForm {
  tipo: 'REPUESTO' | 'MANO_DE_OBRA';
  descripcion: string;
  precioUnitario: number | null;
  cantidad: number;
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

export function calculateBudgetTotal(motivos: readonly BudgetMotivoForm[]): number {
  return motivos.reduce((accM, m) => {
    const sub = m.items.reduce(
      (accI, i) => accI + (Number(i.precioUnitario) || 0) * (Number(i.cantidad) || 1),
      0
    );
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
          cantidad: Math.max(1, Number(it.cantidad) || 1),
          descuentoPorcentaje: 0,
          impuestoPorcentaje: 0,
        })),
    }))
    .filter((m) => m.titulo.length > 0 && m.items.length > 0);
}
