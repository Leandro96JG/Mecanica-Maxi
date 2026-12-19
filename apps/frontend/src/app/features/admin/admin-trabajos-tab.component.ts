import {
  Component,
  ChangeDetectionStrategy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { TrabajosService } from '../../core/services/trabajos.service';
import {
  CATEGORIA_TRABAJO_OPTIONS,
  CategoriaTrabajo,
  TrabajoAdmin,
  categoriaTrabajoLabel,
  cloudinaryThumbUrl,
} from '../../core/models/trabajo.models';
import { ConfirmDialogComponent } from '../common/confirm-dialog.component';
import { AdminWorkspaceService } from './admin-workspace.service';

@Component({
  selector: 'app-admin-trabajos-tab',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-5">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-volt inline-block"></span>
            <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-volt">
              Galería pública
            </span>
          </div>
          <h1 class="font-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-primary">
            Biblioteca de <span class="text-volt">Trabajos</span>
          </h1>
          <p class="text-xs sm:text-sm text-muted">
            {{ publicadosCount() }} publicados · {{ ocultosCount() }} ocultos
          </p>
        </div>

        <div class="flex items-center gap-2">
          <a
            routerLink="/trabajos"
            target="_blank"
            rel="noopener"
            class="h-10 px-4 rounded-xl bg-card border border-border-subtle hover:border-volt text-xs font-tech font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5 transition-colors"
          >
            <i class="bx bx-link-external text-base text-volt"></i>
            <span>Ver web</span>
          </a>
          <button
            type="button"
            (click)="ws.openCreateTrabajo()"
            class="btn-red h-10 px-4 rounded-xl text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <i class="bx bx-plus text-lg"></i>
            <span>Nuevo trabajo</span>
          </button>
        </div>
      </div>

      <!-- Filtros -->
      <div class="rounded-2xl bg-card border border-border-subtle p-3.5 sm:p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div class="flex items-center gap-1.5 overflow-x-auto">
          @for (opt of estadoFilters; track opt.value) {
            <button
              type="button"
              (click)="estadoFilter.set(opt.value)"
              class="shrink-0 h-9 px-3.5 rounded-full text-xs font-tech font-bold uppercase tracking-wider transition-colors cursor-pointer"
              [class]="estadoFilter() === opt.value ? 'bg-volt text-white' : 'bg-elevated text-secondary hover:bg-border-subtle'"
            >
              {{ opt.label }}
            </button>
          }
        </div>

        <div class="flex flex-col sm:flex-row gap-2">
          <select
            [ngModel]="categoriaFilter()"
            (ngModelChange)="categoriaFilter.set($event)"
            class="h-9 px-3 rounded-xl bg-elevated border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
          >
            <option value="">Todas las categorías</option>
            @for (cat of categorias; track cat.value) {
              <option [value]="cat.value">{{ cat.label }}</option>
            }
          </select>

          <input
            type="search"
            [ngModel]="searchText()"
            (ngModelChange)="searchText.set($event)"
            placeholder="Buscar trabajo o auto..."
            class="h-9 px-3.5 rounded-xl bg-elevated border border-border-subtle text-xs text-primary placeholder:text-muted focus:outline-none focus:border-volt"
          />
        </div>
      </div>

      <!-- Contenido -->
      @if (loading()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (s of [1, 2, 3]; track s) {
            <div class="rounded-2xl bg-card border border-border-subtle overflow-hidden animate-pulse">
              <div class="aspect-[4/3] bg-elevated"></div>
              <div class="p-4 space-y-2.5">
                <div class="h-4 w-2/3 bg-elevated rounded"></div>
                <div class="h-3 w-1/3 bg-elevated rounded"></div>
              </div>
            </div>
          }
        </div>
      } @else if (filteredItems().length === 0) {
        <div class="rounded-3xl bg-card border border-border-subtle p-10 text-center space-y-3">
          <div class="h-14 w-14 mx-auto rounded-2xl bg-volt/10 text-volt flex items-center justify-center">
            <i class="bx bx-images text-3xl"></i>
          </div>
          <h2 class="font-tech text-lg font-bold uppercase text-primary">
            No hay trabajos para mostrar
          </h2>
          <p class="text-xs sm:text-sm text-muted max-w-md mx-auto">
            Cargá un trabajo nuevo o publicá uno directamente desde cualquier orden terminada en el Taller.
          </p>
          <button
            type="button"
            (click)="ws.openCreateTrabajo()"
            class="btn-red h-10 px-5 rounded-full text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <i class="bx bx-plus text-lg"></i>
            <span>Cargar primer trabajo</span>
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (item of filteredItems(); track item.id) {
            <article class="rounded-2xl bg-card border border-border-subtle overflow-hidden flex flex-col">
              <!-- Portada -->
              <div class="relative aspect-[4/3] bg-elevated overflow-hidden">
                @if (coverUrl(item); as img) {
                  <img
                    [src]="img"
                    [alt]="item.titulo"
                    class="h-full w-full object-cover"
                    [class.opacity-50]="!item.publicado"
                    loading="lazy"
                  />
                } @else {
                  <div class="h-full w-full flex flex-col items-center justify-center text-muted text-xs gap-1">
                    <i class="bx bx-image text-3xl"></i>
                    <span>Sin fotos</span>
                  </div>
                }

                <div class="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-tech font-bold uppercase tracking-wider"
                    [class]="item.publicado && fotosCount(item) > 0 ? 'bg-emerald-600 text-white' : 'bg-zinc-900/80 text-zinc-200'"
                  >
                    {{ item.publicado ? (fotosCount(item) > 0 ? 'Publicado' : 'Sin fotos') : 'Oculto' }}
                  </span>

                  <button
                    type="button"
                    [disabled]="isToggling(item.id)"
                    (click)="toggleDestacado(item)"
                    [title]="item.destacado ? 'Quitar destacado' : 'Destacar trabajo'"
                    class="h-8 w-8 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
                  >
                    <i class="bx text-lg" [class]="item.destacado ? 'bxs-star text-amber-400' : 'bx-star text-white/80'"></i>
                  </button>
                </div>

                <span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-mono inline-flex items-center gap-1">
                  <i class="bx bx-images text-xs"></i>
                  {{ fotosCount(item) }}
                </span>
              </div>

              <!-- Info -->
              <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex items-center justify-between gap-2 text-[10px] font-tech font-bold uppercase tracking-wider">
                    <span class="text-volt">{{ categoriaLabel(item.categoria) }}</span>
                    <span class="text-muted font-mono">{{ item.createdAt | date: 'dd/MM/yy' }}</span>
                  </div>
                  <h3 class="font-bold text-sm text-primary line-clamp-2 leading-snug">
                    {{ item.titulo }}
                  </h3>
                  @if (item.vehiculo) {
                    <p class="text-xs text-secondary truncate">{{ item.vehiculo }}</p>
                  }
                  @if (item.orden?.codigoOrden) {
                    <p class="text-[11px] font-mono text-muted">
                      Origen: {{ item.orden?.codigoOrden }}
                    </p>
                  }
                </div>

                <!-- Acciones -->
                <div class="pt-3 border-t border-border-subtle flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    [disabled]="isToggling(item.id)"
                    (click)="togglePublicado(item)"
                    class="h-8 px-3 rounded-lg text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                    [class]="item.publicado ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'"
                  >
                    {{ item.publicado ? 'Ocultar' : 'Publicar' }}
                  </button>

                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      (click)="copyPublicLink(item)"
                      title="Copiar link público"
                      class="h-8 w-8 rounded-lg bg-elevated hover:bg-border-subtle text-secondary hover:text-primary flex items-center justify-center cursor-pointer"
                    >
                      <i class="bx bx-share-alt text-base"></i>
                    </button>
                    <button
                      type="button"
                      (click)="ws.openEditTrabajo(item)"
                      title="Editar trabajo"
                      class="h-8 w-8 rounded-lg bg-elevated hover:bg-border-subtle text-secondary hover:text-primary flex items-center justify-center cursor-pointer"
                    >
                      <i class="bx bx-edit-alt text-base"></i>
                    </button>
                    @if (authService.isAdmin()) {
                      <button
                        type="button"
                        (click)="confirmDeleteTarget.set(item)"
                        title="Eliminar trabajo"
                        class="h-8 w-8 rounded-lg bg-elevated hover:bg-rose-500/15 text-secondary hover:text-rose-500 flex items-center justify-center cursor-pointer"
                      >
                        <i class="bx bx-trash text-base"></i>
                      </button>
                    }
                  </div>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </section>

    @if (confirmDeleteTarget(); as target) {
      <app-confirm-dialog
        title="¿Eliminar trabajo?"
        [message]="deleteDialogMessage(target)"
        confirmLabel="Sí, eliminar"
        [busy]="deleting()"
        (confirmed)="deleteTrabajo(target)"
        (cancelled)="confirmDeleteTarget.set(null)"
      />
    }
  `,
})
export class AdminTrabajosTabComponent {
  readonly authService = inject(AuthService);
  readonly ws = inject(AdminWorkspaceService);
  private readonly trabajosService = inject(TrabajosService);

  readonly categorias = CATEGORIA_TRABAJO_OPTIONS;
  readonly estadoFilters: ReadonlyArray<{ value: 'todos' | 'publicados' | 'ocultos'; label: string }> = [
    { value: 'todos', label: 'Todos' },
    { value: 'publicados', label: 'Publicados' },
    { value: 'ocultos', label: 'Ocultos' },
  ];

  readonly items = signal<TrabajoAdmin[]>([]);
  readonly loading = signal(true);
  readonly togglingIds = signal<ReadonlySet<string>>(new Set());
  readonly confirmDeleteTarget = signal<TrabajoAdmin | null>(null);
  readonly deleting = signal(false);

  readonly estadoFilter = signal<'todos' | 'publicados' | 'ocultos'>('todos');
  readonly categoriaFilter = signal<CategoriaTrabajo | ''>('');
  readonly searchText = signal('');

  readonly publicadosCount = computed(
    () => this.items().filter((i) => i.publicado).length
  );
  readonly ocultosCount = computed(
    () => this.items().filter((i) => !i.publicado).length
  );

  readonly filteredItems = computed(() => {
    const estado = this.estadoFilter();
    const cat = this.categoriaFilter();
    const q = this.searchText().trim().toLowerCase();

    return this.items().filter((item) => {
      if (estado === 'publicados' && !item.publicado) return false;
      if (estado === 'ocultos' && item.publicado) return false;
      if (cat && item.categoria !== cat) return false;
      if (q) {
        const hay = `${item.titulo} ${item.vehiculo ?? ''} ${item.descripcion ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  private loadSeq = 0;

  constructor() {
    effect(() => {
      this.ws.trabajosRefreshTick();
      untracked(() => {
        void this.loadItems();
      });
    });
  }

  isToggling(id: string): boolean {
    return this.togglingIds().has(id);
  }

  private setToggling(id: string, busy: boolean): void {
    this.togglingIds.update((prev) => {
      const next = new Set(prev);
      if (busy) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  async loadItems(): Promise<void> {
    const seq = ++this.loadSeq;
    this.loading.set(true);
    try {
      const list = await firstValueFrom(this.trabajosService.getAdminTrabajos());
      if (seq !== this.loadSeq) return;
      this.items.set(list);
    } catch {
      if (seq !== this.loadSeq) return;
      this.ws.showToast('No se pudieron cargar los trabajos de la galería');
    } finally {
      if (seq === this.loadSeq) {
        this.loading.set(false);
      }
    }
  }

  async togglePublicado(item: TrabajoAdmin): Promise<void> {
    this.setToggling(item.id, true);
    try {
      const updated = await firstValueFrom(
        this.trabajosService.updateTrabajo(item.id, { publicado: !item.publicado })
      );
      this.items.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
      this.ws.showToast(updated.publicado ? 'Trabajo publicado en la web' : 'Trabajo ocultado');
    } catch {
      this.ws.showToast('No se pudo actualizar la visibilidad');
    } finally {
      this.setToggling(item.id, false);
    }
  }

  async toggleDestacado(item: TrabajoAdmin): Promise<void> {
    this.setToggling(item.id, true);
    try {
      const updated = await firstValueFrom(
        this.trabajosService.updateTrabajo(item.id, { destacado: !item.destacado })
      );
      this.items.update((list) => list.map((i) => (i.id === updated.id ? updated : i)));
      this.ws.showToast(updated.destacado ? 'Trabajo destacado' : 'Quitado de destacados');
    } catch {
      this.ws.showToast('No se pudo actualizar el destacado');
    } finally {
      this.setToggling(item.id, false);
    }
  }

  async deleteTrabajo(item: TrabajoAdmin): Promise<void> {
    this.deleting.set(true);
    try {
      await firstValueFrom(this.trabajosService.deleteTrabajo(item.id));
      this.items.update((list) => list.filter((i) => i.id !== item.id));
      this.confirmDeleteTarget.set(null);
      this.ws.showToast('Trabajo eliminado');
    } catch {
      this.ws.showToast('No se pudo eliminar el trabajo');
    } finally {
      this.deleting.set(false);
    }
  }

  deleteDialogMessage(target: TrabajoAdmin): string {
    return `Se quitará "${target.titulo}" de la galería pública. Las fotos originales de la orden no se borrarán.`;
  }

  async copyPublicLink(item: TrabajoAdmin): Promise<void> {
    const link = `${window.location.origin}/trabajos?trabajo=${item.id}`;
    try {
      await navigator.clipboard.writeText(link);
      this.ws.showToast('Link público copiado');
    } catch {
      this.ws.showToast('No se pudo copiar el link');
    }
  }

  fotosCount(item: TrabajoAdmin): number {
    return Array.isArray(item.fotos) ? item.fotos.length : 0;
  }

  coverUrl(item: TrabajoAdmin): string {
    const fotos = Array.isArray(item.fotos) ? item.fotos : [];
    const cover = fotos.find((f) => f.esPortada) ?? fotos[0];
    return cover ? cloudinaryThumbUrl(cover.url, 560, 420) : '';
  }

  categoriaLabel(categoria: CategoriaTrabajo): string {
    return categoriaTrabajoLabel(categoria);
  }
}
