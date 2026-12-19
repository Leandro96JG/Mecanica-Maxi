import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  inject,
  signal,
  computed,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ThemeService } from '../../core/services/theme.service';
import { TrabajosService } from '../../core/services/trabajos.service';
import {
  CATEGORIA_TRABAJO_OPTIONS,
  CategoriaTrabajo,
  TrabajoPublico,
  categoriaTrabajoLabel,
  cloudinaryThumbUrl,
  etapaFotoBadgeClass,
  etapaFotoLabel,
} from '../../core/models/trabajo.models';
import { whatsappLink } from '../../core/config/taller.config';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { TrabajoLightboxModalComponent } from '../common/trabajo-lightbox-modal.component';

@Component({
  selector: 'app-public-trabajos',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    BrandLogoComponent,
    TrabajoLightboxModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas text-primary font-sans overflow-x-hidden selection:bg-volt selection:text-white">
      <!-- Header -->
      <header class="sticky top-0 z-50 border-b border-border-subtle bg-surface/90 backdrop-blur-xl">
        <div class="mx-auto flex h-16 sm:h-20 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <div class="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
            <a
              routerLink="/"
              class="h-9 w-9 shrink-0 rounded-full bg-elevated hover:bg-border-subtle text-primary flex items-center justify-center transition-colors"
              aria-label="Volver al inicio"
            >
              <i class="bx bx-arrow-back text-lg"></i>
            </a>
            <a routerLink="/" class="min-w-0 shrink overflow-hidden block">
              <app-brand-logo [compact]="true" [showSubtitle]="false" />
            </a>
          </div>

          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              class="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-elevated text-primary hover:bg-border-subtle flex items-center justify-center transition-colors cursor-pointer"
            >
              <i class="bx text-base sm:text-lg" [class.bx-sun]="themeService.isDark()" [class.bx-moon]="!themeService.isDark()"></i>
            </button>

            <a
              [href]="waConsulta"
              target="_blank"
              rel="noopener"
              aria-label="Consultar por WhatsApp"
              class="btn-red h-9 w-9 sm:h-10 sm:w-auto sm:px-5 rounded-full inline-flex items-center justify-center gap-2 font-tech text-xs sm:text-sm font-bold uppercase tracking-wider"
            >
              <i class="bx bxl-whatsapp text-lg"></i>
              <span class="hidden sm:inline">Consultar</span>
            </a>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
        <!-- Encabezado -->
        <div class="mb-8 sm:mb-10">
          <span class="font-tech text-xs font-bold uppercase tracking-[0.3em] text-volt">
            Biblioteca del taller
          </span>
          <h1 class="mt-2 font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight text-primary">
            Trabajos realizados
          </h1>
          <p class="mt-3 text-sm sm:text-base text-secondary max-w-2xl">
            Explorá reparaciones, services y diagnósticos reales hechos en nuestro taller. Tocá cualquier trabajo para ver todas las fotos y consultarnos por un arreglo similar.
          </p>
        </div>

        <!-- Búsqueda y Filtros -->
        <div class="rounded-3xl bg-card border border-border-subtle p-4 sm:p-5 shadow-sm mb-8 space-y-4">
          <form (ngSubmit)="applySearch()" class="flex flex-col sm:flex-row gap-2.5">
            <div class="relative flex-1">
              <i class="bx bx-search absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-lg"></i>
              <input
                type="search"
                [ngModel]="searchInput()"
                (ngModelChange)="searchInput.set($event)"
                name="q"
                placeholder="Buscar por trabajo o vehículo (ej: frenos, Gol, Hilux)..."
                class="w-full h-11 pl-10 pr-4 rounded-2xl bg-elevated border border-border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt"
              />
            </div>
            <div class="flex gap-2">
              <button
                type="submit"
                class="btn-red h-11 px-5 rounded-2xl font-tech text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Buscar
              </button>
              @if (activeQuery() || selectedCategoria()) {
                <button
                  type="button"
                  (click)="clearFilters()"
                  class="h-11 px-4 rounded-2xl bg-elevated hover:bg-border-subtle text-primary font-tech text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Limpiar
                </button>
              }
            </div>
          </form>

          <!-- Pills de categoría -->
          <div class="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              (click)="selectCategoria('')"
              class="shrink-0 h-9 px-3.5 rounded-full text-xs font-tech font-bold uppercase tracking-wider transition-colors cursor-pointer"
              [class]="!selectedCategoria() ? 'bg-volt text-white shadow-sm' : 'bg-elevated text-secondary hover:bg-border-subtle'"
            >
              Todas
            </button>
            @for (cat of categorias; track cat.value) {
              <button
                type="button"
                (click)="selectCategoria(cat.value)"
                class="shrink-0 h-9 px-3.5 rounded-full text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                [class]="selectedCategoria() === cat.value ? 'bg-volt text-white shadow-sm' : 'bg-elevated text-secondary hover:bg-border-subtle'"
              >
                <i class="bx {{ cat.icon }} text-sm"></i>
                <span>{{ cat.label }}</span>
              </button>
            }
          </div>
        </div>

        <!-- Estado de carga -->
        @if (loading()) {
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            @for (s of [1, 2, 3, 4, 5, 6]; track s) {
              <div class="rounded-3xl bg-card border border-border-subtle overflow-hidden animate-pulse">
                <div class="aspect-[4/3] bg-elevated"></div>
                <div class="p-5 space-y-3">
                  <div class="h-3 w-24 bg-elevated rounded-full"></div>
                  <div class="h-5 w-3/4 bg-elevated rounded-full"></div>
                  <div class="h-3 w-1/2 bg-elevated rounded-full"></div>
                </div>
              </div>
            }
          </div>
        } @else if (errorMessage()) {
          <div class="rounded-3xl bg-card border border-border-subtle p-10 text-center space-y-3">
            <i class="bx bx-error-circle text-4xl text-volt"></i>
            <p class="text-sm text-secondary">{{ errorMessage() }}</p>
            <button
              type="button"
              (click)="loadTrabajos()"
              class="btn-red h-10 px-5 rounded-full font-tech text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        } @else if (trabajos().length === 0) {
          <div class="rounded-3xl bg-card border border-border-subtle p-10 sm:p-14 text-center space-y-4">
            <div class="h-16 w-16 mx-auto rounded-2xl bg-volt/10 text-volt flex items-center justify-center">
              <i class="bx bx-images text-3xl"></i>
            </div>
            <h2 class="font-tech text-xl font-bold uppercase text-primary">
              No encontramos trabajos
            </h2>
            <p class="text-sm text-muted max-w-md mx-auto">
              @if (activeQuery() || selectedCategoria()) {
                Probá con otra categoría o limpiá los filtros para ver todos los arreglos publicados.
              } @else {
                Muy pronto vas a poder ver acá fotos de los trabajos realizados en el taller.
              }
            </p>
            @if (activeQuery() || selectedCategoria()) {
              <button
                type="button"
                (click)="clearFilters()"
                class="btn-red h-10 px-5 rounded-full font-tech text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Ver todos
              </button>
            }
          </div>
        } @else {
          <div class="flex items-center justify-between mb-4 text-xs font-mono text-muted">
            <span>{{ total() }} {{ total() === 1 ? 'trabajo publicado' : 'trabajos publicados' }}</span>
            <span>Página {{ page() }} de {{ totalPages() }}</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            @for (item of trabajos(); track item.id) {
              <article
                class="group rounded-3xl bg-card border border-border-subtle overflow-hidden hover:border-volt/50 transition-all duration-300 shadow-sm hover:shadow-lg flex flex-col cursor-pointer"
                (click)="openTrabajo(item)"
              >
                <div class="relative aspect-[4/3] bg-elevated overflow-hidden">
                  @if (coverUrl(item); as img) {
                    <img
                      [src]="img"
                      [alt]="item.titulo"
                      class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  }
                  <div class="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span class="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur text-white text-[10px] font-tech font-bold uppercase tracking-wider">
                      {{ categoriaLabel(item.categoria) }}
                    </span>
                    <span class="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur text-white text-[11px] font-mono inline-flex items-center gap-1">
                      <i class="bx bx-images text-sm"></i>
                      {{ item.fotos.length }}
                    </span>
                  </div>

                  @if (item.fotos[0]?.etiqueta; as etapa) {
                    <span
                      class="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-tech font-bold uppercase tracking-wider shadow"
                      [class]="etapaBadgeClass(etapa)"
                    >
                      {{ etapaLabel(etapa) }}
                    </span>
                  }
                </div>

                <div class="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    @if (item.vehiculo) {
                      <p class="text-[11px] font-tech font-bold uppercase tracking-wider text-volt mb-1">
                        {{ item.vehiculo }}
                      </p>
                    }
                    <h2 class="font-tech text-base sm:text-lg font-bold text-primary leading-snug line-clamp-2">
                      {{ item.titulo }}
                    </h2>
                    @if (item.descripcion) {
                      <p class="mt-1.5 text-xs sm:text-sm text-muted line-clamp-2">
                        {{ item.descripcion }}
                      </p>
                    }
                  </div>

                  <div class="flex items-center justify-between pt-2 border-t border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-secondary group-hover:text-volt transition-colors">
                    <span>Ver fotos</span>
                    <i class="bx bx-right-arrow-alt text-lg"></i>
                  </div>
                </div>
              </article>
            }
          </div>

          <!-- Paginación -->
          @if (totalPages() > 1) {
            <div class="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                [disabled]="page() <= 1"
                (click)="goToPage(page() - 1)"
                class="h-10 px-4 rounded-full bg-card border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary hover:border-volt disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Anterior
              </button>
              <span class="text-xs font-mono text-secondary px-2">
                {{ page() }} / {{ totalPages() }}
              </span>
              <button
                type="button"
                [disabled]="page() >= totalPages()"
                (click)="goToPage(page() + 1)"
                class="h-10 px-4 rounded-full bg-card border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary hover:border-volt disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          }
        }
      </main>

      @if (selectedTrabajo(); as current) {
        <app-trabajo-lightbox-modal
          [trabajo]="current"
          (closed)="closeLightbox()"
        />
      }
    </div>
  `,
})
export class PublicTrabajosComponent implements OnInit {
  readonly themeService = inject(ThemeService);
  private readonly trabajosService = inject(TrabajosService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly categorias = CATEGORIA_TRABAJO_OPTIONS;
  readonly waConsulta = whatsappLink('Hola Maxi! Estuve viendo la galería de trabajos y quiero hacer una consulta.');

  readonly trabajos = signal<TrabajoPublico[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly searchInput = signal('');
  readonly activeQuery = signal('');
  readonly selectedCategoria = signal<CategoriaTrabajo | ''>('');
  readonly selectedTrabajo = signal<TrabajoPublico | null>(null);

  readonly hasFilters = computed(
    () => Boolean(this.activeQuery() || this.selectedCategoria())
  );

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const trabajoId = params.get('trabajo');
        if (trabajoId) {
          void this.openTrabajoById(trabajoId);
        } else if (this.selectedTrabajo()) {
          this.selectedTrabajo.set(null);
        }
      });

    void this.loadTrabajos();
  }

  async loadTrabajos(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      const res = await firstValueFrom(
        this.trabajosService.getPublicTrabajos({
          page: this.page(),
          limit: 12,
          categoria: this.selectedCategoria(),
          q: this.activeQuery(),
        })
      );
      this.trabajos.set(res.items);
      this.total.set(res.total);
      this.page.set(res.page);
      this.totalPages.set(res.totalPages);
    } catch {
      this.errorMessage.set('No se pudieron cargar los trabajos publicados.');
    } finally {
      this.loading.set(false);
    }
  }

  applySearch(): void {
    this.activeQuery.set(this.searchInput().trim());
    this.page.set(1);
    void this.loadTrabajos();
  }

  selectCategoria(categoria: CategoriaTrabajo | ''): void {
    this.selectedCategoria.set(categoria);
    this.page.set(1);
    void this.loadTrabajos();
  }

  clearFilters(): void {
    this.searchInput.set('');
    this.activeQuery.set('');
    this.selectedCategoria.set('');
    this.page.set(1);
    void this.loadTrabajos();
  }

  goToPage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    void this.loadTrabajos();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openTrabajo(item: TrabajoPublico): void {
    this.selectedTrabajo.set(item);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { trabajo: item.id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  closeLightbox(): void {
    this.selectedTrabajo.set(null);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { trabajo: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private async openTrabajoById(id: string): Promise<void> {
    if (this.selectedTrabajo()?.id === id) return;
    const localMatch = this.trabajos().find((item) => item.id === id);
    if (localMatch) {
      this.selectedTrabajo.set(localMatch);
      return;
    }
    try {
      const fetched = await firstValueFrom(
        this.trabajosService.getPublicTrabajoById(id)
      );
      this.selectedTrabajo.set(fetched);
    } catch {
      this.closeLightbox();
    }
  }

  coverUrl(item: TrabajoPublico): string {
    const cover = item.fotos.find((f) => f.esPortada) ?? item.fotos[0];
    return cover ? cloudinaryThumbUrl(cover.url, 640, 480) : '';
  }

  categoriaLabel(categoria: CategoriaTrabajo): string {
    return categoriaTrabajoLabel(categoria);
  }

  etapaLabel(etiqueta?: 'ANTES' | 'PROCESO' | 'DESPUES' | null): string {
    return etapaFotoLabel(etiqueta);
  }

  etapaBadgeClass(etiqueta?: 'ANTES' | 'PROCESO' | 'DESPUES' | null): string {
    return etapaFotoBadgeClass(etiqueta);
  }
}
