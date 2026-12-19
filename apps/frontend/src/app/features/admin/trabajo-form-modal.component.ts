import {
  Component,
  ChangeDetectionStrategy,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { TrabajosService } from '../../core/services/trabajos.service';
import { ImageCompressorService } from '../../core/services/image-compressor.service';
import {
  CATEGORIA_TRABAJO_OPTIONS,
  CategoriaTrabajo,
  ETAPA_FOTO_OPTIONS,
  EtapaFotoTrabajo,
  MAX_FOTOS_POR_TRABAJO,
  TrabajoFotoAdmin,
  cloudinaryThumbUrl,
  mapEvidenciaTipoToEtapa,
} from '../../core/models/trabajo.models';
import { AppModalShellComponent } from '../common/modal-shell.component';
import { TrabajoFormContext } from './admin-workspace.service';

interface OrderEvidenciaChoice {
  evidenciaFotoId: string;
  url: string;
  descripcion?: string | null;
  selected: boolean;
  etiqueta: EtapaFotoTrabajo | null;
  esPortada: boolean;
}

interface PendingNewPhoto {
  localId: string;
  blob: Blob;
  filename: string;
  previewUrl: string;
  etiqueta: EtapaFotoTrabajo | null;
  esPortada: boolean;
}

@Component({
  selector: 'app-trabajo-form-modal',
  standalone: true,
  imports: [FormsModule, AppModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell
      titleId="trabajo-form-title"
      maxWidthClass="max-w-2xl"
      (closed)="close.emit()"
    >
      <form (ngSubmit)="submit()" class="flex flex-col max-h-[90vh]">
        <!-- Header -->
        <div class="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-border-subtle shrink-0">
          <div>
            <span class="font-tech text-[10px] font-bold uppercase tracking-widest text-volt">
              Galería pública
            </span>
            <h2
              id="trabajo-form-title"
              class="font-display text-lg font-bold text-primary"
            >
              {{ isEdit() ? 'Editar trabajo publicado' : context().fromOrder ? 'Publicar trabajo desde orden' : 'Nuevo trabajo en galería' }}
            </h2>
          </div>

          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar"
            class="h-9 w-9 rounded-full bg-elevated hover:bg-border-subtle text-primary flex items-center justify-center cursor-pointer"
          >
            <i class="bx bx-x text-xl"></i>
          </button>
        </div>

        <!-- Body -->
        <div class="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          <!-- Aviso de privacidad -->
          <div class="rounded-2xl bg-sky-500/10 border border-sky-500/25 p-3 text-xs text-sky-700 dark:text-sky-300 flex items-start gap-2">
            <i class="bx bx-shield-quarter text-base shrink-0 mt-0.5"></i>
            <span>Recordá evitar mostrar patentes o datos personales en las fotos públicas. El nombre del cliente, patente y precios nunca se publican.</span>
          </div>

          @if (errorMessage()) {
            <div class="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-600 dark:text-rose-400">
              {{ errorMessage() }}
            </div>
          }

          <!-- Título -->
          <div>
            <label for="tr-titulo" class="block text-xs font-tech font-bold uppercase tracking-wider text-secondary mb-1.5">
              Título del trabajo *
            </label>
            <input
              id="tr-titulo"
              type="text"
              name="titulo"
              required
              minlength="3"
              maxlength="140"
              [ngModel]="titulo()"
              (ngModelChange)="titulo.set($event)"
              placeholder="Ej: Cambio de kit de distribución y bomba de agua"
              class="w-full h-11 px-3.5 rounded-2xl bg-elevated border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt"
            />
          </div>

          <!-- Vehículo y Categoría -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="tr-vehiculo" class="block text-xs font-tech font-bold uppercase tracking-wider text-secondary mb-1.5">
                Vehículo (opcional, sin patente)
              </label>
              <input
                id="tr-vehiculo"
                type="text"
                name="vehiculo"
                maxlength="100"
                [ngModel]="vehiculo()"
                (ngModelChange)="vehiculo.set($event)"
                placeholder="Ej: VW Gol Trend 2018"
                class="w-full h-11 px-3.5 rounded-2xl bg-elevated border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt"
              />
            </div>

            <div>
              <label for="tr-categoria" class="block text-xs font-tech font-bold uppercase tracking-wider text-secondary mb-1.5">
                Categoría
              </label>
              <select
                id="tr-categoria"
                name="categoria"
                [ngModel]="categoria()"
                (ngModelChange)="categoria.set($event)"
                class="w-full h-11 px-3.5 rounded-2xl bg-elevated border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
              >
                @for (cat of categorias; track cat.value) {
                  <option [value]="cat.value">{{ cat.label }}</option>
                }
              </select>
            </div>
          </div>

          <!-- Descripción -->
          <div>
            <label for="tr-descripcion" class="block text-xs font-tech font-bold uppercase tracking-wider text-secondary mb-1.5">
              Descripción breve (opcional)
            </label>
            <textarea
              id="tr-descripcion"
              name="descripcion"
              rows="3"
              maxlength="1500"
              [ngModel]="descripcion()"
              (ngModelChange)="descripcion.set($event)"
              placeholder="Contá qué problema tenía y qué trabajo se realizó..."
              class="w-full px-3.5 py-2.5 rounded-2xl bg-elevated border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt resize-none"
            ></textarea>
          </div>

          <!-- Switches Publicado / Destacado -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="flex items-center justify-between gap-3 rounded-2xl bg-surface border border-border-subtle p-3 cursor-pointer">
              <div>
                <p class="text-xs font-bold text-primary">Publicado en la web</p>
                <p class="text-[11px] text-muted">Visible en la página principal y en la galería</p>
              </div>
              <input
                type="checkbox"
                name="publicado"
                [ngModel]="publicado()"
                (ngModelChange)="publicado.set($event)"
                class="h-5 w-5 accent-red-600 rounded cursor-pointer"
              />
            </label>

            <label class="flex items-center justify-between gap-3 rounded-2xl bg-surface border border-border-subtle p-3 cursor-pointer">
              <div>
                <p class="text-xs font-bold text-primary">Destacado</p>
                <p class="text-[11px] text-muted">Aparece primero en la galería</p>
              </div>
              <input
                type="checkbox"
                name="destacado"
                [ngModel]="destacado()"
                (ngModelChange)="destacado.set($event)"
                class="h-5 w-5 accent-amber-500 rounded cursor-pointer"
              />
            </label>
          </div>

          <!-- SECCIÓN DE FOTOS -->
          <div class="space-y-4 pt-2 border-t border-border-subtle">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-tech font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <i class="bx bx-images text-volt text-base"></i>
                <span>Fotos del trabajo ({{ totalSelectedPhotos() }} / {{ maxFotos }})</span>
              </h3>
              <span class="text-[11px] text-muted">Máx. {{ maxFotos }} · 1 portada</span>
            </div>

            <!-- Fotos existentes (modo edición o ya subidas tras reintento) -->
            @if (existingFotos().length > 0) {
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                @for (foto of existingFotos(); track foto.id) {
                  <div class="rounded-2xl bg-surface border overflow-hidden" [class]="foto.esPortada ? 'border-volt ring-1 ring-volt/40' : 'border-border-subtle'">
                    <div class="relative aspect-[4/3] bg-elevated">
                      <img [src]="thumb(foto.url)" alt="Foto del trabajo" class="h-full w-full object-cover" />
                      <button
                        type="button"
                        [disabled]="deletingFotoId() === foto.id"
                        (click)="removeExistingPhoto(foto)"
                        aria-label="Eliminar foto"
                        class="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center text-sm cursor-pointer disabled:opacity-50"
                      >
                        <i class="bx bx-trash"></i>
                      </button>
                      <button
                        type="button"
                        (click)="setExistingCover(foto.id)"
                        class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase cursor-pointer"
                        [class]="foto.esPortada ? 'bg-volt text-white' : 'bg-black/65 text-white/90 hover:bg-black'"
                      >
                        {{ foto.esPortada ? '★ Portada' : 'Portada' }}
                      </button>
                    </div>
                    <div class="p-2">
                      <select
                        [ngModel]="foto.etiqueta ?? ''"
                        (ngModelChange)="setExistingEtiqueta(foto.id, $event)"
                        [ngModelOptions]="{ standalone: true }"
                        class="w-full h-8 px-2 rounded-lg bg-elevated border border-border-subtle text-[11px] text-primary"
                      >
                        <option value="">Sin etapa</option>
                        @for (et of etapas; track et.value) {
                          <option [value]="et.value">{{ et.label }}</option>
                        }
                      </select>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Fotos de la orden para reutilizar (modo desde orden) -->
            @if (!isEdit() && orderEvidencias().length > 0) {
              <div class="space-y-2">
                <p class="text-xs text-secondary">
                  Elegí qué fotos de la orden <strong class="font-mono">{{ context().fromOrder?.codigoOrden }}</strong> querés mostrar:
                </p>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  @for (ev of orderEvidencias(); track ev.evidenciaFotoId) {
                    <div
                      class="rounded-2xl bg-surface border overflow-hidden transition-all"
                      [class]="ev.selected ? (ev.esPortada ? 'border-volt ring-2 ring-volt/35' : 'border-emerald-500/70') : 'border-border-subtle opacity-60'"
                    >
                      <div class="relative aspect-[4/3] bg-elevated">
                        <img [src]="thumb(ev.url)" [alt]="ev.descripcion || 'Evidencia'" class="h-full w-full object-cover" />
                        <button
                          type="button"
                          (click)="toggleOrderEvidencia(ev.evidenciaFotoId)"
                          class="absolute top-1.5 right-1.5 h-7 w-7 rounded-full flex items-center justify-center text-white text-base cursor-pointer"
                          [class]="ev.selected ? 'bg-emerald-600' : 'bg-black/65 hover:bg-black'"
                          [attr.aria-label]="ev.selected ? 'Quitar foto' : 'Seleccionar foto'"
                        >
                          <i class="bx" [class.bx-check]="ev.selected" [class.bx-plus]="!ev.selected"></i>
                        </button>
                        @if (ev.selected) {
                          <button
                            type="button"
                            (click)="setOrderEvidenciaCover(ev.evidenciaFotoId)"
                            class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase cursor-pointer"
                            [class]="ev.esPortada ? 'bg-volt text-white' : 'bg-black/65 text-white/90 hover:bg-black'"
                          >
                            {{ ev.esPortada ? '★ Portada' : 'Portada' }}
                          </button>
                        }
                      </div>
                      @if (ev.selected) {
                        <div class="p-2">
                          <select
                            [ngModel]="ev.etiqueta ?? ''"
                            (ngModelChange)="setOrderEvidenciaEtiqueta(ev.evidenciaFotoId, $event)"
                            [ngModelOptions]="{ standalone: true }"
                            class="w-full h-8 px-2 rounded-lg bg-elevated border border-border-subtle text-[11px] text-primary"
                          >
                            <option value="">Sin etapa</option>
                            @for (et of etapas; track et.value) {
                              <option [value]="et.value">{{ et.label }}</option>
                            }
                          </select>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Fotos nuevas pendientes por subir -->
            @if (pendingPhotos().length > 0) {
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                @for (p of pendingPhotos(); track p.localId) {
                  <div class="rounded-2xl bg-surface border overflow-hidden" [class]="p.esPortada ? 'border-volt ring-1 ring-volt/40' : 'border-border-subtle'">
                    <div class="relative aspect-[4/3] bg-elevated">
                      <img [src]="p.previewUrl" alt="Nueva foto" class="h-full w-full object-cover" />
                      <button
                        type="button"
                        (click)="removePendingPhoto(p.localId)"
                        aria-label="Quitar foto"
                        class="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center text-sm cursor-pointer"
                      >
                        <i class="bx bx-x"></i>
                      </button>
                      <button
                        type="button"
                        (click)="setPendingCover(p.localId)"
                        class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase cursor-pointer"
                        [class]="p.esPortada ? 'bg-volt text-white' : 'bg-black/65 text-white/90 hover:bg-black'"
                      >
                        {{ p.esPortada ? '★ Portada' : 'Portada' }}
                      </button>
                    </div>
                    <div class="p-2">
                      <select
                        [ngModel]="p.etiqueta ?? ''"
                        (ngModelChange)="setPendingEtiqueta(p.localId, $event)"
                        [ngModelOptions]="{ standalone: true }"
                        class="w-full h-8 px-2 rounded-lg bg-elevated border border-border-subtle text-[11px] text-primary"
                      >
                        <option value="">Sin etapa</option>
                        @for (et of etapas; track et.value) {
                          <option [value]="et.value">{{ et.label }}</option>
                        }
                      </select>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Botones para subir fotos nuevas -->
            @if (remainingSlots() > 0) {
              <div class="grid grid-cols-2 gap-2.5">
                <input
                  #cameraInput
                  type="file"
                  accept="image/*"
                  capture="environment"
                  class="hidden"
                  (change)="onFilesSelected($event)"
                />
                <input
                  #galleryInput
                  type="file"
                  accept="image/*"
                  multiple
                  class="hidden"
                  (change)="onFilesSelected($event)"
                />
                <button
                  type="button"
                  [disabled]="isCompressing()"
                  (click)="cameraInput.click()"
                  class="h-11 rounded-2xl bg-elevated hover:bg-border-subtle border border-dashed border-border-subtle text-xs font-semibold text-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <i class="bx bx-camera text-lg text-volt"></i>
                  <span>{{ isCompressing() ? 'Procesando...' : 'Sacar foto' }}</span>
                </button>
                <button
                  type="button"
                  [disabled]="isCompressing()"
                  (click)="galleryInput.click()"
                  class="h-11 rounded-2xl bg-elevated hover:bg-border-subtle border border-dashed border-border-subtle text-xs font-semibold text-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <i class="bx bx-upload text-lg text-volt"></i>
                  <span>Subir de galería</span>
                </button>
              </div>
            }
          </div>
        </div>

        <!-- Footer -->
        <div class="px-5 sm:px-6 py-4 border-t border-border-subtle bg-surface flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            [disabled]="isSaving()"
            (click)="close.emit()"
            class="h-11 px-5 rounded-full bg-elevated hover:bg-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-secondary cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            [disabled]="isSaving() || isCompressing()"
            class="btn-red h-11 px-6 rounded-full text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            @if (isSaving()) {
              <i class="bx bx-loader-alt bx-spin text-base"></i>
              <span>{{ saveStatus() || 'Guardando...' }}</span>
            } @else {
              <i class="bx bx-save text-base"></i>
              <span>{{ isEdit() ? 'Guardar cambios' : 'Publicar trabajo' }}</span>
            }
          </button>
        </div>
      </form>
    </app-modal-shell>
  `,
})
export class TrabajoFormModalComponent implements OnDestroy {
  private readonly trabajosService = inject(TrabajosService);
  private readonly compressor = inject(ImageCompressorService);

  context = input.required<TrabajoFormContext>();
  close = output<void>();
  saved = output<void>();
  partialSaved = output<number>();

  private createdTrabajoId: string | null = null;

  readonly categorias = CATEGORIA_TRABAJO_OPTIONS;
  readonly etapas = ETAPA_FOTO_OPTIONS;
  readonly maxFotos = MAX_FOTOS_POR_TRABAJO;

  readonly titulo = signal('');
  readonly vehiculo = signal('');
  readonly categoria = signal<CategoriaTrabajo>('MECANICA_GENERAL');
  readonly descripcion = signal('');
  readonly publicado = signal(true);
  readonly destacado = signal(false);

  readonly existingFotos = signal<TrabajoFotoAdmin[]>([]);
  readonly orderEvidencias = signal<OrderEvidenciaChoice[]>([]);
  readonly pendingPhotos = signal<PendingNewPhoto[]>([]);

  readonly isCompressing = signal(false);
  readonly isSaving = signal(false);
  readonly saveStatus = signal('');
  readonly deletingFotoId = signal<string | null>(null);
  readonly errorMessage = signal('');

  readonly isEdit = computed(() => this.context().mode === 'edit' && Boolean(this.context().trabajo));

  readonly selectedOrderCount = computed(
    () => this.orderEvidencias().filter((ev) => ev.selected).length
  );

  readonly totalSelectedPhotos = computed(
    () =>
      this.existingFotos().length +
      this.selectedOrderCount() +
      this.pendingPhotos().length
  );

  readonly remainingSlots = computed(() =>
    Math.max(0, MAX_FOTOS_POR_TRABAJO - this.totalSelectedPhotos())
  );

  constructor() {
    effect(() => {
      const ctx = this.context();
      untracked(() => {
        this.createdTrabajoId = null;
        this.clearPendingPreviews();
        this.errorMessage.set('');

        if (ctx.mode === 'edit' && ctx.trabajo) {
          const t = ctx.trabajo;
          this.titulo.set(t.titulo);
          this.vehiculo.set(t.vehiculo ?? '');
          this.categoria.set(t.categoria);
          this.descripcion.set(t.descripcion ?? '');
          this.publicado.set(t.publicado);
          this.destacado.set(t.destacado);
          this.existingFotos.set((t.fotos ?? []).map((f) => ({ ...f })));
          this.orderEvidencias.set([]);
        } else if (ctx.fromOrder) {
          const ord = ctx.fromOrder;
          const vehiculoTxt = [ord.vehiculo?.marca, ord.vehiculo?.modelo, ord.vehiculo?.anio || '']
            .filter(Boolean)
            .join(' ')
            .trim();
          const motivosTitulos = (ord.motivos ?? [])
            .map((m) => m.titulo)
            .filter(Boolean)
            .slice(0, 2)
            .join(' + ');

          this.titulo.set(motivosTitulos || `Trabajo en ${vehiculoTxt || 'vehículo'}`);
          this.vehiculo.set(vehiculoTxt);
          this.categoria.set('MECANICA_GENERAL');
          this.descripcion.set('');
          this.publicado.set(true);
          this.destacado.set(false);
          this.existingFotos.set([]);

          const evs = (ord.evidencias ?? []).slice(0, MAX_FOTOS_POR_TRABAJO);
          const preferredCoverIdx = Math.max(
            0,
            evs.findIndex((e) => e.tipo === 'ENTREGA')
          );
          this.orderEvidencias.set(
            evs.map((e, i) => ({
              evidenciaFotoId: e.id,
              url: e.url,
              descripcion: e.descripcion,
              selected: true,
              etiqueta: mapEvidenciaTipoToEtapa(e.tipo),
              esPortada: i === preferredCoverIdx,
            }))
          );
        } else {
          this.titulo.set('');
          this.vehiculo.set('');
          this.categoria.set('MECANICA_GENERAL');
          this.descripcion.set('');
          this.publicado.set(true);
          this.destacado.set(false);
          this.existingFotos.set([]);
          this.orderEvidencias.set([]);
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.clearPendingPreviews();
  }

  async onFilesSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const files = inputEl.files ? Array.from(inputEl.files) : [];
    inputEl.value = '';
    if (files.length === 0) return;

    const available = this.remainingSlots();
    if (available <= 0) return;

    const slice = files.slice(0, available);
    this.isCompressing.set(true);
    this.errorMessage.set('');

    try {
      const added: PendingNewPhoto[] = [];
      for (let i = 0; i < slice.length; i++) {
        const compressed = await this.compressor.compressImage(slice[i]);
        const previewUrl = URL.createObjectURL(compressed.blob);
        added.push({
          localId: `${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          blob: compressed.blob,
          filename: `trabajo_${Date.now()}_${i}.webp`,
          previewUrl,
          etiqueta: null,
          esPortada: false,
        });
      }

      const hasCoverAlready = this.hasAnyCover();
      if (!hasCoverAlready && added.length > 0) {
        added[0].esPortada = true;
      }

      this.pendingPhotos.update((prev) => [...prev, ...added]);
    } catch {
      this.errorMessage.set('No se pudo procesar alguna de las imágenes seleccionadas.');
    } finally {
      this.isCompressing.set(false);
    }
  }

  toggleOrderEvidencia(evId: string): void {
    const current = this.orderEvidencias();
    const target = current.find((item) => item.evidenciaFotoId === evId);
    if (!target) return;

    if (!target.selected && this.remainingSlots() <= 0) {
      this.errorMessage.set(`Máximo ${MAX_FOTOS_POR_TRABAJO} fotos por trabajo.`);
      return;
    }

    const updated = current.map((item) =>
      item.evidenciaFotoId === evId
        ? { ...item, selected: !item.selected, esPortada: item.selected ? false : item.esPortada }
        : item
    );
    this.orderEvidencias.set(updated);
    this.ensureSingleCover();
  }

  setOrderEvidenciaEtiqueta(evId: string, value: string): void {
    const etiqueta = value ? (value as EtapaFotoTrabajo) : null;
    this.orderEvidencias.update((list) =>
      list.map((item) => (item.evidenciaFotoId === evId ? { ...item, etiqueta } : item))
    );
  }

  setOrderEvidenciaCover(evId: string): void {
    this.orderEvidencias.update((list) =>
      list.map((item) => ({ ...item, esPortada: item.evidenciaFotoId === evId }))
    );
    this.pendingPhotos.update((list) => list.map((p) => ({ ...p, esPortada: false })));
  }

  setExistingEtiqueta(fotoId: string, value: string): void {
    const etiqueta = value ? (value as EtapaFotoTrabajo) : null;
    this.existingFotos.update((list) =>
      list.map((f) => (f.id === fotoId ? { ...f, etiqueta } : f))
    );
  }

  setExistingCover(fotoId: string): void {
    this.existingFotos.update((list) =>
      list.map((f) => ({ ...f, esPortada: f.id === fotoId }))
    );
    this.pendingPhotos.update((list) => list.map((p) => ({ ...p, esPortada: false })));
  }

  setPendingEtiqueta(localId: string, value: string): void {
    const etiqueta = value ? (value as EtapaFotoTrabajo) : null;
    this.pendingPhotos.update((list) =>
      list.map((p) => (p.localId === localId ? { ...p, etiqueta } : p))
    );
  }

  setPendingCover(localId: string): void {
    this.existingFotos.update((list) => list.map((f) => ({ ...f, esPortada: false })));
    this.orderEvidencias.update((list) => list.map((e) => ({ ...e, esPortada: false })));
    this.pendingPhotos.update((list) =>
      list.map((p) => ({ ...p, esPortada: p.localId === localId }))
    );
  }

  removePendingPhoto(localId: string): void {
    const target = this.pendingPhotos().find((p) => p.localId === localId);
    if (target) URL.revokeObjectURL(target.previewUrl);
    this.pendingPhotos.update((list) => list.filter((p) => p.localId !== localId));
    this.ensureSingleCover();
  }

  async removeExistingPhoto(foto: TrabajoFotoAdmin): Promise<void> {
    const trabajoId = this.context().trabajo?.id ?? this.createdTrabajoId;
    if (!trabajoId) return;
    this.deletingFotoId.set(foto.id);
    this.errorMessage.set('');
    try {
      await firstValueFrom(this.trabajosService.deleteTrabajoFoto(trabajoId, foto.id));
      this.existingFotos.update((list) => list.filter((f) => f.id !== foto.id));
      this.ensureSingleCover();
    } catch {
      this.errorMessage.set('No se pudo eliminar la foto.');
    } finally {
      this.deletingFotoId.set(null);
    }
  }

  async submit(): Promise<void> {
    if (this.isSaving() || this.isCompressing()) return;

    this.errorMessage.set('');
    const title = this.titulo().trim();
    if (title.length < 3) {
      this.errorMessage.set('Ingresá un título de al menos 3 caracteres.');
      return;
    }

    if (this.publicado() && this.totalSelectedPhotos() === 0) {
      this.errorMessage.set('Para publicar en la galería necesitás al menos 1 foto (o desmarcá "Publicado").');
      return;
    }

    this.isSaving.set(true);
    try {
      let trabajoId: string;
      const existingId =
        this.isEdit() && this.context().trabajo
          ? this.context().trabajo!.id
          : this.createdTrabajoId;

      if (existingId) {
        trabajoId = existingId;
        this.saveStatus.set('Guardando...');
        await firstValueFrom(
          this.trabajosService.updateTrabajo(trabajoId, {
            titulo: title,
            vehiculo: this.vehiculo().trim() || null,
            categoria: this.categoria(),
            descripcion: this.descripcion().trim() || null,
            publicado: this.publicado(),
            destacado: this.destacado(),
            fotos: this.existingFotos().map((f, index) => ({
              id: f.id,
              etiqueta: f.etiqueta ?? null,
              esPortada: f.esPortada,
              ordenVisual: index,
            })),
          })
        );
      } else {
        this.saveStatus.set('Creando trabajo...');
        const selectedEvidencias = this.orderEvidencias()
          .filter((ev) => ev.selected)
          .map((ev) => ({
            evidenciaFotoId: ev.evidenciaFotoId,
            etiqueta: ev.etiqueta,
            esPortada: ev.esPortada,
          }));

        const created = await firstValueFrom(
          this.trabajosService.createTrabajo({
            titulo: title,
            vehiculo: this.vehiculo().trim() || undefined,
            categoria: this.categoria(),
            descripcion: this.descripcion().trim() || undefined,
            publicado: this.publicado(),
            destacado: this.destacado(),
            ordenId: this.context().fromOrder?.id,
            evidencias: selectedEvidencias.length > 0 ? selectedEvidencias : undefined,
          })
        );
        trabajoId = created.id;
        this.createdTrabajoId = created.id;
        if ((created.fotos ?? []).length > 0) {
          this.existingFotos.set(created.fotos.map((f) => ({ ...f })));
          this.orderEvidencias.set([]);
        }
      }

      const pending = this.pendingPhotos();
      if (pending.length > 0) {
        const uploadedFotos: TrabajoFotoAdmin[] = [];
        const failedPhotos: PendingNewPhoto[] = [];

        for (let i = 0; i < pending.length; i++) {
          const photo = pending[i];
          this.saveStatus.set(`Subiendo foto ${i + 1}/${pending.length}...`);
          try {
            const uploaded = await firstValueFrom(
              this.trabajosService.uploadTrabajoFoto(trabajoId, photo.blob, {
                filename: photo.filename,
                etiqueta: photo.etiqueta,
                esPortada: photo.esPortada,
              })
            );
            URL.revokeObjectURL(photo.previewUrl);
            uploadedFotos.push(uploaded);
          } catch {
            failedPhotos.push(photo);
          }
        }

        if (uploadedFotos.length > 0) {
          this.existingFotos.update((prev) => [...prev, ...uploadedFotos]);
        }
        this.pendingPhotos.set(failedPhotos);

        if (failedPhotos.length > 0) {
          this.errorMessage.set(
            `El trabajo se guardó, pero ${failedPhotos.length} foto(s) no se pudieron subir. Podés reintentar guardar o cerrar este formulario.`
          );
          this.partialSaved.emit(failedPhotos.length);
          return;
        }
      }

      this.saved.emit();
    } catch {
      this.errorMessage.set('No se pudo guardar el trabajo. Revisá los datos e intentá de nuevo.');
    } finally {
      this.isSaving.set(false);
      this.saveStatus.set('');
    }
  }

  thumb(url: string): string {
    return cloudinaryThumbUrl(url, 400, 300);
  }

  private hasAnyCover(): boolean {
    return (
      this.existingFotos().some((f) => f.esPortada) ||
      this.orderEvidencias().some((e) => e.selected && e.esPortada) ||
      this.pendingPhotos().some((p) => p.esPortada)
    );
  }

  private ensureSingleCover(): void {
    if (this.hasAnyCover()) return;
    if (this.existingFotos().length > 0) {
      this.setExistingCover(this.existingFotos()[0].id);
      return;
    }
    const firstSelected = this.orderEvidencias().find((e) => e.selected);
    if (firstSelected) {
      this.setOrderEvidenciaCover(firstSelected.evidenciaFotoId);
      return;
    }
    if (this.pendingPhotos().length > 0) {
      this.setPendingCover(this.pendingPhotos()[0].localId);
    }
  }

  private clearPendingPreviews(): void {
    const current = untracked(() => this.pendingPhotos());
    if (current.length === 0) return;
    for (const p of current) {
      URL.revokeObjectURL(p.previewUrl);
    }
    this.pendingPhotos.set([]);
  }
}
