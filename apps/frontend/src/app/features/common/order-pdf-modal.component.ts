import { Component, ChangeDetectionStrategy, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BrandLogoComponent } from './brand-logo.component';
import { AppModalShellComponent } from './modal-shell.component';
import { TALLER_INFO } from '../../core/config/taller.config';

export interface PrintableOrderItem {
  id: string;
  tipo: string;
  descripcion: string;
  cantidad: number | string;
  precioUnitario: number | string;
  subtotal: number | string;
}

export interface PrintableOrderMotivo {
  id: string;
  titulo: string;
  estado: string;
  items: PrintableOrderItem[];
}

export interface PrintableOrderEvidence {
  id: string;
  url: string;
  tipo?: string;
  descripcion?: string | null;
}

export interface PrintableOrderPayment {
  id: string;
  monto: number | string;
  metodo?: string;
  esSena?: boolean;
  nota?: string | null;
  fechaPago?: string;
}

export interface PrintableOrderData {
  codigoOrden?: string;
  hashToken?: string;
  createdAt?: string;
  fechaIngreso?: string;
  totalCotizado?: number | string;
  totalAprobado?: number | string;
  kilometrajeIngreso?: number;
  nivelCombustible?: string | null;
  observacionesRecepcion?: string | null;
  orden?: {
    codigoOrden?: string;
    hashToken?: string;
    fechaIngreso?: string;
    kilometraje?: number;
    nivelCombustible?: string | null;
    observaciones?: string | null;
  };
  taller?: {
    telefonoWhatsApp?: string;
  };
  cliente?: {
    nombre?: string;
    telefono?: string;
    dni?: string;
  };
  vehiculo?: {
    patente?: string;
    marca?: string;
    modelo?: string;
    marcaModelo?: string;
    anio?: number;
    titulares?: Array<{ cliente?: { nombre?: string; telefono?: string } }>;
  };
  motivos?: PrintableOrderMotivo[];
  evidencias?: PrintableOrderEvidence[];
  pagos?: PrintableOrderPayment[];
  firma?: {
    firmaUrl?: string;
    trazoSvgUrl?: string;
    fechaHora?: string;
    firmadoEn?: string;
  } | null;
  firmaCliente?: {
    firmaUrl?: string;
    trazoSvgUrl?: string;
    fechaHora?: string;
    firmadoEn?: string;
  } | null;
}

@Component({
  selector: 'app-order-pdf-modal',
  standalone: true,
  imports: [CommonModule, BrandLogoComponent, AppModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell
      titleId="pdf-modal-title"
      maxWidthClass="max-w-4xl"
      roundedClass="rounded-3xl"
      extraPanelClass="!bg-white max-h-[95vh] print:max-h-none print:shadow-none print:border-none print:rounded-none"
      (closed)="close.emit()"
    >
        
        <!-- Barra de Acciones Superior (Oculta al Imprimir) -->
        <header class="px-4 sm:px-6 py-3.5 sm:py-4 bg-carbon text-white flex items-center justify-between gap-2 shrink-0 print:hidden border-b border-border-subtle">
          <div class="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div class="h-9 w-9 shrink-0 rounded-xl bg-volt text-white font-bold flex items-center justify-center text-lg shadow-volt-glow">
              <i class="bx bx-printer"></i>
            </div>
            <div class="min-w-0">
              <h3 id="pdf-modal-title" class="font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-white truncate">
                Comprobante Oficial
              </h3>
              <span class="font-mono text-[11px] text-zinc-400 block truncate">Orden {{ formattedCode() }} · Mecánica Gordillo</span>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            @if (order().evidencias?.length) {
              <button
                type="button"
                (click)="includePhotos.set(!includePhotos())"
                class="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-sans text-xs font-semibold cursor-pointer transition-colors"
              >
                <i class="bx text-base" [class.bx-check-square]="includePhotos()" [class.bx-square]="!includePhotos()"></i>
                <span>Fotos ({{ order().evidencias?.length }})</span>
              </button>
            }
            <button
              type="button"
              (click)="printPdf()"
              class="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full bg-volt text-white font-sans text-xs font-bold uppercase tracking-wider hover:bg-volt-hover active:scale-95 transition-all shadow-volt-glow cursor-pointer whitespace-nowrap"
            >
              <i class="bx bx-download text-base"></i>
              <span class="hidden sm:inline">Imprimir / Guardar</span>
              <span>PDF</span>
            </button>
            <button
              type="button"
              (click)="close.emit()"
              aria-label="Cerrar comprobante"
              class="h-9 w-9 shrink-0 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <i class="bx bx-x text-xl"></i>
            </button>
          </div>
        </header>

        <!-- Contenedor del Documento A4 Imprimible -->
        <div id="printable-order-sheet" class="p-4 sm:p-10 overflow-y-auto space-y-6 flex-1 text-carbon print:p-0 print:overflow-visible font-sans bg-white">
          
          <!-- Encabezado Membretado Oficial -->
          <div class="border-b-2 border-carbon pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div class="flex flex-col items-start gap-1.5">
              <app-brand-logo [compact]="true" variant="light" [showSubtitle]="true" />
              <p class="text-[11px] text-zinc-600 font-sans">{{ tallerInfo.ciudad }} · Tel: {{ tallerInfo.whatsappVisible }}</p>
            </div>

            <!-- Datos de la Orden -->
            <div class="text-left sm:text-right">
              <span class="inline-block px-3 py-1 rounded-lg bg-carbon text-volt font-mono text-sm font-bold tracking-wider mb-1">
                {{ formattedCode() }}
              </span>
              <p class="text-[11px] text-zinc-600 font-mono">
                Fecha: {{ (order().createdAt || order().fechaIngreso || order().orden?.fechaIngreso) | date:'dd/MM/yyyy HH:mm' }}
              </p>
              <p class="text-[10px] text-zinc-500 font-mono truncate max-w-xs">
                Comprobante de taller · Mecánica Gordillo
              </p>
            </div>
          </div>

          <!-- Grilla de Cliente y Vehículo -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-50 print:bg-zinc-100 border border-zinc-200 text-xs">
            <!-- Datos del Cliente -->
            <div class="space-y-1">
              <p class="font-mono text-[10px] uppercase font-bold text-muted tracking-wider">Cliente / Titular</p>
              <p class="font-display text-sm font-bold uppercase tracking-wider text-carbon">
                {{ order().cliente?.nombre || order().vehiculo?.titulares?.[0]?.cliente?.nombre || 'Cliente Registrado' }}
              </p>
              <p class="font-mono text-xs text-muted">
                Tel: {{ order().cliente?.telefono || order().vehiculo?.titulares?.[0]?.cliente?.telefono || order().taller?.telefonoWhatsApp || '-' }}
              </p>
              @if (order().cliente?.dni) {
                <p class="font-mono text-xs text-muted">DNI: {{ order().cliente?.dni }}</p>
              }
            </div>

            <!-- Datos del Rodado -->
            <div class="space-y-1">
              <p class="font-mono text-[10px] uppercase font-bold text-muted tracking-wider">Vehículo</p>
              <div class="flex items-center gap-2">
                <span class="font-display text-sm font-bold uppercase tracking-wider text-carbon">
                  {{ order().vehiculo?.marcaModelo || (order().vehiculo?.marca + ' ' + order().vehiculo?.modelo) }}
                  @if (order().vehiculo?.anio) {
                    ({{ order().vehiculo?.anio }})
                  }
                </span>
                <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-carbon text-white print:border print:text-black print:bg-transparent">
                  {{ order().vehiculo?.patente || 'EN TRÁMITE' }}
                </span>
              </div>
              <p class="font-mono text-xs text-muted">
                Kilometraje de Ingreso: {{ (order().kilometrajeIngreso || order().orden?.kilometraje) | number }} KM · Combustible: {{ order().nivelCombustible || order().orden?.nivelCombustible || '-' }}
              </p>
            </div>
          </div>

          <!-- Observaciones de Recepción si existen -->
          @if (order().observacionesRecepcion || order().orden?.observaciones) {
            <div class="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs">
              <span class="font-mono font-bold text-[10px] text-muted uppercase">Observaciones Técnicas de Recepción:</span>
              <p class="text-zinc-700 mt-0.5">{{ order().observacionesRecepcion || order().orden?.observaciones }}</p>
            </div>
          }

          <!-- Desglose de Motivos e Ítems -->
          <div class="space-y-4">
            <h3 class="font-display text-xs font-bold uppercase tracking-wider text-carbon border-b pb-1">
              Detalle de Trabajos y Repuestos
            </h3>

            @for (motivo of order().motivos; track motivo.id; let mIdx = $index) {
              <div class="border border-border-subtle rounded-xl overflow-hidden print:border-black">
                <!-- Cabecera del Motivo -->
                <div class="bg-zinc-100 p-2.5 flex items-center justify-between border-b border-border-subtle">
                  <div class="flex items-center gap-2">
                    <span class="h-5 w-5 rounded bg-carbon text-white text-[10px] font-bold flex items-center justify-center">
                      {{ mIdx + 1 }}
                    </span>
                    <span class="font-display text-xs font-bold uppercase tracking-wider text-carbon">
                      {{ motivo.titulo }}
                    </span>
                  </div>

                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase"
                    [class.bg-emerald-100]="motivo.estado === 'APROBADO'"
                    [class.text-emerald-800]="motivo.estado === 'APROBADO'"
                    [class.bg-rose-100]="motivo.estado === 'RECHAZADO'"
                    [class.text-rose-800]="motivo.estado === 'RECHAZADO'"
                    [class.bg-zinc-200]="motivo.estado === 'PENDIENTE'"
                    [class.text-zinc-800]="motivo.estado === 'PENDIENTE'"
                  >
                    {{ motivo.estado }}
                  </span>
                </div>

                <!-- Tabla de Ítems del Motivo -->
                <table class="w-full text-left text-xs font-sans">
                  <thead class="bg-zinc-50 border-b border-border-subtle text-[10px] font-mono uppercase text-muted">
                    <tr>
                      <th class="p-2">Tipo</th>
                      <th class="p-2">Descripción</th>
                      <th class="p-2 text-center">Cant.</th>
                      <th class="p-2 text-right">P. Unitario</th>
                      <th class="p-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border-subtle">
                    @for (item of motivo.items; track item.id) {
                      <tr>
                        <td class="p-2 font-mono text-[10px] text-muted">
                          {{ item.tipo === 'REPUESTO' ? 'Repuesto' : 'Mano Obra' }}
                        </td>
                        <td class="p-2 font-medium text-carbon">{{ item.descripcion }}</td>
                        <td class="p-2 font-mono text-center">{{ item.cantidad }}</td>
                        <td class="p-2 font-mono text-right">\${{ item.precioUnitario | number:'1.0-0' }}</td>
                        <td class="p-2 font-mono text-right font-bold text-carbon">
                          \${{ item.subtotal | number:'1.0-0' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

          <!-- Resumen Financiero: Presupuesto Cotizado vs Aprobado -->
          <div class="border-t-2 border-carbon pt-4 flex flex-col sm:flex-row items-end sm:items-center justify-between gap-4">
            <div class="text-[11px] text-muted max-w-sm">
              <p class="font-bold text-carbon">Presupuesto válido por 15 días corridos.</p>
              <p>Los precios están sujetos a variaciones de proveedores de repuestos. Impuesto 0% incluido.</p>
            </div>

            <div class="w-full sm:w-72 space-y-2 bg-zinc-100 p-3.5 rounded-xl border border-zinc-200">
              <div class="flex items-center justify-between text-xs font-mono text-muted">
                <span>Total Cotizado:</span>
                <span class="font-bold text-carbon">\${{ order().totalCotizado | number:'1.0-0' }} ARS</span>
              </div>
              <div class="flex items-center justify-between text-sm sm:text-base font-mono font-bold text-carbon border-t border-zinc-300 pt-1.5">
                <span>TOTAL APROBADO:</span>
                <span class="text-emerald-700 font-extrabold">\${{ order().totalAprobado | number:'1.0-0' }} ARS</span>
              </div>
              @if (hasPagos()) {
                <div class="flex items-center justify-between text-xs font-mono text-zinc-700 border-t border-zinc-300 pt-1.5">
                  <span>Total cobrado ({{ pagosCount() }}):</span>
                  <span class="font-bold text-carbon">\${{ totalCobrado() | number:'1.0-0' }} ARS</span>
                </div>
                @if (saldoPendiente() > 0) {
                  <div class="flex items-center justify-between text-xs font-mono font-bold text-amber-800">
                    <span>Saldo pendiente:</span>
                    <span>\${{ saldoPendiente() | number:'1.0-0' }} ARS</span>
                  </div>
                } @else {
                  <div class="flex items-center justify-between text-xs font-mono font-bold text-emerald-700">
                    <span>Estado de pago:</span>
                    <span>Pagado completo</span>
                  </div>
                }
              }
            </div>
          </div>

          <!-- Bloque de Firma Digital y Conformidad -->
          <div class="border-t border-border-subtle pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
            <!-- Firma del Cliente -->
            <div class="border border-zinc-300 rounded-xl p-3 bg-zinc-50 text-center min-h-[110px] flex flex-col justify-between">
              <span class="text-[10px] font-mono uppercase text-muted block mb-1">Firma de Conformidad del Cliente</span>
              
              @if (order().firma?.firmaUrl || order().firma?.trazoSvgUrl || order().firmaCliente?.trazoSvgUrl || order().firmaCliente?.firmaUrl) {
                <div class="h-16 flex items-center justify-center">
                  <img
                    [src]="order().firma?.firmaUrl || order().firma?.trazoSvgUrl || order().firmaCliente?.trazoSvgUrl || order().firmaCliente?.firmaUrl"
                    alt="Firma del cliente"
                    class="h-full max-w-[200px] object-contain"
                  />
                </div>
                <div class="text-[9px] font-mono text-zinc-500 mt-1">
                  Firmado por el cliente el {{ (order().firma?.fechaHora || order().firma?.firmadoEn || order().firmaCliente?.firmadoEn || order().firmaCliente?.fechaHora) | date:'dd/MM/yyyy HH:mm' }}
                </div>
              } @else {
                <div class="h-14 border-b border-dashed border-zinc-400 mx-6 mb-2"></div>
                <span class="text-[10px] font-mono text-zinc-400">Aclaración y Firma Manuscrita</span>
              }
            </div>

            <!-- Firma del Taller -->
            <div class="border border-zinc-300 rounded-xl p-3 bg-zinc-50 text-center min-h-[110px] flex flex-col justify-between">
              <span class="text-[10px] font-mono uppercase text-muted block mb-1">Mecánica Gordillo · Responsable Técnico</span>
              <div class="h-14 flex items-center justify-center font-display text-sm font-bold uppercase text-carbon tracking-wider">
                Maximiliano Gordillo
              </div>
              <span class="text-[9px] font-mono text-zinc-500">La Rioja, República Argentina</span>
            </div>
          </div>

          @if (includePhotos() && order().evidencias?.length) {
            <div class="border-t border-zinc-200 pt-5 space-y-2.5">
              <h4 class="font-display text-xs font-bold uppercase tracking-wider text-carbon">
                Registro Fotográfico ({{ order().evidencias?.length }})
              </h4>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                @for (ev of order().evidencias; track ev.id) {
                  <div class="border border-zinc-200 rounded-xl overflow-hidden bg-zinc-50">
                    <img [src]="ev.url" [alt]="ev.descripcion || 'Foto del vehículo'" loading="lazy" class="w-full h-28 object-cover" />
                    <p class="px-2 py-1.5 text-[10px] text-zinc-700 truncate">
                      {{ ev.descripcion || ev.tipo || 'Foto registrada' }}
                    </p>
                  </div>
                }
              </div>
            </div>
          }

        </div>

    </app-modal-shell>
  `,
})
export class OrderPdfModalComponent {
  protected readonly tallerInfo = TALLER_INFO;
  order = input.required<PrintableOrderData>();
  close = output<void>();
  readonly includePhotos = signal(true);

  readonly pagosCount = computed(() => this.order().pagos?.length ?? 0);

  readonly hasPagos = computed(() => this.pagosCount() > 0);

  readonly totalCobrado = computed(() => {
    const pagos = this.order().pagos ?? [];
    return pagos.reduce((acc, p) => acc + (Number(p.monto) || 0), 0);
  });

  readonly saldoPendiente = computed(() => {
    const aprobado = Number(this.order().totalAprobado) || 0;
    const cotizado = Number(this.order().totalCotizado) || 0;
    const objetivo = aprobado > 0 ? aprobado : cotizado;
    return Math.max(0, objetivo - this.totalCobrado());
  });

  formattedCode(): string {
    const raw = String(this.order().codigoOrden || this.order().orden?.codigoOrden || '').trim();
    if (!raw) return '#-';
    return raw.startsWith('#') ? raw : `#${raw}`;
  }

  printPdf() {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    document.body.classList.add('printing-order-pdf');
    const cleanup = () => document.body.classList.remove('printing-order-pdf');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
    setTimeout(cleanup, 1500);
  }
}
