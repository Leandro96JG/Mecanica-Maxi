import { calculateBudgetTotal, calculateItemNet, sanitizeBudgetMotivos } from './budget-form.helpers';

describe('budget-form.helpers', () => {
  it('calcula neto de ítem aplicando porcentaje de descuento', () => {
    expect(
      calculateItemNet({
        tipo: 'REPUESTO',
        descripcion: 'Pastillas',
        precioUnitario: 40000,
        cantidad: 2,
        descuentoPorcentaje: 10,
      })
    ).toBe(72000);
  });

  it('calcula total de presupuesto con múltiples motivos y sanitiza descuentos', () => {
    const motivos = [
      {
        titulo: ' Frenos ',
        diagnostico: ' Desgaste ',
        items: [
          {
            tipo: 'REPUESTO' as const,
            descripcion: ' Discos ',
            precioUnitario: 50000,
            cantidad: 1,
            descuentoPorcentaje: 20,
          },
        ],
      },
    ];
    expect(calculateBudgetTotal(motivos)).toBe(40000);
    const clean = sanitizeBudgetMotivos(motivos);
    expect(clean[0].items[0].descuentoPorcentaje).toBe(20);
  });
});
