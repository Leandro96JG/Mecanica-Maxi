import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  inject,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { OrdersService } from '../../core/services/orders.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { CatalogoServicioItem, OrderCard } from '../../core/models/workshop.models';
import {
  BudgetMotivoForm,
  JOB_PRESETS,
  calculateBudgetTotal,
  calculateItemNet,
  sanitizeBudgetMotivos,
} from './budget-form.helpers';

@Component({
  selector: 'app-order-budget-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div class="relative w-full max-w-2xl bg-surface rounded-t-3xl sm:rounded-3xl shadow-2xl border border-border-subtle overflow-hidden flex flex-col max-h-[94dvh]">

        <!-- Header -->
        <header class="px-4 sm:px-6 py-4 bg-carbon text-white flex items-center justify-between gap-2 border-b border-border-dark shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="h-10 w-10 shrink-0 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow">
              <i class="bx bx-receipt"></i>
            </div>
            <div class="min-w-0">
              <h2 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white truncate">
                Presupuesto · {{ order().vehiculo?.patente || 'SIN PATENTE' }}
              </h2>
              <p class="text-xs text-zinc-300 truncate">
                {{ order().vehiculo?.marca }} {{ order().vehiculo?.modelo }} · {{ order().cliente?.nombre }}
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar"
            class="h-10 w-10 shrink-0 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <!-- Cuerpo -->
        <div class="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 text-primary">
          <p class="text-xs text-muted">
            Cargá o editá los trabajos y precios. El cliente verá los cambios al instante en su link.
          </p>

          <!-- Atajos rápidos -->
          <div class="flex flex-wrap gap-1.5">
            @for (preset of jobPresets; track preset) {
              <button
                type="button"
                (click)="addMotivo(preset)"
                class="h-9 px-3 rounded-full bg-card hover:bg-volt hover:text-white border border-border-subtle text-xs font-semibold text-secondary transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <i class="bx bx-plus text-sm"></i>
                <span>{{ preset }}</span>
              </button>
            }
          </div>

          <!-- Catálogo guardado (Fase 5) -->
          @if (catalogoItems().length > 0) {
            <div class="rounded-2xl bg-card border border-border-subtle p-3 space-y-2">
              <span class="block text-[11px] font-tech font-bold uppercase tracking-wider text-muted">
                Insertar rápido desde Catálogo
              </span>
              <div class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                @for (cat of catalogoItems(); track cat.id) {
                  <button
                    type="button"
                    (click)="insertFromCatalogo(cat)"
                    class="px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-volt/15 border border-border-subtle hover:border-volt/40 text-xs text-primary flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span class="font-semibold">{{ cat.descripcion }}</span>
                    <span class="font-mono text-[11px] text-volt">$ {{ Number(cat.precioBase) | number:'1.0-0' }}</span>
                  </button>
                }
              </div>
            </div>
          }

          @for (motivo of motivos(); track $index; let mIdx = $index) {
            <div class="p-3.5 sm:p-4 rounded-2xl bg-card border border-border-subtle space-y-3">
              <div class="flex items-center gap-2">
                <input
                  type="text"
                  [(ngModel)]="motivo.titulo"
                  (ngModelChange)="onBudgetChange()"
                  placeholder="Trabajo a realizar (ej: Frenos delanteros)"
                  class="flex-1 min-w-0 h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-bold text-primary focus:outline-none focus:border-volt"
                />
                <button
                  type="button"
                  (click)="removeMotivo(mIdx)"
                  aria-label="Quitar trabajo"
                  class="h-10 w-10 shrink-0 rounded-xl bg-elevated text-rose-500 hover:bg-rose-500/15 flex items-center justify-center cursor-pointer"
                >
                  <i class="bx bx-trash text-lg"></i>
                </button>
              </div>

              <div class="space-y-2.5">
                @for (item of motivo.items; track $index; let iIdx = $index) {
                  <div class="p-3 rounded-xl bg-elevated border border-border-subtle space-y-2">
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div class="sm:col-span-4">
                        <label class="block text-[11px] font-semibold text-muted mb-1">Tipo</label>
                        <select
                          [(ngModel)]="item.tipo"
                          (ngModelChange)="onBudgetChange()"
                          class="w-full h-10 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-semibold text-primary focus:outline-none focus:border-volt"
                        >
                          <option value="REPUESTO">Repuesto</option>
                          <option value="MANO_DE_OBRA">Mano de obra</option>
                        </select>
                      </div>
                      <div class="sm:col-span-8">
                        <label class="block text-[11px] font-semibold text-muted mb-1">Descripción</label>
                        <input
                          type="text"
                          [(ngModel)]="item.descripcion"
                          (ngModelChange)="onBudgetChange()"
                          placeholder="Ej: Pastillas delanteras / Colocación"
                          class="w-full h-10 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                        />
                      </div>
                    </div>

                    <div class="grid grid-cols-12 gap-2 items-end">
                      <div class="col-span-4">
                        <label class="block text-[11px] font-semibold text-muted mb-1">Precio $</label>
                        <input
                          type="number"
                          inputmode="decimal"
                          [(ngModel)]="item.precioUnitario"
                          (ngModelChange)="onBudgetChange()"
                          placeholder="0"
                          class="w-full h-10 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-primary focus:outline-none focus:border-volt"
                        />
                      </div>
                      <div class="col-span-2">
                        <label class="block text-[11px] font-semibold text-muted mb-1">Cant.</label>
                        <input
                          type="number"
                          inputmode="numeric"
                          [(ngModel)]="item.cantidad"
                          (ngModelChange)="onBudgetChange()"
                          min="1"
                          class="w-full h-10 px-1.5 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-center text-primary focus:outline-none focus:border-volt"
                        />
                      </div>
                      <div class="col-span-2">
                        <label class="block text-[11px] font-semibold text-muted mb-1">Desc%</label>
                        <input
                          type="number"
                          inputmode="numeric"
                          [(ngModel)]="item.descuentoPorcentaje"
                          (ngModelChange)="onBudgetChange()"
                          min="0"
                          max="100"
                          placeholder="0"
                          class="w-full h-10 px-1.5 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-center text-primary focus:outline-none focus:border-volt"
                        />
                      </div>
                      <div class="col-span-3 text-right pb-2 font-mono text-xs font-bold text-primary truncate">
                        $ {{ itemNet(item) | number:'1.0-0' }}
                      </div>
                      <div class="col-span-1 flex justify-end">
                        <button
                          type="button"
                          (click)="removeItem(mIdx, iIdx)"
                          aria-label="Quitar ítem"
                          class="h-10 w-8 rounded-lg bg-canvas text-muted hover:text-rose-500 flex items-center justify-center cursor-pointer"
                        >
                          <i class="bx bx-x text-lg"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                }

                <button
                  type="button"
                  (click)="addItem(mIdx)"
                  class="h-9 px-3 rounded-lg text-xs font-bold text-volt hover:bg-volt/10 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <i class="bx bx-plus text-base"></i>
                  <span>Agregar repuesto o mano de obra</span>
                </button>
              </div>
            </div>
          } @empty {
            <div class="rounded-2xl bg-card border border-dashed border-border-subtle p-6 text-center space-y-3">
              <p class="text-sm text-secondary">Este auto todavía no tiene trabajos cargados.</p>
              <button
                type="button"
                (click)="addMotivo('')"
                class="h-11 px-5 rounded-xl bg-elevated hover:bg-volt hover:text-white border border-border-subtle text-sm font-bold text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <i class="bx bx-plus text-lg"></i>
                <span>Cargar un trabajo y precio</span>
              </button>
            </div>
          }

          @if (motivos().length > 0) {
            <button
              type="button"
              (click)="addMotivo('')"
              class="w-full h-11 rounded-xl border border-dashed border-volt/50 text-xs font-bold text-volt hover:bg-volt/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <i class="bx bx-plus-circle text-base"></i>
              <span>Agregar otro trabajo</span>
            </button>
          }

          <!-- Resumen Total -->
          <div class="p-4 rounded-2xl bg-card border border-border-subtle flex items-center justify-between gap-3">
            <div>
              <span class="text-xs font-semibold text-secondary block">Total presupuesto</span>
              <span class="text-[11px] text-muted">Impuesto 0% incluido</span>
            </div>
            <div class="font-mono text-xl font-bold text-volt whitespace-nowrap">
              $ {{ totalCotizado() | number:'1.0-0' }}
            </div>
          </div>

          @if (errorMsg()) {
            <p class="text-xs text-rose-500 font-semibold flex items-center gap-1.5">
              <i class="bx bx-error-circle text-base"></i>{{ errorMsg() }}
            </p>
          }
        </div>

        <!-- Footer -->
        <footer class="px-4 sm:px-6 py-3.5 bg-surface border-t border-border-subtle flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            (click)="close.emit()"
            [disabled]="isSaving()"
            class="h-12 px-5 rounded-xl bg-canvas hover:bg-elevated border border-border-subtle text-sm font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            (click)="saveBudget()"
            [disabled]="isSaving()"
            class="h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold inline-flex items-center gap-2 shadow-volt-glow active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
          >
            @if (isSaving()) {
              <i class="bx bx-loader-alt bx-spin text-xl"></i>
              <span>Guardando...</span>
            } @else {
              <i class="bx bx-check text-xl"></i>
              <span>Guardar presupuesto</span>
            }
          </button>
        </footer>
      </div>
    </div>
  `,
})
export class OrderBudgetModalComponent implements OnInit {
  private readonly ordersService = inject(OrdersService);
  private readonly workshopService = inject(WorkshopService);
  protected readonly Number = Number;

  order = input.required<OrderCard>();
  close = output<void>();
  budgetUpdated = output<OrderCard>();

  readonly jobPresets = JOB_PRESETS;
  readonly motivos = signal<BudgetMotivoForm[]>([]);
  readonly catalogoItems = signal<CatalogoServicioItem[]>([]);
  readonly isSaving = signal(false);
  readonly errorMsg = signal('');

  readonly totalCotizado = computed(() => calculateBudgetTotal(this.motivos()));

  ngOnInit(): void {
    const existing = this.order().motivos;
    if (Array.isArray(existing) && existing.length > 0) {
      this.motivos.set(
        existing.map((m) => ({
          titulo: m.titulo || '',
          diagnostico: m.diagnostico || '',
          items:
            Array.isArray(m.items) && m.items.length > 0
              ? m.items.map((it) => ({
                  tipo: it.tipo === 'MANO_DE_OBRA' ? 'MANO_DE_OBRA' : 'REPUESTO',
                  descripcion: it.descripcion || '',
                  precioUnitario: Number(it.precioUnitario) || 0,
                  cantidad: Number(it.cantidad) || 1,
                  descuentoPorcentaje: Number(it.descuentoPorcentaje) || 0,
                }))
              : [
                  {
                    tipo: 'MANO_DE_OBRA',
                    descripcion: '',
                    precioUnitario: null,
                    cantidad: 1,
                    descuentoPorcentaje: 0,
                  },
                ],
        }))
      );
    }

    this.workshopService.listCatalogo('', true).subscribe({
      next: (list) => this.catalogoItems.set(list || []),
      error: () => {},
    });
  }

  itemNet = calculateItemNet;

  onBudgetChange(): void {
    this.motivos.update((list) =>
      list.map((m) => ({ ...m, items: m.items.map((it) => ({ ...it })) }))
    );
  }

  insertFromCatalogo(cat: CatalogoServicioItem): void {
    this.motivos.update((list) => {
      const idx = list.findIndex(
        (m) => m.titulo.trim().toLowerCase() === cat.titulo.trim().toLowerCase()
      );
      const newItem = {
        tipo: cat.tipo,
        descripcion: cat.descripcion,
        precioUnitario: Number(cat.precioBase) || 0,
        cantidad: 1,
        descuentoPorcentaje: 0,
      };
      if (idx >= 0) {
        return list.map((m, i) => (i === idx ? { ...m, items: [...m.items, newItem] } : m));
      }
      return [...list, { titulo: cat.titulo, diagnostico: '', items: [newItem] }];
    });
  }

  addMotivo(presetTitulo: string): void {
    this.motivos.update((list) => [
      ...list,
      {
        titulo: presetTitulo || '',
        diagnostico: '',
        items: [
          {
            tipo: 'MANO_DE_OBRA',
            descripcion: presetTitulo ? `Trabajo de ${presetTitulo.toLowerCase()}` : '',
            precioUnitario: null,
            cantidad: 1,
            descuentoPorcentaje: 0,
          },
        ],
      },
    ]);
  }

  removeMotivo(index: number): void {
    this.motivos.update((list) => list.filter((_, i) => i !== index));
  }

  addItem(motivoIndex: number): void {
    this.motivos.update((list) =>
      list.map((m, i) =>
        i === motivoIndex
          ? {
              ...m,
              items: [
                ...m.items,
                {
                  tipo: 'REPUESTO',
                  descripcion: '',
                  precioUnitario: null,
                  cantidad: 1,
                  descuentoPorcentaje: 0,
                },
              ],
            }
          : m
      )
    );
  }

  removeItem(motivoIndex: number, itemIndex: number): void {
    this.motivos.update((list) =>
      list.map((m, i) =>
        i === motivoIndex ? { ...m, items: m.items.filter((_, j) => j !== itemIndex) } : m
      )
    );
  }

  async saveBudget(): Promise<void> {
    const ordenId = this.order().id;
    if (!ordenId) return;

    this.isSaving.set(true);
    this.errorMsg.set('');

    try {
      const cleanMotivos = sanitizeBudgetMotivos(this.motivos());
      const updated = await firstValueFrom(
        this.ordersService.updateOrderBudget(ordenId, cleanMotivos)
      );
      this.budgetUpdated.emit(updated);
      this.close.emit();
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.errorMsg.set(msg || 'No se pudo guardar el presupuesto. Probá de nuevo.');
    } finally {
      this.isSaving.set(false);
    }
  }
}
