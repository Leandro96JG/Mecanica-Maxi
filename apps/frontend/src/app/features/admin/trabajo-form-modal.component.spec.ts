import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { TrabajoFormModalComponent } from './trabajo-form-modal.component';
import { TrabajosService } from '../../core/services/trabajos.service';
import { ImageCompressorService } from '../../core/services/image-compressor.service';
import { TrabajoFormContext } from './admin-workspace.service';
import { TrabajoAdmin, TrabajoFotoAdmin } from '../../core/models/trabajo.models';
import { OrderCard } from '../../core/models/workshop.models';

const sampleTrabajo: TrabajoAdmin = {
  id: 'tr-edit-1',
  titulo: 'Cambio de frenos delanteros',
  descripcion: 'Pastillas y discos ventilados',
  vehiculo: 'Ford Focus 2017',
  categoria: 'FRENOS',
  publicado: true,
  destacado: true,
  createdAt: '2026-12-19T12:00:00Z',
  updatedAt: '2026-12-19T12:00:00Z',
  fotos: [
    {
      id: 'foto-1',
      url: 'https://res.cloudinary.com/demo/image/upload/v1/frenos.webp',
      etiqueta: 'DESPUES',
      esPortada: true,
      ordenVisual: 0,
      createdAt: '2026-12-19T12:00:00Z',
    },
  ],
};

const sampleOrder: OrderCard = {
  id: 'ord-1',
  codigoOrden: '#202612190001',
  hashToken: 'hash-1',
  vehiculoId: 'v-1',
  clienteId: 'c-1',
  estado: 'LISTO',
  kilometrajeIngreso: 85000,
  fechaIngreso: '2026-12-19T10:00:00Z',
  totalCotizado: 95000,
  totalAprobado: 95000,
  vehiculo: {
    id: 'v-1',
    patente: 'AE123BC',
    marca: 'Toyota',
    modelo: 'Corolla',
    anio: 2020,
    tipo: 'AUTO',
  },
  motivos: [
    {
      id: 'm-1',
      titulo: 'Service 80k km',
      diagnostico: 'Cambio de aceite y filtros',
      estado: 'APROBADO',
      aprobado: true,
      subtotalMotivo: 95000,
      items: [],
    },
  ],
  evidencias: [
    { id: 'ev-1', url: 'https://res.cloudinary.com/demo/image/upload/v1/ev1.webp', tipo: 'INGRESO' },
    { id: 'ev-2', url: 'https://res.cloudinary.com/demo/image/upload/v1/ev2.webp', tipo: 'ENTREGA' },
  ],
};

describe('TrabajoFormModalComponent', () => {
  let createObjectUrlSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectUrlSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    let urlCounter = 0;
    createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockImplementation(() => `blob:preview-${++urlCounter}`);
    revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  const setup = async (
    context: TrabajoFormContext,
    overrides?: {
      createTrabajo?: ReturnType<typeof vi.fn>;
      updateTrabajo?: ReturnType<typeof vi.fn>;
      uploadTrabajoFoto?: ReturnType<typeof vi.fn>;
      compressImage?: ReturnType<typeof vi.fn>;
    }
  ) => {
    const createTrabajoMock =
      overrides?.createTrabajo ??
      vi.fn().mockReturnValue(of({ ...sampleTrabajo, id: 'tr-new-1', fotos: [] }));
    const updateTrabajoMock =
      overrides?.updateTrabajo ?? vi.fn().mockReturnValue(of(sampleTrabajo));
    const uploadTrabajoFotoMock =
      overrides?.uploadTrabajoFoto ??
      vi.fn().mockReturnValue(
        of<TrabajoFotoAdmin>({
          id: 'foto-uploaded-1',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/up1.webp',
          etiqueta: null,
          esPortada: true,
          ordenVisual: 0,
          createdAt: '2026-12-19T12:00:00Z',
        })
      );
    const compressImageMock =
      overrides?.compressImage ??
      vi.fn().mockResolvedValue({
        blob: new Blob(['webp'], { type: 'image/webp' }),
        originalSizeBytes: 1000,
        compressedSizeBytes: 200,
        width: 800,
        height: 600,
        compressionRatio: '80.0%',
      });

    await TestBed.configureTestingModule({
      imports: [TrabajoFormModalComponent],
      providers: [
        {
          provide: TrabajosService,
          useValue: {
            createTrabajo: createTrabajoMock,
            updateTrabajo: updateTrabajoMock,
            uploadTrabajoFoto: uploadTrabajoFotoMock,
            deleteTrabajoFoto: vi.fn().mockReturnValue(of({ deleted: true, id: 'foto-1' })),
          },
        },
        {
          provide: ImageCompressorService,
          useValue: {
            compressImage: compressImageMock,
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TrabajoFormModalComponent);
    fixture.componentRef.setInput('context', context);
    fixture.detectChanges();

    return {
      fixture,
      comp: fixture.componentInstance,
      createTrabajoMock,
      updateTrabajoMock,
      uploadTrabajoFotoMock,
      compressImageMock,
    };
  };

  it('monta en modo create, edit y fromOrder sin bucle infinito en effect()', async () => {
    const { fixture, comp } = await setup({ mode: 'create' });
    expect(comp.titulo()).toBe('');
    expect(comp.pendingPhotos()).toEqual([]);

    fixture.componentRef.setInput('context', { mode: 'edit', trabajo: sampleTrabajo });
    fixture.detectChanges();
    expect(comp.titulo()).toBe('Cambio de frenos delanteros');
    expect(comp.existingFotos()).toHaveLength(1);

    fixture.componentRef.setInput('context', { mode: 'create', fromOrder: sampleOrder });
    fixture.detectChanges();
    expect(comp.titulo()).toBe('Service 80k km');
    expect(comp.vehiculo()).toBe('Toyota Corolla 2020');
    expect(comp.orderEvidencias()).toHaveLength(2);
    expect(comp.orderEvidencias()[1].esPortada).toBe(true);
  });

  it('agregar fotos pendientes no re-ejecuta el effect() ni borra los campos editados', async () => {
    const { fixture, comp } = await setup({ mode: 'create' });

    comp.titulo.set('Rectificación de tapa');
    comp.vehiculo.set('Fiat Cronos 2022');
    fixture.detectChanges();

    const fakeFile = new File(['img'], 'foto.jpg', { type: 'image/jpeg' });
    const fakeInput = { files: [fakeFile], value: 'foto.jpg' } as unknown as HTMLInputElement;
    await comp.onFilesSelected({ target: fakeInput } as unknown as Event);
    fixture.detectChanges();

    expect(comp.titulo()).toBe('Rectificación de tapa');
    expect(comp.vehiculo()).toBe('Fiat Cronos 2022');
    expect(comp.pendingPhotos()).toHaveLength(1);
    expect(comp.pendingPhotos()[0].esPortada).toBe(true);
  });

  it('protege contra doble envío cuando submit() ya está en progreso', async () => {
    const pendingCreate$ = new Subject<TrabajoAdmin>();
    const createTrabajoMock = vi.fn().mockReturnValue(pendingCreate$.asObservable());
    const { comp } = await setup({ mode: 'create' }, { createTrabajo: createTrabajoMock });

    comp.titulo.set('Cambio de embrague');
    comp.publicado.set(false);

    const firstSubmit = comp.submit();
    const secondSubmit = comp.submit();

    expect(createTrabajoMock).toHaveBeenCalledTimes(1);

    pendingCreate$.next({ ...sampleTrabajo, id: 'tr-new-99', fotos: [] });
    pendingCreate$.complete();
    await Promise.all([firstSubmit, secondSubmit]);
  });

  it('ante fallo parcial de subida de fotos mantiene el modal abierto, emite partialSaved y permite reintentar sin duplicar', async () => {
    const uploadTrabajoFotoMock = vi
      .fn()
      .mockReturnValueOnce(
        of<TrabajoFotoAdmin>({
          id: 'foto-ok-1',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/ok.webp',
          etiqueta: null,
          esPortada: true,
          ordenVisual: 0,
          createdAt: '2026-12-19T12:00:00Z',
        })
      )
      .mockReturnValueOnce(throwError(() => new Error('Cloudinary timeout')))
      .mockReturnValueOnce(
        of<TrabajoFotoAdmin>({
          id: 'foto-ok-2',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/ok2.webp',
          etiqueta: null,
          esPortada: false,
          ordenVisual: 1,
          createdAt: '2026-12-19T12:00:00Z',
        })
      );

    const { fixture, comp, createTrabajoMock, updateTrabajoMock } = await setup(
      { mode: 'create' },
      { uploadTrabajoFoto: uploadTrabajoFotoMock }
    );

    const savedSpy = vi.fn();
    const partialSavedSpy = vi.fn();
    comp.saved.subscribe(savedSpy);
    comp.partialSaved.subscribe(partialSavedSpy);

    comp.titulo.set('Tren delantero completo');
    const files = [
      new File(['a'], 'a.jpg', { type: 'image/jpeg' }),
      new File(['b'], 'b.jpg', { type: 'image/jpeg' }),
    ];
    await comp.onFilesSelected({
      target: { files, value: '' } as unknown as HTMLInputElement,
    } as unknown as Event);
    fixture.detectChanges();

    await comp.submit();
    fixture.detectChanges();

    expect(createTrabajoMock).toHaveBeenCalledTimes(1);
    expect(savedSpy).not.toHaveBeenCalled();
    expect(partialSavedSpy).toHaveBeenCalledWith(1);
    expect(comp.errorMessage()).toContain('1 foto(s) no se pudieron subir');
    expect(comp.existingFotos()).toHaveLength(1);
    expect(comp.pendingPhotos()).toHaveLength(1);

    // Retry should PATCH the already-created trabajo and upload only the remaining failed photo
    await comp.submit();
    fixture.detectChanges();

    expect(createTrabajoMock).toHaveBeenCalledTimes(1);
    expect(updateTrabajoMock).toHaveBeenCalledTimes(1);
    expect(uploadTrabajoFotoMock).toHaveBeenCalledTimes(3);
    expect(savedSpy).toHaveBeenCalledTimes(1);
    expect(comp.pendingPhotos()).toHaveLength(0);
    expect(comp.existingFotos()).toHaveLength(2);
  });
});
