import { calculateItemFinancials, calculateDualTotals } from './quote-calculator';
import { TipoItem, EstadoMotivo } from '@prisma/client';

describe('QuoteCalculator - Tuulapp Financial Engine', () => {
  describe('calculateItemFinancials', () => {
    it('debe calcular correctamente la base imponible y el IVA del 21% sin descuento', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.REPUESTO,
        descripcion: 'Aceite Sintético 5W30 4L',
        precioUnitario: 45000,
        cantidad: 1,
        descuentoPorcentaje: 0,
        impuestoPorcentaje: 21,
      });

      expect(item.baseImponible).toBe(45000);
      expect(item.subtotal).toBe(54450); // 45000 * 1.21 = 54450
    });

    it('debe aplicar descuento porcentual antes de calcular el IVA', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.REPUESTO,
        descripcion: 'Pastillas de Freno',
        precioUnitario: 38000,
        cantidad: 1,
        descuentoPorcentaje: 10, // 38000 - 10% = 34200
        impuestoPorcentaje: 21,
      });

      expect(item.baseImponible).toBe(34200);
      expect(item.subtotal).toBe(41382); // 34200 * 1.21 = 41382
    });

    it('debe multiplicar correctamente por la cantidad de unidades/litros', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.REPUESTO,
        descripcion: 'Bujías Iridium',
        precioUnitario: 10000,
        cantidad: 4,
        descuentoPorcentaje: 0,
        impuestoPorcentaje: 21,
      });

      expect(item.baseImponible).toBe(40000);
      expect(item.subtotal).toBe(48400); // 40000 * 1.21 = 48400
    });
  });

  describe('calculateDualTotals (Cotizado vs Aprobado)', () => {
    it('debe sumar 100% de los ítems en Cotizado y 0 en Aprobado si los motivos están PENDIENTES', () => {
      const motivos = [
        {
          estado: EstadoMotivo.PENDIENTE,
          items: [{ subtotal: 50000 }, { subtotal: 25000 }],
        },
        {
          estado: EstadoMotivo.PENDIENTE,
          items: [{ subtotal: 30000 }],
        },
      ];

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivos);

      expect(totalCotizado).toBe(105000);
      expect(totalAprobado).toBe(0);
    });

    it('debe calcular dinámicamente en Aprobado solo los motivos con estado APROBADO', () => {
      const motivos = [
        {
          estado: EstadoMotivo.APROBADO, // Aprobado por el cliente
          items: [{ subtotal: 50000 }, { subtotal: 25000 }], // 75000
        },
        {
          estado: EstadoMotivo.RECHAZADO, // Rechazado por el cliente
          items: [{ subtotal: 30000 }],
        },
        {
          estado: EstadoMotivo.APROBADO, // Aprobado
          items: [{ subtotal: 20000 }],
        },
      ];

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivos);

      expect(totalCotizado).toBe(125000); // 75000 + 30000 + 20000
      expect(totalAprobado).toBe(95000);  // 75000 + 20000
    });
  });
});
