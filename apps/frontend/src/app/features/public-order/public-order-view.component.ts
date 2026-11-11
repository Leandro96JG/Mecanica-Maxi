import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, ElementRef, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrdersService } from '../../core/services/orders.service';
import { PublicOrderData, MotivoIngreso } from '../../core/models/order.model';
import { OrderPdfModalComponent } from '../common/order-pdf-modal.component';

@Component({
  selector: 'app-public-order-view',
  standalone: true,
  imports: [CommonModule, RouterLink, OrderPdfModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas text-primary selection:bg-volt selection:text-carbon pb-24">
      <!-- 1. Cabecera Oficial Taller -->
      <header class="w-full bg-white border-b border-border-subtle py-4 px-4 sm:px-6 shadow-sm">
        <div class="max-w-4xl mx-auto flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-carbon text-volt flex items-center justify-center font-display font-bold text-lg">
              MG
            </div>
            <div>
              <h1 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-carbon leading-none">
                MECÁNICA <span class="text-volt bg-carbon px-1.5 py-0.5 rounded">GORDILLO</span>
              </h1>
              <p class="font-sans text-[11px] text-muted">Presupuesto Interactivo Oficial · La Rioja</p>
            </div>
          </div>

          <a
            routerLink="/"
            class="text-xs font-sans text-muted hover:text-carbon font-semibold uppercase tracking-wider transition-colors"
          >
            Web Comercial ↗
          </a>
        </div>
      </header>

      <main class="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
        @if (isLoading()) {
          <div class="p-12 text-center text-muted font-sans text-sm">
            <i class="bx bx-loader-alt bx-spin text-3xl text-carbon mb-2"></i>
            <p>Cargando presupuesto de su vehículo...</p>
          </div>
        } @else if (errorMessage()) {
          <div class="p-8 rounded-3xl bg-white border border-rose-200 text-center shadow-sm">
            <i class="bx bx-error-circle text-4xl text-rose-600 mb-2"></i>
            <h2 class="font-display text-lg font-bold uppercase text-carbon">Orden no encontrada</h2>
            <p class="text-xs text-muted mt-1">{{ errorMessage() }}</p>
            <a routerLink="/" class="mt-4 inline-block px-5 py-2.5 rounded-full bg-carbon text-white text-xs font-bold uppercase">
              Ir a la Portada
            </a>
          </div>
        } @else if (orderData(); as data) {
          <!-- 2. Ficha del Vehículo & Titular (Bento Card) -->
          <div class="rounded-3xl bg-white p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
              <div>
                <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Orden de Trabajo</span>
                <h2 class="font-mono text-xl sm:text-2xl font-bold text-carbon">
                  {{ data.orden.codigoOrden }}
                </h2>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="showPdfModal.set(true)"
                  class="px-3.5 py-1.5 rounded-full bg-carbon text-white hover:bg-zinc-800 text-xs font-sans font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <i class="bx bx-printer text-volt text-sm"></i>
                  <span>Comprobante PDF</span>
                </button>

                <span
                  class="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-sans"
                  [class.bg-emerald-100]="data.orden.estaAprobada"
                  [class.text-emerald-800]="data.orden.estaAprobada"
                  [class.bg-amber-100]="!data.orden.estaAprobada"
                  [class.text-amber-800]="!data.orden.estaAprobada"
                >
                  {{ data.orden.estaAprobada ? '✓ Aprobado por Cliente' : '⏳ Pendiente de Aprobación' }}
                </span>
              </div>
            </div>

            <!-- Datos Técnicos -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
              <div>
                <p class="text-[10px] font-sans font-bold uppercase tracking-wider text-muted">Vehículo</p>
                <p class="font-display text-sm font-bold text-carbon uppercase">{{ data.vehiculo.marcaModelo }}</p>
              </div>

              <div>
                <p class="text-[10px] font-sans font-bold uppercase tracking-wider text-muted">Patente / Dominio</p>
                <p class="font-mono text-sm font-bold text-carbon">{{ data.vehiculo.patente }}</p>
              </div>

              <div>
                <p class="text-[10px] font-sans font-bold uppercase tracking-wider text-muted">Kilometraje</p>
                <p class="font-mono text-sm font-bold text-carbon">{{ data.orden.kilometraje | number }} KM</p>
              </div>

              <div>
                <p class="text-[10px] font-sans font-bold uppercase tracking-wider text-muted">Titular</p>
                <p class="font-sans text-sm font-bold text-carbon">{{ data.cliente.nombre }}</p>
              </div>
            </div>
          </div>

          <!-- 3. Galería de Evidencias de Recepción -->
          @if (data.evidencias && data.evidencias.length > 0) {
            <div class="rounded-3xl bg-white p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
              <h3 class="font-display text-sm font-bold uppercase tracking-wider text-carbon mb-3 flex items-center gap-2">
                <i class="bx bx-camera text-volt text-lg"></i>
                <span>Evidencias Fotográficas de Inspección</span>
              </h3>
              
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                @for (ev of data.evidencias; track ev.id) {
                  <div class="rounded-2xl overflow-hidden bg-canvas border border-border-subtle">
                    <img [src]="ev.url" [alt]="ev.descripcion" class="w-full h-36 object-cover" />
                    @if (ev.descripcion) {
                      <p class="p-2 text-[10px] text-muted font-sans line-clamp-1">{{ ev.descripcion }}</p>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- 4. Desglose Interactivo de Motivos de Ingreso (Estilo Tuulapp) -->
          <div class="rounded-3xl bg-white p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
            <div class="flex items-center justify-between pb-4 border-b border-border-subtle">
              <div>
                <h3 class="font-display text-base font-bold uppercase tracking-wider text-carbon">
                  Presupuesto Detallado
                </h3>
                <p class="text-xs text-muted font-sans">Seleccioná los trabajos que deseás autorizar</p>
              </div>

              <!-- Selector Maestro -->
              <button
                type="button"
                (click)="toggleAprobarTodo()"
                class="px-3.5 py-1.5 rounded-full border border-border-subtle hover:bg-canvas text-xs font-sans font-bold uppercase tracking-wider text-carbon transition-colors"
              >
                {{ todosAprobados() ? 'Desmarcar Todos' : 'Aprobar Todo' }}
              </button>
            </div>

            <div class="divide-y divide-border-subtle mt-2">
              @for (motivo of localMotivos(); track motivo.id) {
                <div class="py-4">
                  <!-- Cabecera del Motivo con Switch -->
                  <div class="flex items-start justify-between gap-4">
                    <div class="flex items-start gap-3">
                      <input
                        type="checkbox"
                        [checked]="motivo.aprobado"
                        (change)="toggleMotivo(motivo.id)"
                        class="mt-1 h-5 w-5 rounded-lg border-zinc-300 text-carbon focus:ring-volt accent-carbon cursor-pointer"
                      />
                      <div>
                        <h4 class="font-display text-sm font-bold uppercase tracking-wider text-carbon">
                          {{ motivo.titulo }}
                        </h4>
                        @if (motivo.diagnostico) {
                          <p class="text-xs text-muted font-sans mt-0.5">{{ motivo.diagnostico }}</p>
                        }
                      </div>
                    </div>

                    <div class="text-right">
                      <span class="font-mono text-sm font-bold text-carbon">
                        $ {{ motivo.subtotalMotivo | number:'1.0-0' }}
                      </span>
                      <span
                        class="block text-[10px] font-bold uppercase tracking-wider"
                        [class.text-emerald-600]="motivo.aprobado"
                        [class.text-zinc-400]="!motivo.aprobado"
                      >
                        {{ motivo.aprobado ? 'Aprobado' : 'Pausado' }}
                      </span>
                    </div>
                  </div>

                  <!-- Ítems del Motivo -->
                  <div class="mt-3 pl-8">
                    <div class="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <table class="w-full text-left text-xs font-sans">
                        <thead>
                          <tr class="text-[10px] font-bold uppercase tracking-wider text-muted border-b border-border-subtle pb-1">
                            <th class="pb-1.5">Concepto</th>
                            <th class="pb-1.5 text-center">Cant.</th>
                            <th class="pb-1.5 text-right">Unitario</th>
                            <th class="pb-1.5 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-border-subtle/50">
                          @for (item of motivo.items; track item.id) {
                            <tr>
                              <td class="py-2 text-carbon">
                                <span class="font-semibold">{{ item.descripcion }}</span>
                                <span class="text-[10px] text-muted block">
                                  {{ item.tipo === 'REPUESTO' ? 'Repuesto' : 'Mano de obra' }}
                                </span>
                              </td>
                              <td class="py-2 text-center font-mono">{{ item.cantidad }}</td>
                              <td class="py-2 text-right font-mono">$ {{ item.precioUnitario | number:'1.0-0' }}</td>
                              <td class="py-2 text-right font-mono font-semibold">$ {{ item.subtotal | number:'1.0-0' }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- 5. Tarjeta Resumen Financiero Dual (Tuulapp Bar) -->
          <div class="rounded-3xl bg-carbon text-white p-6 shadow-xl mb-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <p class="text-xs font-sans font-bold uppercase tracking-wider text-zinc-400">Total Cotizado (100%)</p>
                <p class="font-mono text-xl sm:text-2xl font-bold text-zinc-300">
                  $ {{ calculatedCotizado() | number:'1.0-0' }}
                </p>
                <p class="text-[11px] text-zinc-500 mt-1">Suma total de todos los trabajos sugeridos</p>
              </div>

              <div class="sm:text-right border-t sm:border-t-0 sm:border-l border-zinc-800 pt-4 sm:pt-0 sm:pl-6">
                <p class="text-xs font-sans font-bold uppercase tracking-wider text-volt">Monto Aprobado por Vos</p>
                <p class="font-mono text-2xl sm:text-3xl font-bold text-volt">
                  $ {{ calculatedAprobado() | number:'1.0-0' }}
                </p>
                <p class="text-[11px] text-zinc-400 mt-1">Monto final sujeto a tu confirmación</p>
              </div>
            </div>
          </div>

          <!-- 6. Canvas de Firma Digital Táctil -->
          <div class="rounded-3xl bg-white p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
            <h3 class="font-display text-sm font-bold uppercase tracking-wider text-carbon mb-2 flex items-center gap-2">
              <i class="bx bx-pen text-volt text-lg"></i>
              <span>Firma Digital de Conformidad</span>
            </h3>
            <p class="text-xs text-muted font-sans mb-4">
              Dibujá tu firma con el dedo en el recuadro blanco para autorizar las reparaciones seleccionadas.
            </p>

            <div class="relative w-full h-44 rounded-2xl bg-canvas border-2 border-dashed border-zinc-300 overflow-hidden touch-none mb-3">
              <canvas
                #signatureCanvas
                class="w-full h-full cursor-crosshair"
                (mousedown)="startDrawing($event)"
                (mousemove)="draw($event)"
                (mouseup)="stopDrawing()"
                (mouseleave)="stopDrawing()"
                (touchstart)="startTouch($event)"
                (touchmove)="touchDraw($event)"
                (touchend)="stopDrawing()"
              ></canvas>

              @if (!hasSignature()) {
                <div class="pointer-events-none absolute inset-0 flex items-center justify-center text-zinc-400 font-sans text-xs uppercase tracking-wider">
                  ✍️ Firme aquí con su dedo
                </div>
              }
            </div>

            <div class="flex items-center justify-between">
              <button
                type="button"
                (click)="clearSignature()"
                class="px-4 py-2 rounded-xl border border-border-subtle text-xs font-sans font-bold text-muted hover:text-carbon uppercase tracking-wider transition-colors"
              >
                Borrar Firma
              </button>

              <span class="text-[11px] text-muted font-sans">
                Firma vinculante · Mecánica Gordillo
              </span>
            </div>
          </div>

          <!-- 7. Botones de Acción Final -->
          <div class="flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              [disabled]="isConfirming() || !hasSignature()"
              (click)="confirmarOrden('SI')"
              class="w-full sm:flex-1 h-14 rounded-2xl bg-volt hover:bg-volt-hover text-carbon font-display text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg shadow-volt/30 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{{ isConfirming() ? 'ENVIANDO APROBACIÓN...' : '✓ SÍ, APRUEBO EL TRABAJO' }}</span>
            </button>

            <a
              [href]="whatsappConsultUrl()"
              target="_blank"
              class="w-full sm:w-auto h-14 px-8 rounded-2xl bg-canvas hover:bg-zinc-200 text-carbon font-sans text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors border border-border-subtle"
            >
              <i class="bx bxl-whatsapp text-xl text-emerald-600"></i>
              <span>NO, CONSULTAR CON MAXI</span>
            </a>
          </div>

          @if (showPdfModal() && pdfOrderPayload()) {
            <app-order-pdf-modal
              [order]="pdfOrderPayload()!"
              (close)="showPdfModal.set(false)"
            />
          }
        }
      </main>
    </div>
  `,
})
export class PublicOrderViewComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private ordersService = inject(OrdersService);

  canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('signatureCanvas');

  isLoading = signal(true);
  isConfirming = signal(false);
  showPdfModal = signal(false);
  errorMessage = signal<string | null>(null);
  orderData = signal<PublicOrderData | null>(null);
  localMotivos = signal<MotivoIngreso[]>([]);

  readonly pdfOrderPayload = computed(() => {
    const data = this.orderData();
    if (!data) return null;
    const token = data.orden.hashToken || this.route.snapshot.paramMap.get('hashToken') || '';
    return {
      codigoOrden: data.orden.codigoOrden,
      hashToken: token,
      createdAt: data.orden.fechaIngreso,
      totalCotizado: this.calculatedCotizado(),
      totalAprobado: this.calculatedAprobado(),
      kilometrajeIngreso: data.orden.kilometraje,
      nivelCombustible: data.orden.nivelCombustible,
      observacionesRecepcion: data.orden.observaciones,
      cliente: data.cliente,
      vehiculo: {
        marcaModelo: data.vehiculo.marcaModelo,
        anio: data.vehiculo.anio,
        patente: data.vehiculo.patente,
      },
      motivos: this.localMotivos().map((m) => ({
        id: m.id,
        titulo: m.titulo,
        estado: m.aprobado ? 'APROBADO' : 'PENDIENTE',
        items: m.items,
      })),
      firma: data.firma
        ? {
            trazoSvgUrl: data.firma.firmaUrl,
            firmadoEn: data.firma.fechaHora,
          }
        : null,
    };
  });

  hasSignature = signal(false);
  private ctx: CanvasRenderingContext2D | null = null;
  private isDrawing = false;

  readonly calculatedCotizado = computed(() => {
    return this.localMotivos().reduce((acc, m) => acc + m.subtotalMotivo, 0);
  });

  readonly calculatedAprobado = computed(() => {
    return this.localMotivos()
      .filter((m) => m.aprobado)
      .reduce((acc, m) => acc + m.subtotalMotivo, 0);
  });

  readonly todosAprobados = computed(() => {
    const m = this.localMotivos();
    return m.length > 0 && m.every((x) => x.aprobado);
  });

  readonly whatsappConsultUrl = computed(() => {
    const codigo = this.orderData()?.orden.codigoOrden || '';
    const text = encodeURIComponent(`Hola Maxi, tengo una duda sobre el presupuesto de la orden ${codigo}.`);
    return `https://wa.me/5493804556677?text=${text}`;
  });

  ngOnInit() {
    const hashToken = this.route.snapshot.paramMap.get('hashToken');
    if (!hashToken) {
      this.errorMessage.set('Token de orden inválido');
      this.isLoading.set(false);
      return;
    }

    this.ordersService.getPublicOrder(hashToken).subscribe({
      next: (data) => {
        this.orderData.set(data);
        this.localMotivos.set(data.motivos);
        this.isLoading.set(false);
        setTimeout(() => this.initCanvas(), 100);
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'No se pudo cargar la orden');
        this.isLoading.set(false);
      },
    });
  }

  toggleMotivo(id: string) {
    this.localMotivos.update((motivos) =>
      motivos.map((m) => (m.id === id ? { ...m, aprobado: !m.aprobado } : m))
    );
  }

  toggleAprobarTodo() {
    const current = this.todosAprobados();
    this.localMotivos.update((motivos) =>
      motivos.map((m) => ({ ...m, aprobado: !current }))
    );
  }

  // Métodos de firma táctil en Canvas
  private initCanvas() {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * (window.devicePixelRatio || 1);
    canvas.height = rect.height * (window.devicePixelRatio || 1);
    this.ctx = canvas.getContext('2d');
    if (this.ctx) {
      this.ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
      this.ctx.lineWidth = 2.5;
      this.ctx.lineCap = 'round';
      this.ctx.strokeStyle = '#111315';
    }
  }

  startDrawing(e: MouseEvent) {
    this.isDrawing = true;
    this.ctx?.beginPath();
    this.ctx?.moveTo(e.offsetX, e.offsetY);
  }

  draw(e: MouseEvent) {
    if (!this.isDrawing || !this.ctx) return;
    this.ctx.lineTo(e.offsetX, e.offsetY);
    this.ctx.stroke();
    this.hasSignature.set(true);
  }

  startTouch(e: TouchEvent) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = this.canvasRef()!.nativeElement.getBoundingClientRect();
    this.isDrawing = true;
    this.ctx?.beginPath();
    this.ctx?.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  touchDraw(e: TouchEvent) {
    e.preventDefault();
    if (!this.isDrawing || !this.ctx) return;
    const touch = e.touches[0];
    const rect = this.canvasRef()!.nativeElement.getBoundingClientRect();
    this.ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    this.ctx.stroke();
    this.hasSignature.set(true);
  }

  stopDrawing() {
    this.isDrawing = false;
  }

  clearSignature() {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || !this.ctx) return;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.hasSignature.set(false);
  }

  confirmarOrden(decision: 'SI' | 'NO') {
    const hashToken = this.route.snapshot.paramMap.get('hashToken');
    if (!hashToken) return;

    const canvas = this.canvasRef()?.nativeElement;
    const firmaBase64 = canvas ? canvas.toDataURL('image/png') : 'mock-signature';

    const aprobadosIds = this.localMotivos()
      .filter((m) => m.aprobado)
      .map((m) => m.id);

    this.isConfirming.set(true);

    this.ordersService
      .confirmPublicOrder(hashToken, {
        decision,
        motivosAprobadosIds: aprobadosIds,
        firmaBase64,
      })
      .subscribe({
        next: () => {
          this.isConfirming.set(false);
          alert('¡Gracias! Su decisión y firma han sido registradas en el taller de Mecánica Gordillo.');
          window.location.reload();
        },
        error: (err) => {
          this.isConfirming.set(false);
          alert(err.error?.message || 'Error al confirmar presupuesto');
        },
      });
  }
}
