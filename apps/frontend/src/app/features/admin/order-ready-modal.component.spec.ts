import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { OrderReadyModalComponent } from './order-ready-modal.component';
import { OrderCard } from '../../core/models/workshop.models';

const sampleOrder: OrderCard = {
  id: 'ord-1',
  codigoOrden: '#202612190001',
  hashToken: 'hash-xyz',
  vehiculoId: 'v-1',
  clienteId: 'c-1',
  estado: 'LISTO',
  kilometrajeIngreso: 92000,
  fechaIngreso: '2026-12-19T10:00:00Z',
  totalCotizado: 120000,
  totalAprobado: 120000,
  cliente: { id: 'c-1', nombre: 'Lucía', telefono: '3804112233' },
  vehiculo: {
    id: 'v-1',
    patente: 'AE456FG',
    marca: 'Ford',
    modelo: 'Fiesta',
    anio: 2019,
    tipo: 'AUTO',
  },
  evidencias: [{ id: 'ev-1', url: 'https://cdn/final.webp', tipo: 'ENTREGA' }],
  motivos: [],
};

describe('OrderReadyModalComponent', () => {
  it('prearma el mensaje con fotos y refleja ediciones en el link de WhatsApp', async () => {
    await TestBed.configureTestingModule({
      imports: [OrderReadyModalComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(OrderReadyModalComponent);
    fixture.componentRef.setInput('order', sampleOrder);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.messageText()).toContain('Lucía');
    expect(comp.messageText()).toContain('fotos y resultados');
    expect(comp.waUrl()).toContain('https://wa.me/5493804112233?text=');

    comp.messageText.set('Hola Lucía, podés pasar a las 18hs!');
    fixture.detectChanges();
    const waLinkEl = fixture.nativeElement.querySelector('a[href^="https://wa.me/"]') as HTMLAnchorElement;
    expect(waLinkEl.href).toContain(encodeURIComponent('Hola Lucía, podés pasar a las 18hs!'));
  });

  it('emite publishToGallery al hacer click en Publicar', async () => {
    await TestBed.configureTestingModule({
      imports: [OrderReadyModalComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(OrderReadyModalComponent);
    fixture.componentRef.setInput('order', sampleOrder);
    const spy = vi.fn();
    fixture.componentInstance.publishToGallery.subscribe(spy);
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    ) as HTMLButtonElement[];
    const publishBtn = buttons.find((b) => b.textContent?.trim() === 'Publicar');
    expect(publishBtn).toBeTruthy();
    publishBtn?.click();

    expect(spy).toHaveBeenCalledWith(sampleOrder);
  });
});
