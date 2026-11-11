import { describe, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { OrderPdfModalComponent } from './order-pdf-modal.component';

describe('OrderPdfModalComponent', () => {
  it('should create and render printable order header', () => {
    const fixture = TestBed.createComponent(OrderPdfModalComponent);
    fixture.componentRef.setInput('order', {
      codigoOrden: '202611110001',
      hashToken: 'hash123',
      createdAt: '2026-11-11T10:00:00Z',
      totalCotizado: 80000,
      totalAprobado: 80000,
      kilometrajeIngreso: 45000,
      cliente: { nombre: 'Juan Pérez', telefono: '3804123456' },
      vehiculo: { marca: 'Toyota', modelo: 'Corolla', anio: 2020, patente: 'AA 123 BB' },
      motivos: [],
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('MECÁNICA GORDILLO');
    expect(compiled.textContent).toContain('#202611110001');
    expect(compiled.textContent).toContain('AA 123 BB');
  });
});
