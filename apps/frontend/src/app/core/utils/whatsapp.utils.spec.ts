import { describe, it, expect } from 'vitest';
import {
  buildClientWhatsAppUrl,
  buildOrderReadyMessage,
  buildOrderWhatsAppMessage,
  normalizeArgentinaWhatsAppPhone,
} from './whatsapp.utils';
import { OrderCard } from '../models/workshop.models';

function makeOrder(overrides: Partial<OrderCard> = {}): OrderCard {
  return {
    id: 'ord-1',
    codigoOrden: '#202612190001',
    hashToken: 'abc123token',
    vehiculoId: 'v-1',
    clienteId: 'c-1',
    estado: 'LISTO',
    kilometrajeIngreso: 85000,
    fechaIngreso: '2026-12-19T10:00:00Z',
    totalCotizado: 150000,
    totalAprobado: 150000,
    cliente: { id: 'c-1', nombre: 'Carlos', telefono: '03804556677' },
    vehiculo: {
      id: 'v-1',
      patente: 'AB123CD',
      marca: 'VW',
      modelo: 'Gol Trend',
      anio: 2018,
      tipo: 'AUTO',
    },
    evidencias: [],
    motivos: [],
    ...overrides,
  };
}

describe('whatsapp.utils', () => {
  it('normaliza teléfonos argentinos quitando símbolos y ceros iniciales', () => {
    expect(normalizeArgentinaWhatsAppPhone('0380 455-6677')).toBe('5493804556677');
    expect(normalizeArgentinaWhatsAppPhone('+5493804556677')).toBe('5493804556677');
    expect(normalizeArgentinaWhatsAppPhone('')).toBe('');
  });

  it('arma link wa.me con mensaje codificado', () => {
    const url = buildClientWhatsAppUrl('3804556677', 'Hola! Tu auto está listo');
    expect(url).toBe('https://wa.me/5493804556677?text=Hola!%20Tu%20auto%20est%C3%A1%20listo');
  });

  it('destaca fotos y resultados cuando la orden tiene evidencias', () => {
    const order = makeOrder({
      evidencias: [{ id: 'ev-1', url: 'https://cdn/1.webp', tipo: 'ENTREGA' }],
    });
    const msg = buildOrderReadyMessage(order, 'https://mecanicagordillo.com');
    expect(msg).toContain('Carlos');
    expect(msg).toContain('VW Gol Trend (AB123CD)');
    expect(msg).toContain('fotos y resultados');
    expect(msg).toContain('https://mecanicagordillo.com/orden/abc123token');
  });

  it('arma mensaje adecuado cuando la orden no tiene fotos', () => {
    const msg = buildOrderReadyMessage(makeOrder(), 'https://mecanicagordillo.com');
    expect(msg).toContain('listo para retirar');
    expect(msg).toContain('https://mecanicagordillo.com/orden/abc123token');
  });

  it('adapta el mensaje en estado ENTREGADO', () => {
    const msg = buildOrderWhatsAppMessage(
      makeOrder({ estado: 'ENTREGADO' }),
      'https://mecanicagordillo.com'
    );
    expect(msg).toContain('resumen y las fotos');
    expect(msg).toContain('https://mecanicagordillo.com/orden/abc123token');
  });
});
