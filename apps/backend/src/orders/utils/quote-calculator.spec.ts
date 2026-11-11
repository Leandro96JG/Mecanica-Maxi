import { calculateItemFinancials, calculateDualTotals } from './quote-calculator';
import { TipoItem, EstadoMotivo } from '@prisma/client';

describe('QuoteCalculator - Tuulapp Financial Engine (Impuesto 0% por defecto)', () => {
  describe('calculateItemFinancials', () => {
    it('debe calcular con impuesto 0% por defecto (Base Imponible = Subtotal en Tuulapp)', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.REPUESTO,
        descripcion: 'Aceite Sintético 5W30 4L',
        precioUnitario: 80000,
        cantidad: 1,
      });

      expect(item.baseImponible).toBe(80000);
      expect(item.impuestoPorcentaje).toBe(0);
      expect(item.subtotal).toBe(80000); // 80000 * 1.0 = 80000
    });

    it('debe soportar IVA del 21% cuando se especifica explícitamente', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.REPUESTO,
        descripcion: 'Filtro de Aceite',
        precioUnitario: 20000,
        cantidad: 1,
        impuestoPorcentaje: 21,
      });

      expect(item.baseImponible).toBe(20000);
      expect(item.impuestoPorcentaje).toBe(21);
      expect(item.subtotal).toBe(24200); // 20000 * 1.21 = 24200
    });

    it('debe soportar alícuota reducida del 10.5%', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.MANO_DE_OBRA,
        descripcion: 'Diagnóstico Computarizado',
        precioUnitario: 30000,
        cantidad: 1,
        impuestoPorcentaje: 10.5,
      });

      expect(item.baseImponible).toBe(30000);
      expect(item.impuestoPorcentaje).toBe(10.5);
      expect(item.subtotal).toBe(33150); // 30000 * 1.105 = 33150
    });

    it('debe aplicar descuento porcentual antes de calcular el subtotal con 0% impuesto', () => {
      const item = calculateItemFinancials({
        tipo: TipoItem.REPUESTO,
        descripcion: 'Pastillas de Freno',
        precioUnitario: 50000,
        cantidad: 1,
        descuentoPorcentaje: 10, // 50000 - 10% = 45000
        impuestoPorcentaje: 0,
      });

      expect(item.baseImponible).toBe(45000);
      expect(item.subtotal).toBe(45000);
    });
  });

  describe('calculateDualTotals (Cotizado vs Aprobado)', () => {
    it('debe sumar 100% de los ítems en Cotizado y 0 en Aprobado si los motivos están PENDIENTES', () => {
      const motivos = [
        {
          estado: EstadoMotivo.PENDIENTE,
          items: [{ subtotal: 80000 }, { subtotal: 25000 }],
        },
        {
          estado: EstadoMotivo.PENDIENTE,
          items: [{ subtotal: 30000 }],
        },
      ];

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivos);

      expect(totalCotizado).toBe(135000);
      expect(totalAprobado).toBe(0);
    });

    it('debe calcular dinámicamente en Aprobado solo los motivos con estado APROBADO', () => {
      const motivos = [
        {
          estado: EstadoMotivo.APROBADO,
          items: [{ subtotal: 80000 }, { subtotal: 25000 }], // 105000
        },
        {
          estado: EstadoMotivo.RECHAZADO,
          items: [{ subtotal: 30000 }],
        },
        {
          estado: EstadoMotivo.APROBADO,
          items: [{ subtotal: 20000 }],
        },
      ];

      const { totalCotizado, totalAprobado } = calculateDualTotals(motivos);

      expect(totalCotizado).toBe(155000);
      expect(totalAprobado).toBe(125000); // 105000 + 20000
    });
  });
});
