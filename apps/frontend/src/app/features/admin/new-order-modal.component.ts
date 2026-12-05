import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
  output,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { FicheroService } from '../../core/services/fichero.service';
import { OrdersService } from '../../core/services/orders.service';
import { MediaService } from '../../core/services/media.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { ImageCompressorService } from '../../core/services/image-compressor.service';
import { MechanicOption, OrderCard } from '../../core/models/workshop.models';
import { NewOrderPrefill } from './admin-workspace.service';
import { formatStandardPlate, normalizePlateSearch } from '../../core/utils/plate-formatter';
import {
  BudgetMotivoForm,
  JOB_PRESETS,
  calculateBudgetTotal,
  sanitizeBudgetMotivos,
} from './budget-form.helpers';

interface PhotoEntry {
  id: string;
  blob: Blob;
  previewUrl: string;
  sizeKb: number;
  descripcion: string;
}

@Component({
  selector: 'app-new-order-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div class="relative w-full max-w-2xl bg-surface rounded-t-3xl sm:rounded-3xl shadow-2xl border border-border-subtle overflow-hidden flex flex-col max-h-[94dvh]">

        <!-- Cabecera -->
        <header class="px-4 sm:px-6 py-4 bg-carbon text-white flex items-center justify-between gap-2 border-b border-border-dark shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="h-10 w-10 shrink-0 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow">
              <i class="bx bx-car"></i>
            </div>
            <div class="min-w-0">
              <h2 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white truncate">
                Nuevo ingreso
              </h2>
              @if (!createdOrder()) {
                <span class="text-xs text-zinc-400">Paso {{ currentStep() }} de 3</span>
              }
            </div>
          </div>
          <button
            type="button"
            (click)="onClose()"
            aria-label="Cerrar"
            class="h-10 w-10 shrink-0 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <!-- Barra de pasos -->
        @if (!createdOrder()) {
          <div class="px-4 sm:px-6 py-2.5 bg-card border-b border-border-subtle grid grid-cols-3 gap-2 shrink-0">
            @for (step of steps; track step.num) {
              <button
                type="button"
                (click)="goToStep(step.num)"
                [disabled]="step.num > 1 && !isStep1Valid()"
                class="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                [class.bg-volt]="currentStep() === step.num"
                [class.text-white]="currentStep() === step.num"
                [class.bg-elevated]="currentStep() !== step.num"
                [class.text-secondary]="currentStep() !== step.num"
              >
                <span class="h-5 w-5 rounded-full text-[11px] font-bold flex items-center justify-center"
                  [class.bg-white]="currentStep() === step.num"
                  [class.text-volt]="currentStep() === step.num"
                  [class.bg-card]="currentStep() !== step.num"
                >
                  {{ step.num }}
                </span>
                <span class="truncate">{{ step.label }}</span>
              </button>
            }
          </div>
        }

        <!-- Cuerpo scrollable -->
        <div class="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 text-primary">

          @if (createdOrder(); as created) {
            <!-- ÉXITO -->
            <div class="py-4 text-center space-y-4">
              <div class="h-16 w-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center text-4xl">
                <i class="bx bx-check-circle"></i>
              </div>
              <div>
                <h3 class="text-xl font-bold text-primary">¡Ingreso registrado!</h3>
                <p class="mt-1 font-mono text-sm font-bold text-volt">{{ formattedOrderCode(created.codigoOrden) }}</p>
              </div>
              <p class="text-sm text-secondary max-w-md mx-auto">
                {{ created.vehiculo?.marca || marca }} {{ created.vehiculo?.modelo || modelo }}
                @if (uploadedPhotoCount() > 0) {
                  · <strong>{{ uploadedPhotoCount() }}</strong> {{ uploadedPhotoCount() === 1 ? 'foto guardada' : 'fotos guardadas' }}
                }
              </p>

              @if (photoWarning()) {
                <p class="text-xs text-amber-500 font-semibold">{{ photoWarning() }}</p>
              }

              <div class="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <a
                  [href]="whatsappLink()"
                  target="_blank"
                  rel="noopener"
                  class="h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <i class="bx bxl-whatsapp text-2xl"></i>
                  <span>{{ hasBudgetItems() ? 'Enviar presupuesto por WhatsApp' : 'Avisar ingreso por WhatsApp' }}</span>
                </a>
                <button
                  type="button"
                  (click)="onCompleteSuccess()"
                  class="h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold shadow-volt-glow transition-all cursor-pointer"
                >
                  Ver en el panel
                </button>
              </div>
            </div>
          } @else if (currentStep() === 1) {
            <!-- PASO 1: AUTO Y CLIENTE -->
            <section class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-base font-bold text-primary">Datos del auto</h3>
                <label class="flex items-center gap-2 text-xs font-semibold text-secondary cursor-pointer select-none">
                  <input
                    type="checkbox"
                    [checked]="sinPatente()"
                    (change)="toggleSinPatente($event)"
                    class="h-4 w-4 rounded border-border-subtle text-volt focus:ring-volt accent-volt"
                  />
                  <span>Sin patente</span>
                </label>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Patente *</label>
                  <input
                    type="text"
                    [disabled]="sinPatente()"
                    [ngModel]="patenteInput()"
                    (ngModelChange)="onPatenteChange($event)"
                    (blur)="onPatenteBlur()"
                    placeholder="Ej: AA 123 BB"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle font-mono text-base font-bold text-primary uppercase focus:outline-none focus:border-volt disabled:opacity-50"
                  />
                  @if (patenteSearching()) {
                    <span class="text-[11px] text-muted mt-1 block">Buscando en fichero...</span>
                  } @else if (existingVehicleId()) {
                    <span class="text-[11px] text-emerald-500 font-semibold mt-1 block">✓ Auto encontrado en fichero</span>
                  }
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-secondary mb-1">Tipo</label>
                  <div class="grid grid-cols-4 gap-2">
                    @for (tipo of tiposVehiculo; track tipo.value) {
                      <button
                        type="button"
                        (click)="selectedTipo.set(tipo.value)"
                        class="h-12 rounded-xl border text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 transition-all cursor-pointer"
                        [class.bg-volt]="selectedTipo() === tipo.value"
                        [class.text-white]="selectedTipo() === tipo.value"
                        [class.border-volt]="selectedTipo() === tipo.value"
                        [class.bg-canvas]="selectedTipo() !== tipo.value"
                        [class.text-primary]="selectedTipo() !== tipo.value"
                        [class.border-border-subtle]="selectedTipo() !== tipo.value"
                      >
                        <i [class]="tipo.icon + ' text-lg'"></i>
                        <span class="text-[11px]">{{ tipo.label }}</span>
                      </button>
                    }
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Marca *</label>
                  <input
                    type="text"
                    [(ngModel)]="marca"
                    (ngModelChange)="step1Error.set('')"
                    placeholder="Ej: Toyota"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Modelo *</label>
                  <input
                    type="text"
                    [(ngModel)]="modelo"
                    (ngModelChange)="step1Error.set('')"
                    placeholder="Ej: Corolla"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Año</label>
                  <input
                    type="number"
                    inputmode="numeric"
                    [(ngModel)]="anio"
                    placeholder="2021"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
              </div>
            </section>

            <section class="space-y-3 pt-2 border-t border-border-subtle">
              <div class="flex items-center justify-between">
                <h3 class="text-base font-bold text-primary">Dueño / Cliente</h3>
                @if (existingClientId()) {
                  <span class="text-xs text-emerald-500 font-semibold">✓ Cliente registrado</span>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Nombre *</label>
                  <input
                    type="text"
                    [(ngModel)]="clienteNombre"
                    (ngModelChange)="onClientEdited()"
                    placeholder="Ej: Roberto Fernández"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">WhatsApp / Teléfono *</label>
                  <input
                    type="tel"
                    inputmode="tel"
                    [(ngModel)]="clienteTelefono"
                    (ngModelChange)="onClientEdited()"
                    placeholder="Ej: 3804556677"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
              </div>

              @if (step1Error()) {
                <p class="text-xs text-rose-500 font-semibold flex items-center gap-1.5">
                  <i class="bx bx-error-circle text-base"></i>{{ step1Error() }}
                </p>
              }
            </section>
          } @else if (currentStep() === 2) {
            <!-- PASO 2: RECEPCIÓN Y FOTOS -->
            <section class="space-y-4">
              <h3 class="text-base font-bold text-primary">Estado al ingresar</h3>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Kilometraje</label>
                  <input
                    type="number"
                    inputmode="numeric"
                    [(ngModel)]="kilometraje"
                    placeholder="Ej: 48500"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-secondary mb-1">Combustible</label>
                  <div class="grid grid-cols-5 gap-1.5">
                    @for (lvl of nivelesCombustible; track lvl) {
                      <button
                        type="button"
                        (click)="selectedNivel.set(lvl)"
                        class="h-12 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer"
                        [class.bg-volt]="selectedNivel() === lvl"
                        [class.text-white]="selectedNivel() === lvl"
                        [class.border-volt]="selectedNivel() === lvl"
                        [class.bg-canvas]="selectedNivel() !== lvl"
                        [class.text-primary]="selectedNivel() !== lvl"
                        [class.border-border-subtle]="selectedNivel() !== lvl"
                      >
                        {{ lvl }}
                      </button>
                    }
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Fecha estimada de entrega (opcional)</label>
                  <input
                    type="date"
                    [(ngModel)]="fechaEstimadaEntrega"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Mecánico asignado</label>
                  <select
                    [(ngModel)]="usuarioId"
                    class="w-full h-12 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  >
                    <option value="">Sin asignar / Automático</option>
                    @for (m of mechanics(); track m.id) {
                      <option [value]="m.id">{{ m.nombre }}</option>
                    }
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Qué contó el cliente / observaciones</label>
                <textarea
                  [(ngModel)]="observaciones"
                  rows="2"
                  placeholder="Ej: Ruido al frenar, luz de check encendida..."
                  class="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                ></textarea>
              </div>
            </section>

            <!-- FOTOS MÚLTIPLES -->
            <section class="space-y-3 pt-3 border-t border-border-subtle">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="text-base font-bold text-primary">Fotos del auto ({{ photos().length }}/6)</h3>
                  <p class="text-xs text-muted">Guardá fotos de cómo entra el auto (se achican solas).</p>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <label
                  class="h-12 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold flex items-center justify-center gap-2 shadow-volt-glow active:scale-[0.98] transition-all cursor-pointer"
                  [class.opacity-50]="photos().length >= 6"
                  [class.pointer-events-none]="photos().length >= 6"
                >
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

                <label
                  class="h-12 rounded-xl bg-card hover:bg-elevated border border-border-subtle text-primary text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
                  [class.opacity-50]="photos().length >= 6"
                  [class.pointer-events-none]="photos().length >= 6"
                >
                  <i class="bx bx-images text-xl text-volt"></i>
                  <span>Subir de galería</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    (change)="onFilesSelected($event)"
                    class="hidden"
                  />
                </label>
              </div>

              @if (photos().length > 0) {
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  @for (p of photos(); track p.id) {
                    <div class="rounded-2xl overflow-hidden bg-card border border-border-subtle flex flex-col">
                      <div class="relative">
                        <img [src]="p.previewUrl" alt="Foto de ingreso" class="w-full h-28 object-cover bg-elevated" />
                        <span class="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px]">
                          {{ p.sizeKb }} KB
                        </span>
                        <button
                          type="button"
                          (click)="removePhoto(p.id)"
                          aria-label="Quitar foto"
                          class="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/75 text-white hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <i class="bx bx-x text-lg"></i>
                        </button>
                      </div>
                      <div class="p-2 space-y-1.5">
                        <input
                          type="text"
                          [(ngModel)]="p.descripcion"
                          placeholder="Detalle (ej: Frente)"
                          class="w-full h-8 px-2 rounded-lg bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
                        />
                        <div class="flex flex-wrap gap-1">
                          @for (tag of photoTags; track tag) {
                            <button
                              type="button"
                              (click)="p.descripcion = tag"
                              class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-elevated hover:bg-volt hover:text-white text-muted transition-colors cursor-pointer"
                            >
                              {{ tag }}
                            </button>
                          }
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </section>
          } @else {
            <!-- PASO 3: PRESUPUESTO -->
            <section class="space-y-4">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="text-base font-bold text-primary">Trabajos y presupuesto</h3>
                  <p class="text-xs text-muted">
                    Si todavía estás revisando el auto, podés guardar el ingreso así y cotizar después.
                  </p>
                </div>
              </div>

              <!-- Atajos rápidos para empezar un trabajo -->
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
                          <div class="col-span-5">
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
                          <div class="col-span-3">
                            <label class="block text-[11px] font-semibold text-muted mb-1">Cant.</label>
                            <input
                              type="number"
                              inputmode="numeric"
                              [(ngModel)]="item.cantidad"
                              (ngModelChange)="onBudgetChange()"
                              min="1"
                              class="w-full h-10 px-2 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-center text-primary focus:outline-none focus:border-volt"
                            />
                          </div>
                          <div class="col-span-3 text-right pb-2 font-mono text-xs font-bold text-primary truncate">
                            $ {{ ((item.precioUnitario || 0) * (item.cantidad || 1)) | number:'1.0-0' }}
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
                  <p class="text-sm text-secondary">Todavía no agregaste trabajos.</p>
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
                  <span class="text-xs font-semibold text-secondary block">
                    {{ hasBudgetItems() ? 'Total presupuesto' : 'Sin presupuesto todavía' }}
                  </span>
                  <span class="text-[11px] text-muted">
                    {{ hasBudgetItems() ? 'Impuesto 0% incluido' : 'Se registra como En Taller' }}
                  </span>
                </div>
                <div class="font-mono text-xl font-bold text-volt whitespace-nowrap">
                  $ {{ totalCotizadoEstimado() | number:'1.0-0' }}
                </div>
              </div>

              @if (submitError()) {
                <p class="text-xs text-rose-500 font-semibold flex items-center gap-1.5">
                  <i class="bx bx-error-circle text-base"></i>{{ submitError() }}
                </p>
              }
            </section>
          }
        </div>

        <!-- Footer con navegación de pasos -->
        @if (!createdOrder()) {
          <footer class="px-4 sm:px-6 py-3.5 bg-surface border-t border-border-subtle flex items-center justify-between gap-3 shrink-0">
            @if (currentStep() === 1) {
              <button
                type="button"
                (click)="onClose()"
                class="h-12 px-5 rounded-xl bg-canvas hover:bg-elevated border border-border-subtle text-sm font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="nextStep()"
                class="h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-volt-glow active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Siguiente</span>
                <i class="bx bx-right-arrow-alt text-xl"></i>
              </button>
            } @else if (currentStep() === 2) {
              <button
                type="button"
                (click)="currentStep.set(1)"
                class="h-12 px-5 rounded-xl bg-canvas hover:bg-elevated border border-border-subtle text-sm font-semibold text-secondary hover:text-primary inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <i class="bx bx-left-arrow-alt text-xl"></i>
                <span>Atrás</span>
              </button>
              <button
                type="button"
                (click)="currentStep.set(3)"
                class="h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-volt-glow active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Siguiente</span>
                <i class="bx bx-right-arrow-alt text-xl"></i>
              </button>
            } @else {
              <button
                type="button"
                (click)="currentStep.set(2)"
                [disabled]="isSubmitting()"
                class="h-12 px-5 rounded-xl bg-canvas hover:bg-elevated border border-border-subtle text-sm font-semibold text-secondary hover:text-primary inline-flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <i class="bx bx-left-arrow-alt text-xl"></i>
                <span>Atrás</span>
              </button>
              <button
                type="button"
                (click)="onSubmitOrder()"
                [disabled]="isSubmitting() || !isStep1Valid()"
                class="h-12 px-5 sm:px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold inline-flex items-center gap-2 shadow-volt-glow transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                @if (isSubmitting()) {
                  <i class="bx bx-loader-alt bx-spin text-xl"></i>
                  <span>{{ submitStatus() || 'Guardando...' }}</span>
                } @else {
                  <i class="bx bx-check text-xl"></i>
                  <span>{{ hasBudgetItems() ? 'Guardar y generar link' : 'Guardar ingreso' }}</span>
                }
              </button>
            }
          </footer>
        }
      </div>
    </div>
  `,
})
export class NewOrderModalComponent implements OnInit {
  private readonly ficheroService = inject(FicheroService);
  private readonly ordersService = inject(OrdersService);
  private readonly mediaService = inject(MediaService);
  private readonly workshopService = inject(WorkshopService);
  private readonly compressor = inject(ImageCompressorService);
  private readonly destroyRef = inject(DestroyRef);

  prefill = input<NewOrderPrefill | null>(null);
  mechanics = input<MechanicOption[]>([]);

  close = output<void>();
  orderCreated = output<OrderCard>();

  readonly steps = [
    { num: 1 as const, label: 'Auto y Cliente' },
    { num: 2 as const, label: 'Ingreso y Fotos' },
    { num: 3 as const, label: 'Presupuesto' },
  ];

  readonly currentStep = signal<1 | 2 | 3>(1);

  // Paso 1
  readonly sinPatente = signal<boolean>(false);
  readonly patenteInput = signal<string>('');
  readonly patenteSearching = signal<boolean>(false);

  readonly tiposVehiculo = [
    { label: 'Auto', value: 'AUTO', icon: 'bx bx-car' },
    { label: 'Moto', value: 'MOTO', icon: 'bx bx-cycling' },
    { label: 'Camioneta', value: 'CAMIONETA', icon: 'bx bxs-truck' },
    { label: 'Utilitario', value: 'UTILITARIO', icon: 'bx bx-wrench' },
  ];
  readonly selectedTipo = signal<string>('AUTO');

  marca = '';
  modelo = '';
  anio: number | null = new Date().getFullYear();
  existingVehicleId = signal<string | null>(null);
  existingClientId = signal<string | null>(null);
  private lastSearchedPlate = '';

  clienteNombre = '';
  clienteTelefono = '';
  readonly step1Error = signal<string>('');

  // Paso 2
  kilometraje: number | null = null;
  readonly nivelesCombustible = ['LLENO', '3/4', '1/2', '1/4', 'RESERVA'];
  readonly selectedNivel = signal<string>('1/2');
  observaciones = '';
  fechaEstimadaEntrega = '';
  usuarioId = '';

  readonly photoTags = ['Frente', 'Atrás', 'Lateral', 'Tablero', 'Detalle'];
  readonly photos = signal<PhotoEntry[]>([]);

  // Paso 3
  readonly jobPresets = JOB_PRESETS;

  readonly motivos = signal<BudgetMotivoForm[]>([]);

  readonly totalCotizadoEstimado = computed(() => calculateBudgetTotal(this.motivos()));

  readonly hasBudgetItems = computed(() =>
    this.motivos().some(
      (m) =>
        m.titulo.trim().length > 0 &&
        m.items.some((it) => it.descripcion.trim().length > 0 && Number(it.precioUnitario) >= 0)
    )
  );

  // Envío
  readonly isSubmitting = signal<boolean>(false);
  readonly submitStatus = signal<string>('');
  readonly submitError = signal<string>('');
  readonly photoWarning = signal<string>('');
  readonly uploadedPhotoCount = signal<number>(0);
  readonly createdOrder = signal<OrderCard | null>(null);

  ngOnInit(): void {
    const pre = this.prefill();
    if (!pre) return;
    if (pre.clienteNombre) this.clienteNombre = pre.clienteNombre;
    if (pre.clienteTelefono) this.clienteTelefono = pre.clienteTelefono;
    if (pre.observaciones) this.observaciones = pre.observaciones;
    if (pre.marcaModelo) {
      const parts = pre.marcaModelo.trim().split(/\s+/);
      this.marca = parts[0] || '';
      this.modelo = parts.slice(1).join(' ');
    }
    if (pre.patente) {
      this.patenteInput.set(pre.patente);
      this.onPatenteBlur();
    }
  }

  readonly whatsappLink = computed(() => {
    const o = this.createdOrder();
    if (!o) return '#';
    const digits = (this.clienteTelefono || '').replace(/\D/g, '').replace(/^0+/, '');
    const cleanTel = digits ? (digits.startsWith('54') ? digits : `549${digits}`) : '';
    const url = `${window.location.origin}/orden/${o.hashToken}`;
    const auto = `${this.marca} ${this.modelo}`.trim();
    const mensaje = this.hasBudgetItems()
      ? `Hola ${this.clienteNombre || ''}! Te mando el presupuesto de tu ${auto} (${this.formattedOrderCode(o.codigoOrden)}). Podés revisarlo y aprobarlo acá: ${url}`
      : `Hola ${this.clienteNombre || ''}! Registramos el ingreso de tu ${auto} en Mecánica Gordillo (${this.formattedOrderCode(o.codigoOrden)}). Podés seguir el estado acá: ${url}`;
    return `https://wa.me/${cleanTel}?text=${encodeURIComponent(mensaje)}`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const p of this.photos()) {
        URL.revokeObjectURL(p.previewUrl);
      }
    });
  }

  formattedOrderCode(code: string | undefined): string {
    const raw = String(code || '').trim();
    if (!raw) return '#-';
    return raw.startsWith('#') ? raw : `#${raw}`;
  }

  toggleSinPatente(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.sinPatente.set(checked);
    this.step1Error.set('');
    if (checked) {
      this.patenteInput.set('');
      this.existingVehicleId.set(null);
      this.lastSearchedPlate = '';
    }
  }

  onPatenteChange(value: string): void {
    this.patenteInput.set(value);
    this.step1Error.set('');
    const normalized = normalizePlateSearch(value);
    if (normalized !== this.lastSearchedPlate) {
      this.existingVehicleId.set(null);
    }
  }

  onClientEdited(): void {
    this.step1Error.set('');
    this.existingClientId.set(null);
  }

  onPatenteBlur(): void {
    if (this.sinPatente() || !this.patenteInput().trim()) return;
    const clean = normalizePlateSearch(this.patenteInput());
    this.patenteInput.set(formatStandardPlate(clean));
    if (clean.length < 5 || clean === this.lastSearchedPlate) return;

    this.lastSearchedPlate = clean;
    this.patenteSearching.set(true);
    this.ficheroService.getVehicleByPlate(clean).subscribe({
      next: (res) => {
        this.patenteSearching.set(false);
        const v = res?.id ? res : null;
        if (v) {
          this.existingVehicleId.set(v.id);
          this.marca = v.marca || this.marca;
          this.modelo = v.modelo || this.modelo;
          this.anio = v.anio || this.anio;
          if (v.tipo) this.selectedTipo.set(v.tipo);
          const titular = v.titularActual || v.titulares?.[0]?.cliente;
          if (titular) {
            this.existingClientId.set(titular.id);
            this.clienteNombre = titular.nombre || this.clienteNombre;
            this.clienteTelefono = titular.telefono || this.clienteTelefono;
          }
        }
      },
      error: () => {
        this.patenteSearching.set(false);
      },
    });
  }

  isStep1Valid(): boolean {
    const hasPlate = this.sinPatente() || this.patenteInput().trim().length >= 3;
    const hasVehicle = this.marca.trim().length > 0 && this.modelo.trim().length > 0;
    const hasClient = this.clienteNombre.trim().length > 0 && this.clienteTelefono.trim().length >= 6;
    return hasPlate && hasVehicle && hasClient;
  }

  goToStep(step: 1 | 2 | 3): void {
    if (step > 1 && !this.isStep1Valid()) {
      this.step1Error.set('Completá patente, marca, modelo, nombre y WhatsApp para continuar.');
      return;
    }
    this.currentStep.set(step);
  }

  nextStep(): void {
    if (!this.isStep1Valid()) {
      this.step1Error.set('Completá patente (o marcá "Sin patente"), marca, modelo, nombre y WhatsApp.');
      return;
    }
    this.step1Error.set('');
    this.currentStep.set(2);
  }

  async onFilesSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files || []);
    inputEl.value = '';
    if (files.length === 0) return;

    const remaining = Math.max(0, 6 - this.photos().length);
    for (const file of files.slice(0, remaining)) {
      let blob: Blob = file;
      try {
        const compressed = await this.compressor.compressImage(file);
        blob = compressed.blob;
      } catch {
        blob = file;
      }

      const entry: PhotoEntry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        blob,
        previewUrl: URL.createObjectURL(blob),
        sizeKb: Math.max(1, Math.round(blob.size / 1024)),
        descripcion: 'Ingreso al taller',
      };
      this.photos.update((list) => [...list, entry]);
    }
  }

  removePhoto(id: string): void {
    const target = this.photos().find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    this.photos.update((list) => list.filter((p) => p.id !== id));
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
                { tipo: 'REPUESTO', descripcion: '', precioUnitario: null, cantidad: 1 },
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

  onBudgetChange(): void {
    this.motivos.update((list) => list.map((m) => ({ ...m, items: m.items.map((it) => ({ ...it })) })));
  }

  async onSubmitOrder(): Promise<void> {
    if (!this.isStep1Valid()) return;
    this.isSubmitting.set(true);
    this.submitError.set('');
    this.photoWarning.set('');

    try {
      this.submitStatus.set('Registrando cliente y auto...');
      // 1. Resolver cliente primero para poder vincularlo al crear el vehículo
      let clienteId = this.existingClientId();
      const createdNewClient = !clienteId;
      if (!clienteId) {
        const cRes = await firstValueFrom(
          this.ficheroService.createClient({
            nombre: this.clienteNombre.trim(),
            telefono: this.clienteTelefono.trim(),
          })
        );
        clienteId = cRes.id;
      }

      // 2. Resolver vehículo con los nombres exactos de CreateVehicleDto (`tipo`, `anio` entero, `clienteId`)
      let vehiculoId = this.existingVehicleId();
      if (!vehiculoId) {
        const anioInt = Math.min(2050, Math.max(1950, Math.trunc(Number(this.anio) || new Date().getFullYear())));
        const kmInt = Math.max(0, Math.trunc(Number(this.kilometraje) || 0));
        const vRes = await firstValueFrom(
          this.ficheroService.createVehicle({
            patente: this.sinPatente() ? undefined : normalizePlateSearch(this.patenteInput()),
            sinPatenteEnTramite: this.sinPatente(),
            tipo: this.selectedTipo(),
            marca: this.marca.trim(),
            modelo: this.modelo.trim(),
            anio: anioInt,
            kilometrajeActual: kmInt,
            clienteId: clienteId || undefined,
          })
        );
        vehiculoId = vRes.id;
      } else if (clienteId && createdNewClient) {
        try {
          await firstValueFrom(
            this.ficheroService.assignTitular({
              vehiculoId,
              clienteId,
            })
          );
        } catch {
          // No bloquea la orden si ya existía el vínculo
        }
      }

      this.submitStatus.set('Guardando orden...');
      const motivosValidos = sanitizeBudgetMotivos(this.motivos());

      const orderRes = await firstValueFrom(
        this.ordersService.createOrder({
          vehiculoId,
          clienteId,
          kilometrajeIngreso: Number(this.kilometraje) || 0,
          nivelCombustible: this.selectedNivel(),
          observacionesRecepcion: this.observaciones.trim() || undefined,
          fechaEstimadaEntrega: this.fechaEstimadaEntrega
            ? new Date(`${this.fechaEstimadaEntrega}T18:00:00`).toISOString()
            : undefined,
          usuarioId: this.usuarioId || undefined,
          motivos: motivosValidos,
        })
      );

      const turnoId = this.prefill()?.turnoId;
      if (turnoId) {
        try {
          await firstValueFrom(
            this.workshopService.updateTurno(turnoId, { estado: 'INGRESADO' })
          );
        } catch {
          // No bloquea la orden
        }
      }

      // Subida secuencial de fotos de ingreso
      const photoQueue = this.photos();
      let savedPhotos = 0;
      let failedPhotos = 0;
      for (let i = 0; i < photoQueue.length; i++) {
        this.submitStatus.set(`Subiendo foto ${i + 1} de ${photoQueue.length}...`);
        const entry = photoQueue[i];
        try {
          await firstValueFrom(
            this.mediaService.uploadEvidence(
              orderRes.id,
              entry.blob,
              `ingreso_${i + 1}.webp`,
              'INGRESO',
              entry.descripcion.trim() || 'Foto de ingreso al taller'
            )
          );
          savedPhotos++;
        } catch {
          failedPhotos++;
        }
      }

      this.uploadedPhotoCount.set(savedPhotos);
      if (failedPhotos > 0) {
        this.photoWarning.set(
          `La orden se guardó, pero ${failedPhotos} foto(s) no se pudieron subir. Podés sumarlas desde el panel.`
        );
      }

      this.createdOrder.set(orderRes);
    } catch {
      this.submitError.set('No se pudo guardar el ingreso. Revisá los datos e intentá de nuevo.');
    } finally {
      this.isSubmitting.set(false);
      this.submitStatus.set('');
    }
  }

  onCompleteSuccess(): void {
    const ord = this.createdOrder();
    if (ord) this.orderCreated.emit(ord);
    this.close.emit();
  }

  onClose(): void {
    this.close.emit();
  }
}
