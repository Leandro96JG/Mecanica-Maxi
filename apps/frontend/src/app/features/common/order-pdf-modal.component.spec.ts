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
    expect(compiled.textContent).not.toContain('Hash:');
    expect(compiled.textContent).not.toContain('Total cobrado');
  });

  it('shows Total cobrado and Saldo pendiente when partial payments exist', () => {
    const fixture = TestBed.createComponent(OrderPdfModalComponent);
    fixture.componentRef.setInput('order', {
      codigoOrden: '202611110002',
      createdAt: '2026-11-11T10:00:00Z',
      totalCotizado: 100000,
      totalAprobado: 100000,
      kilometrajeIngreso: 60000,
      cliente: { nombre: 'María López', telefono: '3804123456' },
      vehiculo: { marca: 'VW', modelo: 'Gol', anio: 2019, patente: 'AD 456 CD' },
      motivos: [],
      pagos: [
        { id: 'p1', monto: 40000, metodo: 'EFECTIVO', esSena: true, fechaPago: '2026-11-11T12:00:00Z' },
      ],
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Total cobrado (1):');
    expect(compiled.textContent).toContain('40,000 ARS');
    expect(compiled.textContent).toContain('Saldo pendiente:');
    expect(compiled.textContent).toContain('60,000 ARS');
  });

  it('shows Pagado completo when payments cover total approved', () => {
    const fixture = TestBed.createComponent(OrderPdfModalComponent);
    fixture.componentRef.setInput('order', {
      codigoOrden: '202611110003',
      createdAt: '2026-11-11T10:00:00Z',
      totalCotizado: 80000,
      totalAprobado: 80000,
      kilometrajeIngreso: 55000,
      cliente: { nombre: 'Carlos Ruiz', telefono: '3804123456' },
      vehiculo: { marca: 'Ford', modelo: 'Ranger', anio: 2021, patente: 'AE 789 EF' },
      motivos: [],
      pagos: [
        { id: 'p1', monto: 30000, metodo: 'EFECTIVO', esSena: true, fechaPago: '2026-11-11T12:00:00Z' },
        { id: 'p2', monto: 50000, metodo: 'TRANSFERENCIA', esSena: false, fechaPago: '2026-11-12T15:00:00Z' },
      ],
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Total cobrado (2):');
    expect(compiled.textContent).toContain('80,000 ARS');
    expect(compiled.textContent).toContain('Pagado completo');
    expect(compiled.textContent).not.toContain('Saldo pendiente:');
  });
});
