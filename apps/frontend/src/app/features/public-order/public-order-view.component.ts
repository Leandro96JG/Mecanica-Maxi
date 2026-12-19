import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  inject,
  signal,
  computed,
  effect,
  OnInit,
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrdersService, ConfirmPublicOrderResponse } from '../../core/services/orders.service';
import { ThemeService } from '../../core/services/theme.service';
import { PublicOrderData, MotivoIngreso } from '../../core/models/order.model';
import {
  evidenciaTipoBadgeClass,
  evidenciaTipoLabel,
} from '../../core/models/trabajo.models';
import { TALLER_INFO, whatsappLink } from '../../core/config/taller.config';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { OrderPdfModalComponent } from '../common/order-pdf-modal.component';
import { OrderStatusTimelineComponent } from '../common/order-status-timeline.component';
import { SkeletonCardComponent } from '../common/skeleton-card.component';

@Component({
  selector: 'app-public-order-view',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    BrandLogoComponent,
    OrderPdfModalComponent,
    OrderStatusTimelineComponent,
    SkeletonCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'closeLightbox()',
  },
  template: `
    <div class="min-h-screen bg-canvas text-primary selection:bg-volt selection:text-white pb-24">
      <!-- 1. Cabecera Oficial Taller -->
      <header class="w-full bg-surface/95 border-b border-border-subtle py-3.5 px-3 sm:px-6 shadow-sm sticky top-0 z-30 backdrop-blur-md transition-colors">
        <div class="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <app-brand-logo [compact]="true" [showSubtitle]="false" class="shrink-0" />
            <span class="hidden sm:inline-block px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[9px] text-zinc-600 dark:text-zinc-300 font-bold border border-border-subtle whitespace-nowrap">
              TU PRESUPUESTO
            </span>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <!-- Botón Toggle Modo Oscuro / Claro -->
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.isDark() ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
              [title]="themeService.isDark() ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
              class="h-9 w-9 rounded-xl bg-canvas hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer"
            >
              @if (themeService.isDark()) {
                <i class="bx bx-sun text-base text-amber-400"></i>
              } @else {
                <i class="bx bx-moon text-base text-zinc-600"></i>
              }
            </button>

            <a
              routerLink="/"
              class="h-9 px-2.5 sm:px-3 rounded-xl bg-elevated hover:bg-card border border-border-subtle text-[11px] sm:text-xs font-tech text-primary font-bold uppercase tracking-wider transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              <span class="hidden sm:inline">Ir al inicio</span>
              <span class="sm:hidden">Inicio</span>
              <i class="bx bx-up-arrow-alt rotate-45 text-volt text-sm"></i>
            </a>
          </div>
        </div>
      </header>

      <main class="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
        @if (isLoading()) {
          <app-skeleton-card variant="public-order" />
        } @else if (errorMessage()) {
          <div class="p-8 rounded-3xl bg-card border border-rose-500/30 text-center shadow-sm space-y-4">
            <i class="bx bx-error-circle text-4xl text-rose-500"></i>
            <div>
              <h2 class="font-display text-lg font-bold uppercase text-primary">Orden no encontrada</h2>
              <p class="text-xs text-muted mt-1">{{ errorMessage() }}</p>
            </div>
            <div class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a
                [href]="whatsappLinkLost()"
                target="_blank"
                rel="noopener"
                class="w-full sm:w-auto px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
              >
                <i class="bx bxl-whatsapp text-lg"></i>
                <span>Pedir link a Maxi</span>
              </a>
              <a
                routerLink="/"
                class="w-full sm:w-auto px-6 py-3 rounded-full bg-elevated hover:bg-surface border border-border-subtle text-primary text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
              >
                <i class="bx bx-radar text-volt text-base"></i>
                <span>Seguir por patente</span>
              </a>
            </div>
          </div>
        } @else if (orderData(); as data) {
          <!-- 2. Ficha del Vehículo & Titular (Bento Card) -->
          <div class="rounded-3xl bg-card p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
              <div>
                <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Orden de Trabajo</span>
                <h2 class="font-mono text-xl sm:text-2xl font-bold text-primary">
                  {{ formatOrderCode(data.orden.codigoOrden) }}
                </h2>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="showPdfModal.set(true)"
                  class="px-4 py-2 rounded-full bg-elevated text-primary hover:bg-surface border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  <i class="bx bx-printer text-volt text-sm"></i>
                  <span>Comprobante PDF</span>
                </button>

                @if (data.orden.estado === 'LISTO') {
                  <span class="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-tech flex items-center gap-1.5 border bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
                    <span class="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>LISTO PARA RETIRAR</span>
                  </span>
                } @else if (data.orden.estado === 'EN_REPARACION') {
                  <span class="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-tech flex items-center gap-1.5 border bg-sky-500/15 text-sky-400 border-sky-500/30">
                    <span class="h-2 w-2 rounded-full bg-sky-400 animate-pulse"></span>
                    <span>EN REPARACIÓN</span>
                  </span>
                } @else if (data.orden.estado === 'ENTREGADO') {
                  <span class="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-tech flex items-center gap-1.5 border bg-zinc-500/15 text-secondary border-border-subtle">
                    <span class="h-2 w-2 rounded-full bg-zinc-400"></span>
                    <span>ENTREGADO</span>
                  </span>
                } @else if (data.orden.estaAprobada) {
                  <span
                    class="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-tech flex items-center gap-1.5 border"
                    [class.bg-emerald-500/15]="esAprobacionTotal()"
                    [class.text-emerald-400]="esAprobacionTotal()"
                    [class.border-emerald-500/30]="esAprobacionTotal()"
                    [class.bg-amber-500/15]="!esAprobacionTotal()"
                    [class.text-amber-400]="!esAprobacionTotal()"
                    [class.border-amber-500/30]="!esAprobacionTotal()"
                  >
                    <span class="h-2 w-2 rounded-full" [class.bg-emerald-500]="esAprobacionTotal()" [class.bg-amber-500]="!esAprobacionTotal()"></span>
                    <span>{{ esAprobacionTotal() ? 'APROBADO COMPLETO' : ('APROBADO PARCIAL (' + aprobadosCount() + '/' + totalMotivosCount() + ')') }}</span>
                  </span>
                } @else {
                  <span class="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-tech flex items-center gap-1.5 bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    <span class="h-2 w-2 rounded-full bg-amber-500"></span>
                    <span>Pendiente de Aprobación</span>
                  </span>
                }
              </div>
            </div>

            <!-- Datos Técnicos -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 items-center">
              <div>
                <p class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Vehículo</p>
                <p class="font-display text-sm font-bold text-primary uppercase">{{ data.vehiculo.marcaModelo }}</p>
              </div>

              <div>
                <p class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted mb-1">Chapa Patente</p>
                <span class="plate-badge text-[10px]">{{ data.vehiculo.patente }}</span>
              </div>

              <div>
                <p class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Kilometraje</p>
                <p class="font-mono text-sm font-bold text-primary">{{ data.orden.kilometraje | number }} KM</p>
              </div>

              <div>
                <p class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Titular</p>
                <p class="font-tech text-sm font-bold text-primary uppercase">{{ data.cliente.nombre }}</p>
              </div>
            </div>

            <!-- Timeline de Progreso -->
            <div class="mt-5 pt-4 border-t border-border-subtle">
              <app-order-status-timeline [estado]="data.orden.estado" />
            </div>

            @if (data.orden.fechaEstimadaEntrega || data.orden.observaciones) {
              <div class="mt-4 pt-4 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                @if (data.orden.fechaEstimadaEntrega) {
                  <div class="rounded-2xl bg-elevated px-3.5 py-2.5 border border-border-subtle flex items-center gap-2.5">
                    <i class="bx bx-calendar text-volt text-lg shrink-0"></i>
                    <div>
                      <span class="block text-[10px] font-mono uppercase text-muted">Entrega estimada</span>
                      <span class="font-mono font-bold text-primary">{{ data.orden.fechaEstimadaEntrega | date:'dd/MM/yyyy' }}</span>
                    </div>
                  </div>
                }
                @if (data.orden.observaciones) {
                  <div class="rounded-2xl bg-elevated px-3.5 py-2.5 border border-border-subtle">
                    <span class="block text-[10px] font-mono uppercase text-muted mb-0.5">Observaciones de recepción</span>
                    <p class="text-secondary leading-relaxed">{{ data.orden.observaciones }}</p>
                  </div>
                }
              </div>
            }
          </div>

          <!-- 3. Galería de Evidencias de Recepción -->
          @if (data.evidencias && data.evidencias.length > 0) {
            <div class="rounded-3xl bg-card p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
              <div class="flex items-center justify-between gap-2 mb-3">
                <h3 class="font-display text-sm font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <i class="bx bx-camera text-volt text-lg"></i>
                  <span>Fotos y resultados del trabajo</span>
                </h3>
                <span class="text-[11px] font-mono text-muted">Tocá para ampliar</span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                @for (ev of data.evidencias; track ev.id; let idx = $index) {
                  <button
                    type="button"
                    (click)="openLightbox(idx)"
                    class="group text-left rounded-2xl overflow-hidden bg-elevated border border-border-subtle hover:border-volt/50 transition-all cursor-pointer"
                  >
                    <div class="relative overflow-hidden">
                      <img [src]="ev.url" [alt]="ev.descripcion || 'Evidencia del vehículo'" class="w-full h-36 object-cover transition-transform duration-300 group-hover:scale-105" />
                      <span
                        class="absolute left-2 top-2 px-2 py-0.5 rounded-full text-[9px] font-tech font-bold uppercase tracking-wider shadow"
                        [class]="evidenceBadgeClass(ev.tipo)"
                      >
                        {{ evidenceStageLabel(ev.tipo) }}
                      </span>
                      <span class="absolute right-2 bottom-2 h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center text-sm opacity-90">
                        <i class="bx bx-zoom-in"></i>
                      </span>
                    </div>
                    @if (ev.descripcion) {
                      <p class="p-2 text-[10px] text-muted font-sans line-clamp-1">{{ ev.descripcion }}</p>
                    }
                  </button>
                }
              </div>
            </div>
          }

          <!-- 4. Desglose de Motivos de Ingreso -->
          @if (localMotivos().length === 0 && !data.orden.estaAprobada) {
            <div class="rounded-3xl bg-card p-6 border border-border-subtle text-center space-y-3 mb-6">
              <div class="h-14 w-14 mx-auto rounded-2xl bg-volt/10 text-volt flex items-center justify-center text-3xl">
                <i class="bx bx-wrench"></i>
              </div>
              <h3 class="font-display text-base font-bold uppercase tracking-wider text-primary">
                Vehículo en revisión técnica
              </h3>
              <p class="text-sm text-secondary max-w-md mx-auto">
                Tu auto ya quedó registrado en Mecánica Gordillo. Estamos terminando de revisarlo para enviarte el presupuesto detallado por WhatsApp.
              </p>
              <a
                [href]="whatsappConsultUrl()"
                target="_blank"
                class="mt-2 inline-flex h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold items-center justify-center gap-2 transition-colors"
              >
                <i class="bx bxl-whatsapp text-xl"></i>
                <span>Consultar con Maxi</span>
              </a>
            </div>
          } @else {
          <div class="rounded-3xl bg-card p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-subtle">
              <div>
                <h3 class="font-display text-base font-bold uppercase tracking-wider text-primary">
                  {{ data.orden.estaAprobada ? 'Trabajos y presupuesto aprobado' : 'Presupuesto detallado' }}
                </h3>
                <p class="text-xs text-muted font-sans mt-0.5">
                  {{ data.orden.estaAprobada ? 'Detalle de los trabajos aprobados y los que decidiste no realizar' : 'Revisá cada trabajo y dejá incluidos los que quieras hacer' }}
                </p>
              </div>

              <!-- Selector Maestro (Solo en modo interactivo con más de un trabajo) -->
              @if (!data.orden.estaAprobada && localMotivos().length > 1) {
                <div class="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    (click)="setAllMotivos(true)"
                    [disabled]="todosAprobados()"
                    class="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-sans font-bold text-emerald-600 dark:text-emerald-400 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Incluir todos
                  </button>
                  <button
                    type="button"
                    (click)="setAllMotivos(false)"
                    [disabled]="!hasAtLeastOneApproved()"
                    class="px-3.5 py-2 rounded-xl border border-border-subtle hover:bg-elevated text-xs font-sans font-bold text-secondary hover:text-primary transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Quitar todos
                  </button>
                </div>
              }
            </div>

            <!-- Guía clara para el cliente -->
            @if (!data.orden.estaAprobada) {
              <div class="mt-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-primary">
                <i class="bx bx-info-circle text-sky-500 text-lg shrink-0 mt-0.5"></i>
                <p class="leading-relaxed">
                  @if (localMotivos().length > 1) {
                    Tenés <strong>{{ localMotivos().length }} trabajos presupuestados</strong>. Todos vienen incluidos — destildá solo el que no quieras hacer.
                  } @else {
                    Revisá el trabajo presupuestado abajo. Viene incluido por defecto — si estás de acuerdo, firmá al final para aprobarlo.
                  }
                </p>
              </div>
            }

            <div class="space-y-4 mt-4">
              @for (motivo of localMotivos(); track motivo.id; let i = $index) {
                <div
                  class="rounded-2xl p-4 sm:p-5 border transition-all"
                  [class]="
                    motivo.aprobado
                      ? 'bg-surface/60 border-emerald-500/35 shadow-sm'
                      : 'bg-elevated/40 border-border-subtle opacity-85'
                  "
                >
                  <!-- Cabecera del Motivo -->
                  <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div class="min-w-0 flex-1 space-y-1.5">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-elevated border border-border-subtle font-mono text-[10px] font-bold uppercase tracking-wider text-secondary">
                          Trabajo {{ i + 1 }} de {{ localMotivos().length }}
                        </span>
                        @if (data.orden.estaAprobada) {
                          <span
                            class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border whitespace-nowrap"
                            [class.bg-emerald-500/15]="motivo.aprobado"
                            [class.text-emerald-500]="motivo.aprobado"
                            [class.border-emerald-500/30]="motivo.aprobado"
                            [class.bg-rose-500/10]="!motivo.aprobado"
                            [class.text-rose-500]="!motivo.aprobado"
                            [class.border-rose-500/30]="!motivo.aprobado"
                          >
                            {{ motivo.aprobado ? '✓ Incluido' : '✕ No realizar' }}
                          </span>
                        }
                      </div>

                      <h4 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-primary">
                        {{ motivo.titulo }}
                      </h4>

                      @if (motivo.diagnostico) {
                        <p class="text-xs text-muted font-sans">{{ motivo.diagnostico }}</p>
                      }

                      @if (!data.orden.estaAprobada && !motivo.aprobado) {
                        <p class="text-xs font-semibold text-rose-500 dark:text-rose-400 flex items-center gap-1 pt-0.5">
                          <i class="bx bx-x-circle text-sm"></i>
                          <span>Este trabajo no se va a realizar</span>
                        </p>
                      }
                    </div>

                    <div class="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-border-subtle/60">
                      <div class="sm:text-right">
                        <span
                          class="font-mono text-base sm:text-lg font-bold whitespace-nowrap"
                          [class]="motivo.aprobado ? 'text-primary' : 'text-muted line-through'"
                        >
                          $ {{ motivo.subtotalMotivo | number:'1.0-0' }}
                        </span>
                        @if (data.orden.estaAprobada) {
                          <span
                            class="block text-[10px] font-bold uppercase tracking-wider"
                            [class.text-emerald-500]="motivo.aprobado"
                            [class.text-muted]="!motivo.aprobado"
                          >
                            {{ motivo.aprobado ? 'Aprobado' : 'No autorizado' }}
                          </span>
                        }
                      </div>

                      @if (!data.orden.estaAprobada) {
                        <button
                          type="button"
                          (click)="toggleMotivo(motivo.id)"
                          [attr.aria-pressed]="motivo.aprobado"
                          [attr.aria-label]="(motivo.aprobado ? 'Quitar trabajo ' : 'Incluir trabajo ') + motivo.titulo"
                          class="min-h-[44px] px-4 py-2 rounded-xl border font-tech text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                          [class]="
                            motivo.aprobado
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-sm'
                              : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/35'
                          "
                        >
                          <span>{{ motivo.aprobado ? '✓ Incluido' : '✕ No realizar' }}</span>
                        </button>
                      }
                    </div>
                  </div>

                  <!-- Ítems del Motivo -->
                  <div class="mt-3">
                    <div class="rounded-xl bg-elevated p-3 border border-border-subtle overflow-x-auto">
                      <table class="w-full text-left text-xs font-sans">
                        <thead>
                          <tr class="text-[10px] font-bold uppercase tracking-wider text-muted border-b border-border-subtle">
                            <th class="pb-1.5 pr-2">Concepto</th>
                            <th class="pb-1.5 px-2 text-center whitespace-nowrap">Cant.</th>
                            <th class="hidden sm:table-cell pb-1.5 px-2 text-right whitespace-nowrap">Unitario</th>
                            <th class="pb-1.5 pl-2 text-right whitespace-nowrap">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-border-subtle/50">
                          @for (item of motivo.items; track item.id) {
                            <tr>
                              <td class="py-2 pr-2 text-primary">
                                <span class="font-semibold">{{ item.descripcion }}</span>
                                <span class="text-[10px] text-muted block">
                                  {{ item.tipo === 'REPUESTO' ? 'Repuesto' : 'Mano de obra' }}
                                  <span class="sm:hidden"> · $ {{ item.precioUnitario | number:'1.0-0' }} c/u</span>
                                </span>
                              </td>
                              <td class="py-2 px-2 text-center font-mono whitespace-nowrap">{{ item.cantidad }}</td>
                              <td class="hidden sm:table-cell py-2 px-2 text-right font-mono whitespace-nowrap">$ {{ item.precioUnitario | number:'1.0-0' }}</td>
                              <td class="py-2 pl-2 text-right font-mono font-semibold whitespace-nowrap">$ {{ item.subtotal | number:'1.0-0' }}</td>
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

          <!-- 5. Tarjeta Resumen Financiero Dual -->
          <div class="rounded-3xl bg-card text-primary p-6 shadow-xl mb-6 border border-border-subtle tech-bracket">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <p class="text-xs font-tech font-bold uppercase tracking-wider text-muted">Total Cotizado (100%)</p>
                <p class="font-mono text-xl sm:text-2xl font-bold text-secondary mt-0.5">
                  $ {{ calculatedCotizado() | number:'1.0-0' }} ARS
                </p>
                <p class="text-[11px] text-muted mt-1">Suma total de todos los trabajos sugeridos</p>
              </div>

              <div class="sm:text-right border-t sm:border-t-0 sm:border-l border-border-subtle pt-4 sm:pt-0 sm:pl-6">
                <p class="text-xs font-tech font-bold uppercase tracking-wider text-volt">
                  {{ data.orden.estaAprobada ? 'Monto Total Autorizado' : 'Monto Aprobado por Vos' }}
                </p>
                <p class="font-mono text-2xl sm:text-3xl font-bold text-volt transition-all duration-300 mt-0.5">
                  $ {{ calculatedAprobado() | number:'1.0-0' }} ARS
                </p>
                <p class="text-[11px] text-muted mt-1">
                  {{ data.orden.estaAprobada ? 'Monto confirmado con tu firma' : 'Monto final sujeto a tu confirmación' }}
                </p>
              </div>
            </div>
          </div>

          <!-- 6. Comprobante y Firma de Conformidad -->
          @if (data.orden.estaAprobada) {
            <!-- Comprobante Confirmado -->
            <div class="rounded-3xl bg-card p-5 sm:p-6 border border-emerald-500/30 shadow-sm mb-6 tech-bracket">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle text-[10px] font-mono mb-4">
                <span class="text-emerald-500 font-bold uppercase tracking-wider flex items-center gap-2">
                  <i class="bx bx-shield-quarter text-lg"></i>
                  COMPROBANTE DE APROBACIÓN FIRMADO
                </span>
                <span class="px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
                  ✓ APROBACIÓN CONFIRMADA
                </span>
              </div>

              <p class="text-xs text-muted font-sans mb-4">
                Confirmaste los trabajos seleccionados con tu firma en Mecánica Gordillo.
              </p>

              <!-- Recuadro Blanco Papel Físico con la Firma Estampada -->
              <div class="relative w-full h-44 rounded-2xl bg-zinc-50 border-2 border-zinc-200 overflow-hidden flex flex-col items-center justify-between p-4 shadow-inner">
                <div class="pointer-events-none absolute inset-0 flex items-center justify-center opacity-5 select-none font-display font-black text-2xl sm:text-4xl text-zinc-900 uppercase tracking-widest -rotate-6">
                  MECÁNICA GORDILLO
                </div>

                <div class="z-10 flex-1 flex items-center justify-center w-full">
                  @if (data.firma?.firmaUrl) {
                    <img
                      [src]="data.firma!.firmaUrl"
                      alt="Firma del cliente"
                      class="max-h-28 object-contain"
                    />
                  } @else {
                    <span class="font-mono text-xs text-zinc-500 italic">Firma registrada en el taller</span>
                  }
                </div>

                <div class="z-10 w-full pt-2 border-t border-dashed border-zinc-300 flex justify-between items-center text-[9px] font-mono text-zinc-600">
                  <span>FIRMA DEL CLIENTE</span>
                  <span>{{ (data.firma?.fechaHora || data.orden.fechaIngreso) | date:'dd/MM/yyyy · HH:mm:ss' }}</span>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-muted">
                <span>Comprobante guardado · Orden {{ formatOrderCode(data.orden.codigoOrden) }}</span>
                <span>Mecánica Gordillo · La Rioja</span>
              </div>
            </div>

            <!-- 7. Botones de Acción (Modo Aprobado) -->
            <div class="flex flex-col sm:flex-row items-center gap-3">
              <!-- Botón Verde WhatsApp -->
              <a
                [href]="whatsappNotificationUrl()"
                target="_blank"
                class="hypercar-press w-full sm:flex-1 h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-tech text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <i class="bx bxl-whatsapp text-2xl"></i>
                <span>Avisar a Maxi por WhatsApp</span>
              </a>

              <!-- Botón Comprobante PDF -->
              <button
                type="button"
                (click)="showPdfModal.set(true)"
                class="w-full sm:w-auto h-14 px-8 rounded-2xl bg-elevated hover:bg-surface text-primary font-tech text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors border border-border-subtle cursor-pointer"
              >
                <i class="bx bx-printer text-xl text-volt"></i>
                <span>Descargar comprobante PDF</span>
              </button>
            </div>
          } @else {
            <!-- Resumen de elección antes de firmar -->
            <div class="rounded-3xl bg-card p-5 sm:p-6 border border-border-subtle shadow-sm mb-6">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle mb-3">
                <h3 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                  <i class="bx bx-list-check text-volt text-xl"></i>
                  <span>Resumen de tu elección</span>
                </h3>
                <span class="px-3 py-1 rounded-full bg-elevated border border-border-subtle font-mono text-xs font-bold text-primary">
                  Vas a aprobar {{ aprobadosCount() }} de {{ totalMotivosCount() }} {{ totalMotivosCount() === 1 ? 'trabajo' : 'trabajos' }}
                </span>
              </div>

              <ul class="divide-y divide-border-subtle/60">
                @for (motivo of localMotivos(); track motivo.id) {
                  <li class="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <div class="min-w-0 flex items-center gap-2">
                      <span
                        class="shrink-0 inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] sm:text-xs font-tech font-bold uppercase tracking-wider border"
                        [class]="
                          motivo.aprobado
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                        "
                      >
                        {{ motivo.aprobado ? '✓ Incluido' : '✕ No realizar' }}
                      </span>
                      <span
                        class="font-semibold truncate"
                        [class]="motivo.aprobado ? 'text-primary' : 'text-muted line-through'"
                      >
                        {{ motivo.titulo }}
                      </span>
                    </div>
                    <span
                      class="font-mono font-bold shrink-0"
                      [class]="motivo.aprobado ? 'text-primary' : 'text-muted line-through'"
                    >
                      $ {{ motivo.subtotalMotivo | number:'1.0-0' }}
                    </span>
                  </li>
                }
              </ul>
            </div>

            <!-- Alerta clara si el cliente dejó algún trabajo sin incluir -->
            @if (rejectedCount() > 0) {
              <div
                role="alert"
                class="rounded-2xl bg-amber-500/15 border-2 border-amber-500/45 p-4 sm:p-5 mb-6 flex items-start gap-3 text-amber-900 dark:text-amber-200"
              >
                <i class="bx bx-error text-amber-500 text-2xl shrink-0 mt-0.5"></i>
                <p class="text-xs sm:text-sm font-sans leading-relaxed">
                  <strong>Atención:</strong>
                  @if (rejectedCount() === 1) {
                    dejaste <strong>1 trabajo sin incluir</strong> y no se va a realizar. Si fue sin querer, podés volver a tildarlo arriba.
                  } @else {
                    dejaste <strong>{{ rejectedCount() }} trabajos sin incluir</strong> y no se van a realizar. Si fue sin querer, podés volver a tildarlos arriba.
                  }
                </p>
              </div>
            }

            <!-- Recuadro de Firma Activa (Modo Interactivo) -->
            <div class="rounded-3xl bg-card p-5 sm:p-6 border border-border-subtle shadow-sm mb-6 tech-bracket">
              <!-- Barra Superior -->
              <div class="flex items-center justify-between pb-3 border-b border-border-subtle text-[10px] font-mono mb-4">
                <span class="text-secondary font-bold uppercase tracking-wider flex items-center gap-2">
                  <i class="bx bx-pen text-volt text-base"></i>
                  TU FIRMA DE CONFORMIDAD
                </span>
                <span class="font-bold uppercase" [class]="hasSignature() ? 'text-emerald-500' : 'text-amber-500'">
                  {{ hasSignature() ? '✓ FIRMA LISTA' : '● FALTA TU FIRMA' }}
                </span>
              </div>

              <p class="text-xs text-muted font-sans mb-4">
                Dibujá tu firma con el dedo en el recuadro para confirmar los trabajos elegidos.
              </p>

              <!-- Recuadro Blanco Papel Físico para Trazado Fiel -->
              <div class="relative w-full h-48 rounded-2xl bg-zinc-50 border-2 border-dashed border-zinc-300 overflow-hidden touch-none mb-3 shadow-inner">
                <!-- Marca de Agua de Fondo -->
                <div class="pointer-events-none absolute inset-0 flex items-center justify-center opacity-5 select-none font-display font-black text-2xl sm:text-4xl text-zinc-900 uppercase tracking-widest -rotate-6">
                  MECÁNICA GORDILLO
                </div>

                <!-- Línea Punteada Guía de Firma -->
                <div class="pointer-events-none absolute bottom-8 inset-x-8 border-b border-dashed border-zinc-300 flex justify-between text-[9px] font-mono text-zinc-400 pb-1">
                  <span>FIRMA DEL CLIENTE / TITULAR</span>
                  <span>LA RIOJA</span>
                </div>

                <canvas
                  #signatureCanvas
                  class="relative z-10 w-full h-full cursor-crosshair touch-none select-none"
                  (pointerdown)="onPointerDown($event)"
                  (pointermove)="onPointerMove($event)"
                  (pointerup)="onPointerUp($event)"
                  (pointercancel)="onPointerUp($event)"
                ></canvas>

                @if (!hasSignature()) {
                  <div class="pointer-events-none absolute inset-0 flex items-center justify-center text-zinc-400 font-tech text-xs uppercase tracking-widest z-0">
                    ✍️ Firme aquí con su dedo
                  </div>
                }
              </div>

              <div class="flex items-center justify-between">
                <button
                  type="button"
                  (click)="clearSignature()"
                  class="px-4 py-2 rounded-xl border border-border-subtle text-xs font-tech font-bold text-muted hover:text-primary uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Borrar Firma
                </button>

                <span class="text-[11px] text-muted font-mono">
                  Comprobante de conformidad · Mecánica Gordillo
                </span>
              </div>
            </div>

            <!-- 7. Botones de Acción Final (Modo Interactivo) -->
            <div class="space-y-3">
              <div class="flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  [disabled]="isConfirming() || !hasSignature() || !hasAtLeastOneApproved()"
                  (click)="confirmarOrden('SI')"
                  class="hypercar-press w-full sm:flex-1 h-14 px-5 rounded-2xl bg-volt hover:bg-volt-hover text-white font-tech text-xs sm:text-sm font-bold uppercase tracking-wider shadow-volt-glow flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>{{ submitCtaLabel() }}</span>
                </button>

                <a
                  [href]="whatsappConsultUrl()"
                  target="_blank"
                  class="w-full sm:w-auto h-14 px-8 rounded-2xl bg-elevated hover:bg-surface text-primary font-tech text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors border border-border-subtle"
                >
                  <i class="bx bxl-whatsapp text-xl text-emerald-500"></i>
                  <span>NO, CONSULTAR CON MAXI</span>
                </a>
              </div>

              @if (!hasAtLeastOneApproved()) {
                <p class="text-xs text-amber-500 font-sans text-center">
                  ⚠️ Debés incluir al menos un trabajo para aprobar el presupuesto, o consultar con Maxi por WhatsApp.
                </p>
              } @else if (!hasSignature()) {
                <p class="text-xs text-muted font-sans text-center">
                  Dibujá tu firma arriba para habilitar el botón de confirmación.
                </p>
              }
              @if (confirmError()) {
                <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-center space-y-2">
                  <p class="text-xs text-rose-600 dark:text-rose-400 font-semibold font-sans">
                    {{ confirmError() }}
                  </p>
                  @if (confirmNeedsReload()) {
                    <button
                      type="button"
                      (click)="reloadPublicOrder()"
                      class="px-4 py-1.5 rounded-lg bg-volt hover:bg-volt-hover text-white font-tech text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Recargar presupuesto vigente
                    </button>
                  }
                </div>
              }
            </div>
          }
          }

          @if (showPdfModal() && pdfOrderPayload()) {
            <app-order-pdf-modal
              [order]="pdfOrderPayload()!"
              (close)="showPdfModal.set(false)"
            />
          }

          @if (lightboxIndex() !== null && activeLightboxPhoto(); as photo) {
            <div
              class="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4"
              (click)="closeLightbox()"
            >
              <div class="w-full max-w-4xl flex items-center justify-between gap-3 text-white mb-3" (click)="$event.stopPropagation()">
                <div class="flex items-center gap-2">
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[10px] font-tech font-bold uppercase tracking-wider"
                    [class]="evidenceBadgeClass(photo.tipo)"
                  >
                    {{ evidenceStageLabel(photo.tipo) }}
                  </span>
                  <span class="font-mono text-xs uppercase tracking-wider text-white/80">
                    Foto {{ lightboxIndex()! + 1 }} de {{ data.evidencias.length }}
                  </span>
                </div>
                <button
                  type="button"
                  (click)="closeLightbox()"
                  aria-label="Cerrar imagen"
                  class="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-xl cursor-pointer"
                >
                  <i class="bx bx-x"></i>
                </button>
              </div>

              <div class="relative max-w-4xl w-full flex items-center justify-center" (click)="$event.stopPropagation()">
                @if (data.evidencias.length > 1) {
                  <button
                    type="button"
                    (click)="prevPhoto(data.evidencias.length)"
                    aria-label="Foto anterior"
                    class="absolute left-2 sm:left-4 h-11 w-11 rounded-full bg-black/60 hover:bg-volt text-white flex items-center justify-center text-2xl transition-colors cursor-pointer"
                  >
                    <i class="bx bx-chevron-left"></i>
                  </button>
                }
                <img
                  [src]="photo.url"
                  [alt]="photo.descripcion || 'Evidencia del vehículo'"
                  class="max-h-[76vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
                />
                @if (data.evidencias.length > 1) {
                  <button
                    type="button"
                    (click)="nextPhoto(data.evidencias.length)"
                    aria-label="Foto siguiente"
                    class="absolute right-2 sm:right-4 h-11 w-11 rounded-full bg-black/60 hover:bg-volt text-white flex items-center justify-center text-2xl transition-colors cursor-pointer"
                  >
                    <i class="bx bx-chevron-right"></i>
                  </button>
                }
              </div>

              @if (photo.descripcion) {
                <p class="mt-3 text-sm text-white/85 font-sans text-center max-w-2xl" (click)="$event.stopPropagation()">
                  {{ photo.descripcion }}
                </p>
              }
            </div>
          }
        }
      </main>
    </div>
  `,
})
export class PublicOrderViewComponent implements OnInit {
  readonly themeService = inject(ThemeService);
  private route = inject(ActivatedRoute);
  private ordersService = inject(OrdersService);

  protected readonly evidenceStageLabel = evidenciaTipoLabel;
  protected readonly evidenceBadgeClass = evidenciaTipoBadgeClass;
  private destroyRef = inject(DestroyRef);

  canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('signatureCanvas');

  isLoading = signal(true);
  isConfirming = signal(false);
  showPdfModal = signal(false);
  lightboxIndex = signal<number | null>(null);
  errorMessage = signal<string | null>(null);
  confirmError = signal<string | null>(null);
  confirmNeedsReload = signal(false);
  orderData = signal<PublicOrderData | null>(null);
  localMotivos = signal<MotivoIngreso[]>([]);
  private canvasResizeObserver: ResizeObserver | null = null;
  private activePointerId: number | null = null;

  constructor() {
    effect(() => {
      const canvas = this.canvasRef()?.nativeElement;
      const data = this.orderData();
      if (canvas && data && !data.orden.estaAprobada) {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => this.initCanvas());
        } else {
          this.initCanvas();
        }
      }
    });
  }

  readonly activeLightboxPhoto = computed(() => {
    const idx = this.lightboxIndex();
    const list = this.orderData()?.evidencias ?? [];
    if (idx === null || idx < 0 || idx >= list.length) return null;
    return list[idx];
  });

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
        estado: m.aprobado ? 'APROBADO' : (data.orden.estaAprobada ? 'RECHAZADO' : 'PENDIENTE'),
        items: m.items,
      })),
      evidencias: data.evidencias,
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

  readonly hasAtLeastOneApproved = computed(() => {
    return this.localMotivos().some((m) => m.aprobado);
  });

  readonly aprobadosCount = computed(() => {
    return this.localMotivos().filter((m) => m.aprobado).length;
  });

  readonly approvedCount = this.aprobadosCount;

  readonly rejectedCount = computed(() => {
    return this.localMotivos().filter((m) => !m.aprobado).length;
  });

  readonly totalMotivosCount = computed(() => {
    return this.localMotivos().length;
  });

  readonly totalCount = this.totalMotivosCount;

  readonly submitCtaLabel = computed(() => {
    if (this.isConfirming()) {
      return 'ENVIANDO APROBACIÓN...';
    }
    const approved = this.aprobadosCount();
    const total = this.totalMotivosCount();
    if (approved === 0) {
      return 'SELECCIONÁ AL MENOS UN TRABAJO';
    }
    if (total === 1) {
      return '✓ Confirmar y aprobar este trabajo';
    }
    if (approved === total) {
      return `✓ Confirmar y aprobar los ${approved} trabajos`;
    }
    return `✓ Confirmar y aprobar ${approved} de ${total} trabajos`;
  });

  readonly esAprobacionTotal = computed(() => {
    return this.calculatedAprobado() >= this.calculatedCotizado() && this.totalMotivosCount() > 0;
  });

  private getTallerPhone(): string {
    return this.orderData()?.taller?.telefonoWhatsApp || TALLER_INFO.whatsapp;
  }

  whatsappLinkLost(): string {
    return whatsappLink('Hola Maxi, el enlace de mi presupuesto no carga. ¿Me lo podés reenviar?');
  }

  openLightbox(index: number): void {
    this.lightboxIndex.set(index);
  }

  closeLightbox(): void {
    this.lightboxIndex.set(null);
  }

  prevPhoto(total: number): void {
    const current = this.lightboxIndex();
    if (current === null || total <= 0) return;
    this.lightboxIndex.set((current - 1 + total) % total);
  }

  nextPhoto(total: number): void {
    const current = this.lightboxIndex();
    if (current === null || total <= 0) return;
    this.lightboxIndex.set((current + 1) % total);
  }

  readonly whatsappConsultUrl = computed(() => {
    const codigo = this.orderData()?.orden.codigoOrden || '';
    return whatsappLink(`Hola Maxi, tengo una duda sobre el presupuesto de la orden ${codigo}.`, this.getTallerPhone());
  });

  readonly whatsappNotificationUrl = computed(() => {
    const data = this.orderData();
    if (!data) return whatsappLink('Hola Maxi, consulto por mi orden.', this.getTallerPhone());
    const orden = data.orden;
    const veh = data.vehiculo;
    const codigo = this.formatOrderCode(orden.codigoOrden);
    const esTotal = this.esAprobacionTotal();
    const tipo = esTotal ? 'Aprobación Total' : 'Aprobación Parcial';
    const monto = new Intl.NumberFormat('es-AR').format(orden.totalAprobado || this.calculatedAprobado());
    return whatsappLink(
      `Hola Maxi, acabo de firmar y aprobar el presupuesto de mi ${veh.marcaModelo} ${veh.patente} (Orden ${codigo}) por $${monto} ARS (${tipo}). Ya quedó registrada mi firma.`,
      this.getTallerPhone(),
    );
  });

  ngOnInit() {
    this.loadPublicOrder();
  }

  reloadPublicOrder(): void {
    this.confirmError.set(null);
    this.confirmNeedsReload.set(false);
    this.hasSignature.set(false);
    this.isLoading.set(true);
    this.loadPublicOrder();
  }

  private loadPublicOrder(): void {
    const hashToken = this.route.snapshot.paramMap.get('hashToken');
    if (!hashToken) {
      this.errorMessage.set('El enlace de tu presupuesto no es válido.');
      this.isLoading.set(false);
      return;
    }

    this.ordersService.getPublicOrder(hashToken).subscribe({
      next: (data) => {
        this.orderData.set(data);
        const normalizedMotivos = data.orden.estaAprobada
          ? data.motivos
          : data.motivos.map((m) =>
              m.estado === 'PENDIENTE' ? { ...m, aprobado: true } : m,
            );
        this.localMotivos.set(normalizedMotivos);
        this.isLoading.set(false);
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        this.errorMessage.set(this.formatErrorMessage(err?.error?.message, 'No se pudo cargar la orden'));
        this.isLoading.set(false);
      },
    });
  }

  toggleMotivo(id: string) {
    if (this.orderData()?.orden.estaAprobada) return;
    this.localMotivos.update((motivos) =>
      motivos.map((m) => (m.id === id ? { ...m, aprobado: !m.aprobado } : m))
    );
  }

  setAllMotivos(aprobado: boolean) {
    if (this.orderData()?.orden.estaAprobada) return;
    this.localMotivos.update((motivos) =>
      motivos.map((m) => ({ ...m, aprobado }))
    );
  }

  toggleAprobarTodo() {
    if (this.orderData()?.orden.estaAprobada) return;
    this.setAllMotivos(!this.todosAprobados());
  }

  // Métodos de firma táctil en Canvas (con soporte ResizeObserver)
  private initCanvas() {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    this.resizeCanvasPreservingStroke(canvas);

    if (typeof ResizeObserver !== 'undefined' && !this.canvasResizeObserver) {
      this.canvasResizeObserver = new ResizeObserver(() => {
        const el = this.canvasRef()?.nativeElement;
        if (el) this.resizeCanvasPreservingStroke(el);
      });
      this.canvasResizeObserver.observe(canvas);
      this.destroyRef.onDestroy(() => {
        this.canvasResizeObserver?.disconnect();
      });
    }
  }

  private resizeCanvasPreservingStroke(canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width === targetW && canvas.height === targetH && this.ctx) return;

    let snapshot: HTMLCanvasElement | null = null;
    if (this.hasSignature() && canvas.width > 0 && canvas.height > 0) {
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext('2d')?.drawImage(canvas, 0, 0);
    }

    canvas.width = targetW;
    canvas.height = targetH;
    this.ctx = canvas.getContext('2d');
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.lineWidth = 2.5;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.strokeStyle = '#111315';
      if (snapshot) {
        this.ctx.drawImage(snapshot, 0, 0, rect.width, rect.height);
      }
    }
  }

  onPointerDown(e: PointerEvent): void {
    if (this.orderData()?.orden.estaAprobada) return;
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    if (!this.ctx) {
      this.initCanvas();
    }
    if (!this.ctx) return;

    this.activePointerId = e.pointerId;
    if (typeof canvas.setPointerCapture === 'function') {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar si el navegador no soporta captura para este puntero sintético
      }
    }

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    this.isDrawing = true;
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.ctx.lineTo(x + 0.01, y + 0.01);
    this.ctx.stroke();
    this.hasSignature.set(true);
  }

  onPointerMove(e: PointerEvent): void {
    if (!this.isDrawing || !this.ctx || this.orderData()?.orden.estaAprobada) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    this.ctx.lineTo(x, y);
    this.ctx.stroke();
    this.hasSignature.set(true);
  }

  onPointerUp(e: PointerEvent): void {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    const canvas = this.canvasRef()?.nativeElement;
    if (canvas && typeof canvas.releasePointerCapture === 'function') {
      try {
        if (canvas.hasPointerCapture?.(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignorar en entornos sin captura activa
      }
    }
    this.isDrawing = false;
    this.activePointerId = null;
  }

  clearSignature() {
    if (this.orderData()?.orden.estaAprobada) return;
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || !this.ctx) return;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.hasSignature.set(false);
  }

  private formatErrorMessage(raw: string | string[] | undefined, fallback: string): string {
    if (Array.isArray(raw)) {
      const joined = raw.filter(Boolean).join(' · ');
      return joined || fallback;
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim();
    }
    return fallback;
  }

  formatOrderCode(code: string | undefined): string {
    if (!code) return '';
    return code.startsWith('#') ? code : `#${code}`;
  }

  confirmarOrden(decision: 'SI' | 'NO') {
    const hashToken = this.route.snapshot.paramMap.get('hashToken');
    if (!hashToken) return;
    this.confirmError.set(null);
    this.confirmNeedsReload.set(false);

    const canvas = this.canvasRef()?.nativeElement;
    const firmaBase64 = canvas ? canvas.toDataURL('image/png') : '';

    if (!this.hasSignature() || !firmaBase64) {
      this.confirmError.set('Por favor, dibujá tu firma en el recuadro antes de confirmar.');
      return;
    }

    const aprobadosIds = this.localMotivos()
      .filter((m) => m.aprobado)
      .map((m) => m.id);

    if (decision === 'SI' && aprobadosIds.length === 0) {
      this.confirmError.set('Debés seleccionar al menos un trabajo para aprobar el presupuesto.');
      return;
    }

    this.isConfirming.set(true);

    this.ordersService
      .confirmPublicOrder(hashToken, {
        decision,
        motivosAprobadosIds: aprobadosIds,
        firmaBase64,
      })
      .subscribe({
        next: (res: ConfirmPublicOrderResponse) => {
          this.isConfirming.set(false);
          this.confirmError.set(null);

          // Actualizar estado reactivo sin recargar la página (Modo Inmutable)
          this.orderData.update((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              orden: {
                ...prev.orden,
                estado: (res.estado as PublicOrderData['orden']['estado']) || 'APROBADO',
                totalAprobado: res.totalAprobado,
                totalCotizado: res.totalCotizado,
                estaAprobada: !res.requiereRevision,
              },
              firma: res.requiereRevision
                ? prev.firma
                : {
                    fechaHora: res.fechaFirma || new Date().toISOString(),
                    firmaUrl: res.firmaUrl || firmaBase64,
                    ipOrigen: 'Registrada',
                  },
            };
          });

          // Actualizar motivos locales
          this.localMotivos.update((motivos) =>
            motivos.map((m) => ({
              ...m,
              aprobado: aprobadosIds.includes(m.id),
              estado: aprobadosIds.includes(m.id) ? 'APROBADO' : 'RECHAZADO',
            }))
          );

          // Scroll suave hacia arriba para contemplar el certificado
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: (err: { status?: number; error?: { message?: string | string[] } }) => {
          this.isConfirming.set(false);
          if (err?.status === 0) {
            this.confirmError.set('Sin conexión a internet. Verificá tu señal e intentá de nuevo.');
            return;
          }
          if (err?.status === 409) {
            this.confirmNeedsReload.set(true);
            this.confirmError.set(
              this.formatErrorMessage(
                err?.error?.message,
                'El presupuesto fue actualizado o ya está firmado. Recargá la página.',
              ),
            );
            return;
          }
          if ((err?.status ?? 0) >= 500) {
            this.confirmError.set(
              this.formatErrorMessage(
                err?.error?.message,
                'Ocurrió un problema al guardar tu firma. Intentá nuevamente en unos segundos.',
              ),
            );
            return;
          }
          this.confirmError.set(
            this.formatErrorMessage(
              err?.error?.message,
              'No pudimos confirmar el presupuesto. Revisá tu firma e intentá de nuevo.',
            ),
          );
        },
      });
  }
}
