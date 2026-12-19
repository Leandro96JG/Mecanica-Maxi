import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TrabajosService } from './trabajos.service';
import { environment } from '../../../environments/environment';

describe('TrabajosService', () => {
  let service: TrabajosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TrabajosService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TrabajosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('consulta trabajos públicos con paginación, categoría y búsqueda', () => {
    service
      .getPublicTrabajos({ page: 2, limit: 6, categoria: 'FRENOS', q: 'Gol' })
      .subscribe();

    const req = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/trabajos/public`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('6');
    expect(req.request.params.get('categoria')).toBe('FRENOS');
    expect(req.request.params.get('q')).toBe('Gol');
    req.flush({ items: [], total: 0, page: 2, totalPages: 1 });
  });

  it('sube fotos usando FormData con campo file y query params', () => {
    const fakeBlob = new Blob(['webp'], { type: 'image/webp' });
    service
      .uploadTrabajoFoto('t-1', fakeBlob, {
        filename: 'test.webp',
        etiqueta: 'DESPUES',
        esPortada: true,
      })
      .subscribe();

    const req = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/trabajos/t-1/fotos`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.params.get('etiqueta')).toBe('DESPUES');
    expect(req.request.params.get('esPortada')).toBe('true');
    expect(req.request.body instanceof FormData).toBe(true);
    req.flush({ id: 'f-1' });
  });

  it('llama DELETE /trabajos/:id al eliminar un trabajo', () => {
    service.deleteTrabajo('t-9').subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/trabajos/t-9`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ deleted: true, id: 't-9' });
  });
});
