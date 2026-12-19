import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MediaService, TipoEvidencia } from '../../core/services/media.service';
import { ImageCompressorService } from '../../core/services/image-compressor.service';
import { OrderCard } from '../../core/models/workshop.models';
import { AppModalShellComponent } from '../common/modal-shell.component';

export type TipoEvidenciaOption = TipoEvidencia;

interface EvidenciaItem {
  id: string;
  url: string;
  tipo: string;
  descripcion?: string | null;
  createdAt?: string;
}

interface PendingUpload {
  id: string;
  blob: Blob;
  previewUrl: string;
  sizeKb: number;
  descripcion: string;
  tipo: TipoEvidenciaOption;
}

@Component({
  selector: 'app-order-photos-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, AppModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell titleId="photos-modal-title" maxWidthClass="max-w-2xl" (closed)="close.emit()">

        <!-- Header -->
        <header class="px-4 sm:px-6 py-4 bg-carbon text-white flex items-center justify-between gap-2 shrink-0 border-b border-border-dark">
          <div class="flex items-center gap-3 min-w-0">
            <div class="h-10 w-10 shrink-0 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow">
              <i class="bx bx-camera"></i>
            </div>
            <div class="min-w-0">
              <h2 id="photos-modal-title" class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white truncate">
                Fotos del Auto ({{ photos().length }})
              </h2>
              <p class="font-mono text-xs text-zinc-300 truncate">
                {{ order().vehiculo?.patente || 'SIN PATENTE' }} · {{ order().vehiculo?.marca }} {{ order().vehiculo?.modelo }}
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar fotos"
            class="h-10 w-10 shrink-0 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <!-- Contenido -->
        <div class="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 text-primary">

          <!-- Vista ampliada si hay foto seleccionada -->
          @if (zoomedPhoto(); as zoomed) {
            <div class="rounded-2xl bg-carbon border border-border-subtle overflow-hidden">
              <div class="relative bg-black flex items-center justify-center max-h-80">
                <img [src]="zoomed.url" [alt]="zoomed.descripcion || 'Foto del vehículo'" class="max-h-80 w-full object-contain" />
                <button
                  type="button"
                  (click)="zoomedPhoto.set(null)"
                  aria-label="Cerrar ampliación"
                  class="absolute top-3 right-3 h-9 w-9 rounded-full bg-black/70 text-white hover:bg-black flex items-center justify-center cursor-pointer"
                >
                  <i class="bx bx-x text-xl"></i>
                </button>
              </div>
              <div class="p-3 flex items-center justify-between gap-3 text-xs text-zinc-200">
                <div class="min-w-0">
                  <span class="inline-block px-2 py-0.5 rounded bg-volt/20 text-volt font-bold text-[10px] uppercase mr-2">
                    {{ stageLabel(zoomed.tipo) }}
                  </span>
                  <span>{{ zoomed.descripcion || 'Sin detalle' }}</span>
                </div>
                @if (zoomed.createdAt) {
                  <span class="font-mono text-[11px] text-zinc-400 shrink-0">{{ zoomed.createdAt | date:'dd/MM HH:mm' }}</span>
                }
              </div>
            </div>
          }

          <!-- Galería actual -->
          @if (photos().length > 0) {
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              @for (ev of photos(); track ev.id) {
                <article class="rounded-2xl overflow-hidden bg-card border border-border-subtle flex flex-col">
                  <div class="relative group cursor-pointer" (click)="zoomedPhoto.set(ev)">
                    <img [src]="ev.url" [alt]="ev.descripcion || 'Foto del auto'" loading="lazy" class="w-full h-32 object-cover bg-elevated" />
                    <span class="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold uppercase">
                      {{ stageLabel(ev.tipo) }}
                    </span>
                    @if (confirmDeleteId() === ev.id) {
                      <div
                        class="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-2 p-2"
                        (click)="$event.stopPropagation()"
                      >
                        <span class="text-xs text-white font-semibold text-center">¿Borrar foto?</span>
                        <div class="flex gap-2">
                          <button
                            type="button"
                            (click)="confirmDeleteId.set(null)"
                            class="px-2.5 py-1 rounded-lg bg-zinc-700 text-white text-xs font-semibold"
                          >
                            No
                          </button>
                          <button
                            type="button"
                            [disabled]="deletingId() === ev.id"
                            (click)="deleteExistingPhoto(ev.id)"
                            class="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                          >
                            {{ deletingId() === ev.id ? '...' : 'Sí' }}
                          </button>
                        </div>
                      </div>
                    } @else {
                      <button
                        type="button"
                        (click)="confirmDeleteId.set(ev.id); $event.stopPropagation()"
                        aria-label="Eliminar foto"
                        class="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/70 text-white hover:bg-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <i class="bx bx-trash text-base"></i>
                      </button>
                    }
                  </div>
                  <div class="p-2.5 text-xs flex-1 flex flex-col justify-between gap-1">
                    <p class="text-primary font-medium line-clamp-2">{{ ev.descripcion || 'Sin detalle' }}</p>
                    @if (ev.createdAt) {
                      <span class="text-[10px] font-mono text-muted">{{ ev.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                    }
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="rounded-2xl bg-card border border-dashed border-border-subtle p-6 text-center space-y-1.5">
              <i class="bx bx-images text-3xl text-muted"></i>
              <p class="text-sm font-semibold text-primary">Todavía no hay fotos de este auto</p>
              <p class="text-xs text-muted">Sacá o elegí fotos abajo para guardarlas con su detalle.</p>
            </div>
          }

          <!-- Panel para agregar nuevas fotos -->
          <section class="rounded-2xl bg-card border border-border-subtle p-4 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-sm font-bold text-primary flex items-center gap-2">
                <i class="bx bx-plus-circle text-volt text-lg"></i>
                <span>Agregar fotos</span>
              </h3>
              <span class="text-xs text-muted">Se comprimen solas</span>
            </div>

            <!-- Etapa de la foto -->
            <div>
              <span class="block text-xs font-semibold text-secondary mb-1.5">Momento</span>
              <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                @for (st of stages; track st.value) {
                  <button
                    type="button"
                    (click)="selectedStage.set(st.value)"
                    class="h-10 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer"
                    [class.bg-volt]="selectedStage() === st.value"
                    [class.text-white]="selectedStage() === st.value"
                    [class.border-volt]="selectedStage() === st.value"
                    [class.bg-elevated]="selectedStage() !== st.value"
                    [class.text-secondary]="selectedStage() !== st.value"
                    [class.border-border-subtle]="selectedStage() !== st.value"
                  >
                    {{ st.label }}
                  </button>
                }
              </div>
            </div>

            <!-- Descripción por defecto para las fotos que se elijan -->
            <div>
              <label class="block text-xs font-semibold text-secondary mb-1">Detalle / descripción (opcional)</label>
              <input
                type="text"
                [(ngModel)]="defaultDetalle"
                placeholder="Ej: Pastilla gastada, pérdida de aceite, paragolpes..."
                class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt"
              />
            </div>

            <!-- Botones Cámara y Galería -->
            <div class="grid grid-cols-2 gap-2.5">
              <label class="h-12 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold flex items-center justify-center gap-2 shadow-volt-glow active:scale-[0.98] transition-all cursor-pointer">
                <i class="bx bx-camera text-xl"></i>
                <span>Sacar foto</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  (change)="onFilesSelected($event)"
                  class="hidden"
                />
              </label>
              <label class="h-12 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-primary text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer">
                <i class="bx bx-images text-xl text-volt"></i>
                <span>Galería</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  (change)="onFilesSelected($event)"
                  class="hidden"
                />
              </label>
            </div>

            <!-- Cola de fotos listas para subir (con detalle editable por foto) -->
            @if (pendingUploads().length > 0) {
              <div class="space-y-3 pt-2 border-t border-border-subtle">
                <p class="text-xs font-semibold text-secondary">
                  Listas para guardar ({{ pendingUploads().length }})
                </p>

                <div class="space-y-2.5">
                  @for (item of pendingUploads(); track item.id) {
                    <div class="p-2.5 rounded-xl bg-elevated border border-border-subtle flex items-center gap-3">
                      <img [src]="item.previewUrl" alt="Vista previa" class="h-16 w-16 rounded-lg object-cover shrink-0 bg-canvas" />
                      <div class="flex-1 min-w-0 space-y-1.5">
                        <div class="flex items-center justify-between gap-2 text-[11px] text-muted">
                          <span class="font-semibold text-volt">{{ stageLabel(item.tipo) }}</span>
                          <span class="font-mono">{{ item.sizeKb }} KB</span>
                        </div>
                        <input
                          type="text"
                          [(ngModel)]="item.descripcion"
                          placeholder="Detalle de esta foto..."
                          class="w-full h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                        />
                      </div>
                      <button
                        type="button"
                        (click)="removePending(item.id)"
                        aria-label="Quitar de la lista"
                        class="h-9 w-9 shrink-0 rounded-lg bg-canvas text-muted hover:text-rose-500 flex items-center justify-center cursor-pointer"
                      >
                        <i class="bx bx-x text-xl"></i>
                      </button>
                    </div>
                  }
                </div>

                @if (errorMsg()) {
                  <p class="text-xs text-rose-500 font-semibold">{{ errorMsg() }}</p>
                }

                <button
                  type="button"
                  [disabled]="isUploading()"
                  (click)="uploadAllPending()"
                  class="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 transition-all cursor-pointer"
                >
                  @if (isUploading()) {
                    <i class="bx bx-loader-alt bx-spin text-xl"></i>
                    <span>{{ uploadProgress() }}</span>
                  } @else {
                    <i class="bx bx-cloud-upload text-xl"></i>
                    <span>Guardar {{ pendingUploads().length }} {{ pendingUploads().length === 1 ? 'foto' : 'fotos' }}</span>
                  }
                </button>
              </div>
            }
          </section>
        </div>
    </app-modal-shell>
  `,
})
export class OrderPhotosModalComponent {
  private readonly mediaService = inject(MediaService);
  private readonly compressor = inject(ImageCompressorService);
  private readonly destroyRef = inject(DestroyRef);

  order = input.required<OrderCard>();
  close = output<void>();
  photosUpdated = output<void>();

  readonly stages: ReadonlyArray<{ value: TipoEvidenciaOption; label: string }> = [
    { value: 'INGRESO', label: 'Ingreso' },
    { value: 'DIAGNOSTICO', label: 'En revisión' },
    { value: 'REPUESTO_DANIADO', label: 'Repuesto dañado' },
    { value: 'REPUESTO_NUEVO', label: 'Repuesto nuevo' },
    { value: 'ENTREGA', label: 'Terminado' },
  ];

  readonly selectedStage = signal<TipoEvidenciaOption>('DIAGNOSTICO');
  defaultDetalle = '';

  readonly localAdded = signal<EvidenciaItem[]>([]);
  readonly localDeletedIds = signal<Set<string>>(new Set());
  readonly pendingUploads = signal<PendingUpload[]>([]);
  readonly zoomedPhoto = signal<EvidenciaItem | null>(null);
  readonly confirmDeleteId = signal<string | null>(null);
  readonly deletingId = signal<string | null>(null);
  readonly isUploading = signal(false);
  readonly uploadProgress = signal('');
  readonly errorMsg = signal('');

  readonly photos = computed<EvidenciaItem[]>(() => {
    const base: EvidenciaItem[] = this.order().evidencias ?? [];
    const deleted = this.localDeletedIds();
    const added = this.localAdded();
    const seen = new Set<string>();
    return [...base, ...added].filter((ev) => {
      if (deleted.has(ev.id) || seen.has(ev.id)) return false;
      seen.add(ev.id);
      return true;
    });
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const item of this.pendingUploads()) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
  }

  stageLabel(tipo: string): string {
    switch (tipo) {
      case 'INGRESO': return 'Ingreso';
      case 'DIAGNOSTICO': return 'En revisión';
      case 'REPUESTO_DANIADO': return 'Repuesto';
      case 'REPUESTO_NUEVO': return 'Repuesto nuevo';
      case 'ENTREGA': return 'Terminado';
      default: return tipo || 'Foto';
    }
  }

  async onFilesSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files || []);
    inputEl.value = '';
    if (files.length === 0) return;

    this.errorMsg.set('');
    const etapa = this.selectedStage();
    const detalleBase = this.defaultDetalle.trim();

    for (const file of files.slice(0, 6)) {
      let blob: Blob = file;
      try {
        const compressed = await this.compressor.compressImage(file);
        blob = compressed.blob;
      } catch {
        blob = file;
      }

      const item: PendingUpload = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        blob,
        previewUrl: URL.createObjectURL(blob),
        sizeKb: Math.max(1, Math.round(blob.size / 1024)),
        descripcion: detalleBase,
        tipo: etapa,
      };
      this.pendingUploads.update((list) => [...list, item]);
    }
  }

  removePending(id: string): void {
    const target = this.pendingUploads().find((x) => x.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    this.pendingUploads.update((list) => list.filter((x) => x.id !== id));
  }

  async uploadAllPending(): Promise<void> {
    const ordenId = this.order()?.id;
    const queue = this.pendingUploads();
    if (!ordenId || queue.length === 0) return;

    this.isUploading.set(true);
    this.errorMsg.set('');

    let failed = 0;
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      this.uploadProgress.set(`Guardando ${i + 1} de ${queue.length}...`);
      try {
        const saved = await firstValueFrom(
          this.mediaService.uploadEvidence(
            ordenId,
            item.blob,
            `evidencia_${Date.now()}.webp`,
            item.tipo,
            item.descripcion.trim() || undefined
          )
        );
        this.localAdded.update((prev) => [...prev, saved]);
        this.removePending(item.id);
      } catch {
        failed++;
      }
    }

    this.isUploading.set(false);
    this.uploadProgress.set('');
    if (failed > 0) {
      this.errorMsg.set(`No se pudieron subir ${failed} foto(s). Probá de nuevo.`);
    }
    this.photosUpdated.emit();
  }

  async deleteExistingPhoto(evidenciaId: string): Promise<void> {
    this.deletingId.set(evidenciaId);
    try {
      await firstValueFrom(this.mediaService.deleteEvidence(evidenciaId));
      this.localDeletedIds.update((prev) => {
        const next = new Set(prev);
        next.add(evidenciaId);
        return next;
      });
      if (this.zoomedPhoto()?.id === evidenciaId) {
        this.zoomedPhoto.set(null);
      }
      this.confirmDeleteId.set(null);
      this.photosUpdated.emit();
    } catch {
      this.errorMsg.set('No se pudo borrar la foto. Probá de nuevo.');
    } finally {
      this.deletingId.set(null);
    }
  }
}
