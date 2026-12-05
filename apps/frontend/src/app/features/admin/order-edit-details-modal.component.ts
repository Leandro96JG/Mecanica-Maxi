import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { FicheroService } from '../../core/services/fichero.service';
import { OrdersService } from '../../core/services/orders.service';
import { MechanicOption } from '../../core/models/workshop.models';
import { EditDetailsTarget } from './admin-workspace.service';
import { formatStandardPlate, normalizePlateSearch } from '../../core/utils/plate-formatter';

@Component({
  selector: 'app-order-edit-details-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div class="relative w-full max-w-xl bg-surface rounded-t-3xl sm:rounded-3xl shadow-2xl border border-border-subtle overflow-hidden flex flex-col max-h-[94dvh]">

        <!-- Cabecera -->
        <header class="px-4 sm:px-6 py-4 bg-carbon text-white flex items-center justify-between gap-2 border-b border-border-dark shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="h-10 w-10 shrink-0 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow">
              <i class="bx bx-edit-alt"></i>
            </div>
            <div class="min-w-0">
              <h2 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white truncate">
                Editar datos
              </h2>
              <p class="text-xs text-zinc-300 truncate">
                Corregí WhatsApp, cliente, auto o recepción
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
        <div class="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 text-primary">

          <!-- 1. CLIENTE / WHATSAPP -->
          @if (clienteId) {
            <section class="space-y-3">
              <h3 class="text-sm font-bold text-primary flex items-center gap-2">
                <i class="bx bx-user text-volt text-lg"></i>
                <span>Dueño y WhatsApp</span>
              </h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Nombre *</label>
                  <input
                    type="text"
                    [(ngModel)]="clienteNombre"
                    placeholder="Nombre completo"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">WhatsApp / Teléfono *</label>
                  <input
                    type="tel"
                    inputmode="tel"
                    [(ngModel)]="clienteTelefono"
                    placeholder="Ej: 3804556677"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
              </div>
            </section>
          }

          <!-- 2. VEHÍCULO -->
          @if (vehiculoId) {
            <section class="space-y-3 pt-3 border-t border-border-subtle">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-bold text-primary flex items-center gap-2">
                  <i class="bx bx-car text-volt text-lg"></i>
                  <span>Datos del auto</span>
                </h3>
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

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Patente *</label>
                  <input
                    type="text"
                    [disabled]="sinPatente()"
                    [(ngModel)]="patenteInput"
                    placeholder="Ej: AA 123 BB"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle font-mono text-sm font-bold text-primary uppercase focus:outline-none focus:border-volt disabled:opacity-50"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Tipo</label>
                  <select
                    [(ngModel)]="tipoVehiculo"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  >
                    <option value="AUTO">Auto</option>
                    <option value="MOTO">Moto</option>
                    <option value="CAMIONETA">Camioneta</option>
                    <option value="UTILITARIO">Utilitario</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Marca *</label>
                  <input
                    type="text"
                    [(ngModel)]="marca"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Modelo *</label>
                  <input
                    type="text"
                    [(ngModel)]="modelo"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Año</label>
                  <input
                    type="number"
                    inputmode="numeric"
                    [(ngModel)]="anio"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
              </div>
            </section>
          }

          <!-- 3. RECEPCIÓN (solo si corresponde a una orden) -->
          @if (orderId) {
            <section class="space-y-3 pt-3 border-t border-border-subtle">
              <h3 class="text-sm font-bold text-primary flex items-center gap-2">
                <i class="bx bx-clipboard text-volt text-lg"></i>
                <span>Recepción</span>
              </h3>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Kilometraje</label>
                  <input
                    type="number"
                    inputmode="numeric"
                    [(ngModel)]="kilometraje"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-secondary mb-1">Combustible</label>
                  <div class="grid grid-cols-5 gap-1.5">
                    @for (lvl of nivelesCombustible; track lvl) {
                      <button
                        type="button"
                        (click)="selectedNivel.set(lvl)"
                        class="h-11 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer"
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
                  <label class="block text-xs font-semibold text-secondary mb-1">Fecha estimada de entrega</label>
                  <input
                    type="date"
                    [(ngModel)]="fechaEstimadaEntrega"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-secondary mb-1">Mecánico asignado</label>
                  <select
                    [(ngModel)]="usuarioId"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  >
                    <option value="">Sin asignar</option>
                    @for (m of mechanics(); track m.id) {
                      <option [value]="m.id">{{ m.nombre }}</option>
                    }
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Observaciones</label>
                <textarea
                  [(ngModel)]="observaciones"
                  rows="2"
                  placeholder="Notas de ingreso..."
                  class="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                ></textarea>
              </div>
            </section>
          }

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
            (click)="saveChanges()"
            [disabled]="isSaving()"
            class="h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold inline-flex items-center gap-2 shadow-volt-glow active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
          >
            @if (isSaving()) {
              <i class="bx bx-loader-alt bx-spin text-xl"></i>
              <span>Guardando...</span>
            } @else {
              <i class="bx bx-check text-xl"></i>
              <span>Guardar cambios</span>
            }
          </button>
        </footer>
      </div>
    </div>
  `,
})
export class OrderEditDetailsModalComponent implements OnInit {
  private readonly ficheroService = inject(FicheroService);
  private readonly ordersService = inject(OrdersService);

  target = input.required<EditDetailsTarget>();
  mechanics = input<MechanicOption[]>([]);

  close = output<void>();
  saved = output<void>();

  readonly nivelesCombustible = ['LLENO', '3/4', '1/2', '1/4', 'RESERVA'];

  orderId: string | null = null;
  vehiculoId: string | null = null;
  clienteId: string | null = null;

  clienteNombre = '';
  clienteTelefono = '';

  readonly sinPatente = signal(false);
  patenteInput = '';
  tipoVehiculo = 'AUTO';
  marca = '';
  modelo = '';
  anio: number | null = new Date().getFullYear();

  kilometraje: number | null = 0;
  readonly selectedNivel = signal('1/2');
  observaciones = '';
  fechaEstimadaEntrega = '';
  usuarioId = '';

  readonly isSaving = signal(false);
  readonly errorMsg = signal('');

  ngOnInit(): void {
    const t = this.target();
    this.orderId = t?.orderId || null;

    const c = t?.cliente;
    if (c?.id) {
      this.clienteId = c.id;
      this.clienteNombre = c.nombre || '';
      this.clienteTelefono = c.telefono || '';
    }

    const v = t?.vehiculo;
    if (v?.id) {
      this.vehiculoId = v.id;
      const isSinPatente = Boolean(v.sinPatenteEnTramite) || String(v.patente || '').startsWith('SIN-PAT-');
      this.sinPatente.set(isSinPatente);
      this.patenteInput = isSinPatente ? '' : v.patente || '';
      this.tipoVehiculo = v.tipo || 'AUTO';
      this.marca = v.marca || '';
      this.modelo = v.modelo || '';
      this.anio = v.anio || new Date().getFullYear();
    }

    if (this.orderId) {
      this.kilometraje = t?.kilometrajeIngreso ?? 0;
      this.selectedNivel.set(t?.nivelCombustible || '1/2');
      this.observaciones = t?.observacionesRecepcion || '';
      this.fechaEstimadaEntrega = t?.fechaEstimadaEntrega ? String(t.fechaEstimadaEntrega).slice(0, 10) : '';
      this.usuarioId = t?.usuarioId || '';
    }
  }

  toggleSinPatente(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.sinPatente.set(checked);
    if (checked) this.patenteInput = '';
  }

  async saveChanges(): Promise<void> {
    this.errorMsg.set('');

    if (this.clienteId && (this.clienteNombre.trim().length === 0 || this.clienteTelefono.trim().length < 6)) {
      this.errorMsg.set('Completá el nombre y un WhatsApp válido (mínimo 6 dígitos).');
      return;
    }

    if (this.vehiculoId) {
      if (!this.sinPatente() && this.patenteInput.trim().length < 3) {
        this.errorMsg.set('Ingresá una patente válida o marcá "Sin patente".');
        return;
      }
      if (!this.marca.trim() || !this.modelo.trim()) {
        this.errorMsg.set('Completá marca y modelo del vehículo.');
        return;
      }
    }

    this.isSaving.set(true);
    try {
      if (this.clienteId) {
        await firstValueFrom(
          this.ficheroService.updateClient(this.clienteId, {
            nombre: this.clienteNombre.trim(),
            telefono: this.clienteTelefono.trim(),
          })
        );
      }

      if (this.vehiculoId) {
        const anioInt = Math.min(2050, Math.max(1950, Math.trunc(Number(this.anio) || new Date().getFullYear())));
        await firstValueFrom(
          this.ficheroService.updateVehicle(this.vehiculoId, {
            patente: this.sinPatente() ? undefined : formatStandardPlate(normalizePlateSearch(this.patenteInput)),
            sinPatenteEnTramite: this.sinPatente(),
            marca: this.marca.trim(),
            modelo: this.modelo.trim(),
            anio: anioInt,
            tipo: this.tipoVehiculo,
          })
        );
      }

      if (this.orderId) {
        await firstValueFrom(
          this.ordersService.updateOrderDetails(this.orderId, {
            kilometrajeIngreso: Math.max(0, Math.trunc(Number(this.kilometraje) || 0)),
            nivelCombustible: this.selectedNivel(),
            observacionesRecepcion: this.observaciones,
            fechaEstimadaEntrega: this.fechaEstimadaEntrega
              ? new Date(`${this.fechaEstimadaEntrega}T18:00:00`).toISOString()
              : null,
            usuarioId: this.usuarioId || null,
          })
        );
      }

      this.saved.emit();
      this.close.emit();
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.errorMsg.set(msg || 'No se pudieron guardar los cambios.');
    } finally {
      this.isSaving.set(false);
    }
  }
}
