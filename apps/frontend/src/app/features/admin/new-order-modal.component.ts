import { Component, ChangeDetectionStrategy, inject, signal, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { FicheroService } from '../../core/services/fichero.service';
import { OrdersService } from '../../core/services/orders.service';
import { MediaService } from '../../core/services/media.service';
import { ImageCompressorService } from '../../core/services/image-compressor.service';
import { formatStandardPlate, normalizePlateSearch } from '../../core/utils/plate-formatter';

interface ItemForm {
  tipo: 'REPUESTO' | 'MANO_DE_OBRA';
  descripcion: string;
  precioUnitario: number;
  cantidad: number;
}

interface MotivoForm {
  titulo: string;
  diagnostico: string;
  items: ItemForm[];
}

@Component({
  selector: 'app-new-order-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div class="relative w-full max-w-3xl my-6 bg-surface rounded-3xl shadow-2xl border border-border-subtle overflow-hidden flex flex-col max-h-[92vh]">
        
        <!-- Header Modal -->
        <header class="px-6 py-4 bg-carbon text-white flex items-center justify-between border-b border-border-dark shrink-0">
          <div class="flex items-center gap-3">
            <div class="h-9 w-9 rounded-xl bg-volt text-white font-bold flex items-center justify-center text-lg shadow-volt-glow">
              <i class="bx bx-plus"></i>
            </div>
            <div>
              <h2 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                NUEVO INGRESO A TALLER
              </h2>
              <span class="font-mono text-[11px] text-zinc-400">Recepción técnica & Presupuesto digital</span>
            </div>
          </div>
          <button
            type="button"
            (click)="onClose()"
            class="h-8 w-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 flex items-center justify-center transition-colors"
          >
            <i class="bx bx-x text-xl"></i>
          </button>
        </header>

        <!-- Contenido Scrollable -->
        <div class="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-primary">

          @if (createdOrder()) {
            <!-- Pantalla de Éxito y Envío de WhatsApp -->
            <div class="p-6 rounded-2xl bg-card border border-border-subtle text-center space-y-4">
              <div class="h-16 w-16 mx-auto rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-3xl">
                <i class="bx bx-check-circle"></i>
              </div>
              <h3 class="font-display text-lg font-bold uppercase tracking-wider text-primary">
                ¡Orden Registrada con Éxito!
              </h3>
              <div class="inline-block px-4 py-2 rounded-xl bg-elevated border border-border-subtle text-primary font-mono text-sm font-bold tracking-wider">
                Orden #{{ createdOrder()?.codigoOrden }}
              </div>
              <p class="text-xs text-muted max-w-md mx-auto">
                El vehículo fue registrado en el taller y se generó el enlace público interactivo para que el cliente revise y firme desde su celular.
              </p>

              <!-- Acciones WhatsApp -->
              <div class="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  [href]="whatsappLink()"
                  target="_blank"
                  class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-sans text-xs font-bold uppercase tracking-wider shadow-md transition-all active:scale-95"
                >
                  <i class="bx bxl-whatsapp text-lg"></i>
                  <span>Enviar Presupuesto por WhatsApp</span>
                </a>
                <button
                  type="button"
                  (click)="onCompleteSuccess()"
                  class="w-full sm:w-auto px-6 py-3 rounded-full bg-volt hover:bg-volt-hover text-white font-sans text-xs font-bold uppercase tracking-wider shadow-volt-glow transition-all"
                >
                  Finalizar y Ver en Panel
                </button>
              </div>
            </div>
          } @else {

            <!-- Formulario de Ingreso -->

            <!-- 1. SECCIÓN VEHÍCULO -->
            <section class="space-y-4">
              <div class="flex items-center justify-between pb-2 border-b border-border-subtle">
                <span class="font-display text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <span class="h-5 w-5 rounded-md bg-volt text-white text-xs font-bold flex items-center justify-center shadow-volt-glow">1</span>
                  Datos del Rodado
                </span>
                <label class="flex items-center gap-2 text-xs font-sans text-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    [checked]="sinPatente()"
                    (change)="toggleSinPatente($event)"
                    class="rounded border-border-subtle text-volt focus:ring-volt"
                  />
                  <span>Sin patente / En trámite</span>
                </label>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <!-- Patente -->
                <div>
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Patente / Dominio</label>
                  <input
                    type="text"
                    [disabled]="sinPatente()"
                    [(ngModel)]="patenteInput"
                    (blur)="onPatenteBlur()"
                    placeholder="Ej: AA 123 BB"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle font-mono text-xs font-bold text-primary uppercase focus:outline-none focus:border-volt disabled:opacity-50"
                  />
                  @if (patenteSearching()) {
                    <span class="text-[10px] text-muted font-sans mt-0.5 block">Buscando historial...</span>
                  }
                </div>

                <!-- Tipo de Vehículo -->
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Tipo de Vehículo</label>
                  <div class="grid grid-cols-4 gap-2">
                    @for (tipo of tiposVehiculo; track tipo.value) {
                      <button
                        type="button"
                        (click)="selectedTipo.set(tipo.value)"
                        class="h-11 rounded-xl border text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all"
                        [class.bg-volt]="selectedTipo() === tipo.value"
                        [class.text-white]="selectedTipo() === tipo.value"
                        [class.border-volt]="selectedTipo() === tipo.value"
                        [class.shadow-volt-glow]="selectedTipo() === tipo.value"
                        [class.bg-canvas]="selectedTipo() !== tipo.value"
                        [class.text-primary]="selectedTipo() !== tipo.value"
                        [class.border-border-subtle]="selectedTipo() !== tipo.value"
                        [class.hover:bg-elevated]="selectedTipo() !== tipo.value"
                      >
                        <i [class]="tipo.icon + ' text-base'"></i>
                        <span class="text-[10px] hidden sm:inline">{{ tipo.label }}</span>
                      </button>
                    }
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Marca</label>
                  <input
                    type="text"
                    [(ngModel)]="marca"
                    placeholder="Ej: Toyota / Honda"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Modelo</label>
                  <input
                    type="text"
                    [(ngModel)]="modelo"
                    placeholder="Ej: Corolla 2.0 / Tornado 250"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Año</label>
                  <input
                    type="number"
                    [(ngModel)]="anio"
                    placeholder="2021"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                  />
                </div>
              </div>
            </section>

            <!-- 2. SECCIÓN CLIENTE -->
            <section class="space-y-4">
              <div class="flex items-center justify-between pb-2 border-b border-border-subtle">
                <span class="font-display text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <span class="h-5 w-5 rounded-md bg-volt text-white text-xs font-bold flex items-center justify-center shadow-volt-glow">2</span>
                  Titular / Cliente
                </span>
                @if (existingClientId()) {
                  <span class="text-[10px] text-emerald-500 font-bold uppercase tracking-wider">Cliente Registrado</span>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    [(ngModel)]="clienteNombre"
                    placeholder="Ej: Roberto Carlos Fernández"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">WhatsApp / Teléfono</label>
                  <input
                    type="text"
                    [(ngModel)]="clienteTelefono"
                    placeholder="Ej: 3804556677"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-primary focus:outline-none focus:border-volt"
                  />
                </div>
              </div>
            </section>

            <!-- 3. RECEPCIÓN TÉCNICA & FOTO DE EVIDENCIA -->
            <section class="space-y-4">
              <div class="flex items-center justify-between pb-2 border-b border-border-subtle">
                <span class="font-display text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <span class="h-5 w-5 rounded-md bg-volt text-white text-xs font-bold flex items-center justify-center shadow-volt-glow">3</span>
                  Telemetría de Ingreso & Evidencia
                </span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Kilometraje Actual</label>
                  <input
                    type="number"
                    [(ngModel)]="kilometraje"
                    placeholder="Ej: 48500"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-primary focus:outline-none focus:border-volt"
                  />
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Nivel de Combustible</label>
                  <div class="grid grid-cols-5 gap-1.5">
                    @for (lvl of nivelesCombustible; track lvl) {
                      <button
                        type="button"
                        (click)="selectedNivel.set(lvl)"
                        class="h-11 rounded-xl border text-[10px] font-mono font-bold uppercase transition-all"
                        [class.bg-volt]="selectedNivel() === lvl"
                        [class.text-white]="selectedNivel() === lvl"
                        [class.border-volt]="selectedNivel() === lvl"
                        [class.shadow-volt-glow]="selectedNivel() === lvl"
                        [class.bg-canvas]="selectedNivel() !== lvl"
                        [class.text-primary]="selectedNivel() !== lvl"
                        [class.border-border-subtle]="selectedNivel() !== lvl"
                        [class.hover:bg-elevated]="selectedNivel() !== lvl"
                      >
                        {{ lvl }}
                      </button>
                    }
                  </div>
                </div>
              </div>

              <!-- Foto de Evidencia de Ingreso (Cámara Android) -->
              <div class="p-3.5 rounded-2xl bg-elevated border border-dashed border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <div class="h-10 w-10 rounded-xl bg-card text-volt flex items-center justify-center text-xl shadow-sm border border-border-subtle">
                    <i class="bx bx-camera"></i>
                  </div>
                  <div>
                    <p class="font-sans text-xs font-bold text-primary">Foto de Evidencia de Ingreso</p>
                    <p class="text-[10px] text-muted">Compresión automática WebP en el navegador (&lt; 200KB)</p>
                  </div>
                </div>

                <div class="flex items-center gap-2 w-full sm:w-auto">
                  @if (evidenceBlob()) {
                    <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 text-[11px] font-mono font-bold border border-emerald-500/20">
                      <i class="bx bx-check"></i>
                      <span>{{ (evidenceBlob()!.size / 1024).toFixed(0) }} KB WebP</span>
                    </div>
                  }
                  <label class="w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-volt hover:bg-volt-hover text-white font-sans text-xs font-bold uppercase tracking-wider shadow-volt-glow active:scale-95 transition-all">
                    <i class="bx bx-upload"></i>
                    <span>{{ evidenceBlob() ? 'Cambiar Foto' : 'Tomar Foto' }}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      (change)="onFileSelected($event)"
                      class="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Observaciones / Ruidos Reportados</label>
                <textarea
                  [(ngModel)]="observaciones"
                  rows="2"
                  placeholder="Ej: Cliente refiere ruido metálico en tren delantero al pasar baches."
                  class="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                ></textarea>
              </div>
            </section>

            <!-- 4. MOTIVOS DE INGRESO & PRESUPUESTO PRELIMINAR -->
            <section class="space-y-4">
              <div class="flex items-center justify-between pb-2 border-b border-border-subtle">
                <span class="font-display text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <span class="h-5 w-5 rounded-md bg-volt text-white text-xs font-bold flex items-center justify-center shadow-volt-glow">4</span>
                  Trabajos a Realizar & Presupuesto
                </span>
                <button
                  type="button"
                  (click)="addMotivo()"
                  class="inline-flex items-center gap-1.5 text-xs font-tech font-bold uppercase tracking-wider text-volt hover:text-volt-hover transition-colors"
                >
                  <i class="bx bx-plus-circle text-base"></i>
                  <span>Agregar Motivo</span>
                </button>
              </div>

              @for (motivo of motivos(); track $index; let mIdx = $index) {
                <div class="p-4 rounded-2xl bg-elevated border border-border-subtle space-y-3">
                  <div class="flex items-center justify-between">
                    <input
                      type="text"
                      [(ngModel)]="motivo.titulo"
                      placeholder="Título del motivo (ej: Service Completo)"
                      class="w-full max-w-sm h-9 px-3 rounded-lg bg-canvas border border-border-subtle font-display text-xs font-bold uppercase tracking-wider text-primary focus:outline-none focus:border-volt"
                    />
                    @if (motivos().length > 1) {
                      <button
                        type="button"
                        (click)="removeMotivo(mIdx)"
                        class="text-xs text-rose-500 hover:text-rose-700 font-bold ml-2"
                      >
                        <i class="bx bx-trash text-base"></i>
                      </button>
                    }
                  </div>

                  <!-- Lista de Ítems (Layout Responsive Anti-Colisión) -->
                  <div class="space-y-2.5">
                    @for (item of motivo.items; track $index; let iIdx = $index) {
                      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-card p-3 rounded-xl border border-border-subtle">
                        <div class="sm:col-span-3">
                          <select
                            [(ngModel)]="item.tipo"
                            class="w-full h-9 px-2 rounded-lg bg-canvas border border-border-subtle text-xs font-sans font-semibold text-primary focus:outline-none focus:border-volt"
                          >
                            <option value="REPUESTO">Repuesto</option>
                            <option value="MANO_DE_OBRA">Mano de Obra</option>
                          </select>
                        </div>
                        <div class="sm:col-span-4">
                          <input
                            type="text"
                            [(ngModel)]="item.descripcion"
                            placeholder="Descripción del ítem"
                            class="w-full h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                          />
                        </div>
                        <div class="grid grid-cols-3 sm:contents gap-2 items-center">
                          <div class="sm:col-span-2">
                            <input
                              type="number"
                              [(ngModel)]="item.precioUnitario"
                              placeholder="Precio"
                              class="w-full h-9 px-2 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-primary focus:outline-none focus:border-volt"
                            />
                          </div>
                          <div class="sm:col-span-1">
                            <input
                              type="number"
                              [(ngModel)]="item.cantidad"
                              min="1"
                              class="w-full h-9 px-1 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-center text-primary focus:outline-none focus:border-volt"
                            />
                          </div>
                          <div class="sm:col-span-1 text-right font-mono text-xs font-bold text-primary truncate">
                            $ {{ (item.precioUnitario * item.cantidad) | number:'1.0-0' }}
                          </div>
                          <div class="sm:col-span-1 text-center">
                            <button
                              type="button"
                              (click)="removeItem(mIdx, iIdx)"
                              class="h-8 w-8 rounded-lg bg-canvas text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors"
                            >
                              <i class="bx bx-trash text-base"></i>
                            </button>
                          </div>
                        </div>
                      </div>
                    }

                    <button
                      type="button"
                      (click)="addItem(mIdx)"
                      class="text-xs font-tech font-bold uppercase tracking-wider text-volt hover:text-volt-hover inline-flex items-center gap-1 pt-1 transition-colors"
                    >
                      <i class="bx bx-plus text-xs"></i>
                      <span>Agregar Repuesto o Trabajo</span>
                    </button>
                  </div>
                </div>
              }

              <!-- Resumen Presupuesto Cotizado Preliminar -->
              <div class="p-4 rounded-2xl bg-card border border-border-subtle flex items-center justify-between">
                <div>
                  <span class="text-[10px] font-mono uppercase tracking-wider text-muted block">Total Cotizado Estimado</span>
                  <span class="text-xs text-muted font-sans">Impuesto 0% por defecto (Presupuesto directo)</span>
                </div>
                <div class="font-mono text-xl sm:text-2xl font-bold text-volt">
                  $ {{ totalCotizadoEstimado() | number:'1.0-0' }} ARS
                </div>
              </div>
            </section>

          }

        </div>

        <!-- Footer Modal con Botones -->
        @if (!createdOrder()) {
          <footer class="px-6 py-4 bg-surface border-t border-border-subtle flex items-center justify-between shrink-0">
            <button
              type="button"
              (click)="onClose()"
              class="px-5 py-2.5 rounded-full bg-canvas hover:bg-elevated border border-border-subtle text-xs font-sans font-bold uppercase tracking-wider text-primary transition-colors"
            >
              Cancelar
            </button>

            <button
              type="button"
              (click)="onSubmitOrder()"
              [disabled]="isSubmitting() || !isFormValid()"
              class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-volt hover:bg-volt-hover text-white font-sans text-xs font-bold uppercase tracking-wider shadow-volt-glow transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              @if (isSubmitting()) {
                <i class="bx bx-loader-alt animate-spin text-white text-base"></i>
                <span>Creando Orden...</span>
              } @else {
                <i class="bx bx-check text-white text-base"></i>
                <span>Registrar Ingreso y Generar Link</span>
              }
            </button>
          </footer>
        }

      </div>
    </div>
  `,
})
export class NewOrderModalComponent {
  private ficheroService = inject(FicheroService);
  private ordersService = inject(OrdersService);
  private mediaService = inject(MediaService);
  private compressor = inject(ImageCompressorService);

  close = output<void>();
  orderCreated = output<any>();

  // Estados del Formulario
  sinPatente = signal<boolean>(false);
  patenteInput = '';
  patenteSearching = signal<boolean>(false);

  tiposVehiculo = [
    { label: 'Auto', value: 'AUTO', icon: 'bx bx-car' },
    { label: 'Moto', value: 'MOTO', icon: 'bx bx-cycling' },
    { label: 'Camioneta', value: 'CAMIONETA', icon: 'bx bxs-car' },
    { label: 'Utilitario', value: 'UTILITARIO', icon: 'bx bx-wrench' },
  ];
  selectedTipo = signal<string>('AUTO');

  marca = '';
  modelo = '';
  anio: number | null = new Date().getFullYear();

  existingVehicleId = signal<string | null>(null);
  existingClientId = signal<string | null>(null);

  clienteNombre = '';
  clienteTelefono = '';

  kilometraje: number | null = null;
  nivelesCombustible = ['LLENO', '3/4', '1/2', '1/4', 'RESERVA'];
  selectedNivel = signal<string>('1/2');
  observaciones = '';

  evidenceBlob = signal<Blob | null>(null);

  motivos = signal<MotivoForm[]>([
    {
      titulo: 'Service y Mantenimiento General',
      diagnostico: 'Revisión técnica de ingreso y chequeo general de fluidos.',
      items: [
        {
          tipo: 'REPUESTO',
          descripcion: 'Aceite Motor Sintético + Filtros',
          precioUnitario: 80000,
          cantidad: 1,
        },
        {
          tipo: 'MANO_DE_OBRA',
          descripcion: 'Mano de obra y control de puntos clave',
          precioUnitario: 35000,
          cantidad: 1,
        },
      ],
    },
  ]);

  totalCotizadoEstimado = computed(() => {
    return this.motivos().reduce((accM, m) => {
      const sub = m.items.reduce((accI, i) => accI + (i.precioUnitario || 0) * (i.cantidad || 1), 0);
      return accM + sub;
    }, 0);
  });

  isSubmitting = signal<boolean>(false);
  createdOrder = signal<any | null>(null);

  whatsappLink = computed(() => {
    const o = this.createdOrder();
    if (!o) return '#';
    const tel = (this.clienteTelefono || '').replace(/[^0-9]/g, '');
    const cleanTel = tel.startsWith('54') ? tel : `549${tel}`;
    const url = `${window.location.origin}/orden/${o.hashToken}`;
    const text = encodeURIComponent(
      `Hola ${this.clienteNombre || 'estimado cliente'}, Maxi de Mecánica Gordillo te envía el presupuesto interactivo de tu ${this.marca} ${this.modelo} (Orden #${o.codigoOrden}):\n${url}\n\nPuedes revisar los trabajos y confirmarlo desde tu celular.`
    );
    return `https://wa.me/${cleanTel}?text=${text}`;
  });

  toggleSinPatente(event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    this.sinPatente.set(checked);
    if (checked) {
      this.patenteInput = '';
    }
  }

  onPatenteBlur() {
    if (this.sinPatente() || !this.patenteInput) return;
    const clean = normalizePlateSearch(this.patenteInput);
    this.patenteInput = formatStandardPlate(clean);

    this.patenteSearching.set(true);
    this.ficheroService.getVehicleByPlate(clean).subscribe({
      next: (res) => {
        this.patenteSearching.set(false);
        if (res?.vehiculo) {
          const v = res.vehiculo;
          this.existingVehicleId.set(v.id);
          this.marca = v.marca;
          this.modelo = v.modelo;
          this.anio = v.anio;
          this.selectedTipo.set(v.tipoVehiculo);
          if (v.titulares?.[0]?.cliente) {
            const c = v.titulares[0].cliente;
            this.existingClientId.set(c.id);
            this.clienteNombre = c.nombre;
            this.clienteTelefono = c.telefono;
          }
        }
      },
      error: () => {
        this.patenteSearching.set(false);
      },
    });
  }

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    try {
      const compressed = await this.compressor.compressImage(file);
      this.evidenceBlob.set(compressed.blob);
    } catch {
      // Fallback a archivo original si no se puede comprimir
      this.evidenceBlob.set(file);
    }
  }

  addMotivo() {
    this.motivos.update((list) => [
      ...list,
      {
        titulo: 'Nuevo Trabajo / Motivo',
        diagnostico: '',
        items: [
          {
            tipo: 'MANO_DE_OBRA',
            descripcion: 'Revisión y mano de obra',
            precioUnitario: 25000,
            cantidad: 1,
          },
        ],
      },
    ]);
  }

  removeMotivo(index: number) {
    this.motivos.update((list) => list.filter((_, i) => i !== index));
  }

  addItem(motivoIndex: number) {
    this.motivos.update((list) => {
      const copy = [...list];
      copy[motivoIndex].items.push({
        tipo: 'REPUESTO',
        descripcion: '',
        precioUnitario: 0,
        cantidad: 1,
      });
      return copy;
    });
  }

  removeItem(motivoIndex: number, itemIndex: number) {
    this.motivos.update((list) => {
      const copy = [...list];
      copy[motivoIndex].items = copy[motivoIndex].items.filter((_, i) => i !== itemIndex);
      return copy;
    });
  }

  isFormValid(): boolean {
    const hasPlateOrSinPatente = this.sinPatente() || this.patenteInput.trim().length >= 3;
    const hasVehicleInfo = this.marca.trim().length > 0 && this.modelo.trim().length > 0;
    const hasClientInfo = this.clienteNombre.trim().length > 0 && this.clienteTelefono.trim().length >= 6;
    return hasPlateOrSinPatente && hasVehicleInfo && hasClientInfo;
  }

  async onSubmitOrder() {
    if (!this.isFormValid()) return;
    this.isSubmitting.set(true);

    try {
      // 1. Obtener o crear vehículo
      let vehiculoId = this.existingVehicleId();
      if (!vehiculoId) {
        const vPayload = {
          patente: this.sinPatente() ? undefined : normalizePlateSearch(this.patenteInput),
          sinPatenteEnTramite: this.sinPatente(),
          tipoVehiculo: this.selectedTipo(),
          marca: this.marca,
          modelo: this.modelo,
          anio: this.anio || new Date().getFullYear(),
        };
        const vRes = await firstValueFrom(this.ficheroService.createVehicle(vPayload));
        vehiculoId = vRes.id;
      }

      // 2. Obtener o crear cliente
      let clienteId = this.existingClientId();
      if (!clienteId) {
        const cPayload = {
          nombre: this.clienteNombre,
          telefono: this.clienteTelefono,
        };
        const cRes = await firstValueFrom(this.ficheroService.createClient(cPayload));
        clienteId = cRes.id;
      }

      // 3. Crear Orden
      const orderPayload = {
        vehiculoId,
        clienteId,
        kilometrajeIngreso: this.kilometraje || 0,
        nivelCombustible: this.selectedNivel(),
        observacionesRecepcion: this.observaciones || undefined,
        motivos: this.motivos().map((m) => ({
          titulo: m.titulo,
          diagnostico: m.diagnostico || undefined,
          items: m.items.map((it) => ({
            tipo: it.tipo,
            descripcion: it.descripcion,
            precioUnitario: Number(it.precioUnitario),
            cantidad: Number(it.cantidad),
            descuentoPorcentaje: 0,
            impuestoPorcentaje: 0,
          })),
        })),
      };

      const orderRes = await firstValueFrom(this.ordersService.createOrder(orderPayload));

      // 4. Subir foto de evidencia si se tomó
      const photo = this.evidenceBlob();
      if (photo && orderRes?.id) {
        try {
          await firstValueFrom(
            this.mediaService.uploadEvidence(orderRes.id, photo, 'recepcion_ingreso.webp', 'INGRESO', 'Foto de estado inicial al ingresar al taller')
          );
        } catch {
          // No bloquea la orden si la subida de foto falla
        }
      }

      this.createdOrder.set(orderRes);
      this.isSubmitting.set(false);
    } catch {
      this.isSubmitting.set(false);
      alert('Ocurrió un error al registrar la orden. Por favor revisa los campos.');
    }
  }

  onCompleteSuccess() {
    this.orderCreated.emit(this.createdOrder());
    this.close.emit();
  }

  onClose() {
    this.close.emit();
  }
}
