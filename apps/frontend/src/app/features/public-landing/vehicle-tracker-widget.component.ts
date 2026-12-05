import { Component, ChangeDetectionStrategy, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { OrdersService } from '../../core/services/orders.service';
import { PublicVehicleTrackResponse } from '../../core/models/order.model';
import { formatStandardPlate, normalizePlateSearch } from '../../core/utils/plate-formatter';
import { whatsappLink } from '../../core/config/taller.config';
import { OrderStatusTimelineComponent } from '../common/order-status-timeline.component';
import { SkeletonCardComponent } from '../common/skeleton-card.component';

@Component({
  selector: 'app-vehicle-tracker-widget',
  standalone: true,
  imports: [CommonModule, OrderStatusTimelineComponent, SkeletonCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="w-full rounded-3xl border p-4 sm:p-5 text-left transition-all"
      [class]="
        surfaceMode() === 'hero'
          ? 'bg-carbon/80 backdrop-blur-xl border-white/15 text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]'
          : 'bg-card border-border-subtle text-primary shadow-cockpit-depth'
      "
    >
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2">
          <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-volt/20 text-volt">
            <i class="bx bx-radar text-base"></i>
          </span>
          <span class="font-tech text-xs font-bold uppercase tracking-widest" [class.text-white]="surfaceMode() === 'hero'">
            Seguimiento rápido por patente
          </span>
        </div>
        <span
          class="font-mono text-[10px] uppercase tracking-wider"
          [class]="surfaceMode() === 'hero' ? 'text-white/60' : 'text-muted'"
        >
          También podés pegar tu link
        </span>
      </div>

      <form (submit)="onSubmit($event)" class="flex flex-col sm:flex-row gap-2.5">
        <div class="relative flex-1">
          <i
            class="bx bx-car absolute left-4 top-1/2 -translate-y-1/2 text-lg"
            [class]="surfaceMode() === 'hero' ? 'text-white/50' : 'text-muted'"
          ></i>
          <input
            type="text"
            [value]="query()"
            (input)="onInput($event)"
            autocomplete="off"
            spellcheck="false"
            aria-label="Ingresá tu patente o link de presupuesto"
            placeholder="Ej: AA 123 BB, ABC 123 o link"
            class="h-12 sm:h-13 w-full rounded-2xl border pl-11 pr-4 font-mono text-sm uppercase tracking-wider transition-all focus:outline-none focus:ring-2 focus:ring-volt/40 focus:border-volt"
            [class]="
              surfaceMode() === 'hero'
                ? 'bg-white/10 border-white/20 text-white placeholder:text-white/45 placeholder:normal-case placeholder:tracking-normal'
                : 'bg-elevated border-border-subtle text-primary placeholder:text-muted placeholder:normal-case placeholder:tracking-normal'
            "
          />
        </div>

        <button
          type="submit"
          [disabled]="isSearching()"
          class="h-12 sm:h-13 px-6 rounded-2xl bg-volt hover:bg-volt-hover text-white font-tech text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all shadow-volt-glow disabled:opacity-60 cursor-pointer shrink-0"
        >
          @if (isSearching()) {
            <i class="bx bx-loader-alt bx-spin text-lg"></i>
            <span>Buscando</span>
          } @else {
            <i class="bx bx-search-alt text-lg"></i>
            <span>Consultar estado</span>
          }
        </button>
      </form>

      @if (errorMsg()) {
        <p class="mt-3 text-xs font-sans text-rose-400 flex items-center gap-1.5" role="alert">
          <i class="bx bx-error-circle text-sm shrink-0"></i>
          <span>{{ errorMsg() }}</span>
        </p>
      }

      @if (isSearching()) {
        <div class="mt-4">
          <app-skeleton-card variant="track-card" />
        </div>
      } @else if (trackResult(); as result) {
        <div class="mt-4 rounded-2xl border border-border-subtle bg-surface text-primary p-4 sm:p-5 space-y-4">
          @if (result.found && result.vehiculo && result.orden) {
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="plate-badge text-xs shrink-0">{{ result.vehiculo.patente }}</span>
                <div class="min-w-0">
                  <p class="font-display text-sm font-bold uppercase truncate text-primary">
                    {{ result.vehiculo.marcaModelo }}
                  </p>
                  <p class="font-mono text-[11px] text-muted">
                    Orden {{ result.orden.codigoOrden }} · Ingreso {{ result.orden.fechaIngreso | date:'dd/MM/yyyy' }}
                  </p>
                </div>
              </div>

              <span
                class="px-3 py-1 rounded-full font-tech text-[11px] font-bold uppercase tracking-wider border"
                [class]="
                  result.orden.estado === 'LISTO' || result.orden.estado === 'ENTREGADO'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : result.orden.estado === 'CANCELADO'
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : 'bg-volt/15 text-volt border-volt/30'
                "
              >
                {{ result.orden.etiquetaEstado }}
              </span>
            </div>

            <app-order-status-timeline
              [estado]="result.orden.estado"
              [pasoActual]="result.orden.pasoActual"
            />

            <p class="text-xs sm:text-sm text-secondary font-sans">
              {{ result.orden.mensajeCliente }}
            </p>

            @if (result.orden.fechaEstimadaEntrega && result.orden.estado !== 'ENTREGADO' && result.orden.estado !== 'CANCELADO') {
              <div class="flex items-center gap-2 text-xs font-mono text-muted">
                <i class="bx bx-calendar text-volt text-base"></i>
                <span>Entrega estimada: <strong class="text-primary">{{ result.orden.fechaEstimadaEntrega | date:'dd/MM/yyyy' }}</strong></span>
              </div>
            }

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
              @if (result.orden.requiereAprobacionCliente) {
                <span class="text-[11px] font-sans text-amber-400 flex items-center gap-1">
                  <i class="bx bx-bell text-sm"></i>
                  Si no encontrás el link para aprobar, pedilo por WhatsApp.
                </span>
              } @else {
                <span class="text-[11px] font-mono text-muted">
                  Actualizado {{ result.orden.ultimaActualizacion | date:'dd/MM HH:mm' }} hs
                </span>
              }

              <a
                [href]="buildWhatsAppTrackLink(result.vehiculo.patente, result.orden.codigoOrden)"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-tech font-bold uppercase tracking-wider text-white transition-colors"
              >
                <i class="bx bxl-whatsapp text-base"></i>
                <span>Consultar por WhatsApp</span>
              </a>
            </div>
          } @else {
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p class="font-tech text-sm font-bold uppercase text-primary">
                  No encontramos una orden activa para "{{ lastPlateQueried() }}"
                </p>
                <p class="text-xs text-muted mt-0.5">
                  Verificá que la patente esté bien escrita o escribinos por WhatsApp para confirmarte.
                </p>
              </div>
              <a
                [href]="buildWhatsAppNotFoundLink(lastPlateQueried())"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-tech font-bold uppercase tracking-wider text-white transition-colors shrink-0"
              >
                <i class="bx bxl-whatsapp text-base"></i>
                <span>Preguntar a Maxi</span>
              </a>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class VehicleTrackerWidgetComponent {
  private readonly ordersService = inject(OrdersService);
  private readonly router = inject(Router);

  readonly surfaceMode = input<'hero' | 'card'>('hero');

  readonly query = signal('');
  readonly isSearching = signal(false);
  readonly errorMsg = signal('');
  readonly lastPlateQueried = signal('');
  readonly trackResult = signal<PublicVehicleTrackResponse | null>(null);

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    if (this.errorMsg()) this.errorMsg.set('');
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.buscar();
  }

  buscar(): void {
    const raw = this.query().trim();
    this.errorMsg.set('');

    if (!raw) {
      this.errorMsg.set('Ingresá la patente de tu vehículo (ej. AA 123 BB) o pegá tu link.');
      return;
    }

    // 1. Detectar si pegó un link /orden/:hashToken o un token largo
    const urlMatch = raw.match(/orden\/([A-Za-z0-9_-]{6,})/);
    if (urlMatch) {
      this.router.navigate(['/orden', urlMatch[1]]);
      return;
    }

    if (/^[A-Za-z0-9_-]{16,}$/.test(raw) && !raw.toUpperCase().startsWith('SP-')) {
      this.router.navigate(['/orden', raw]);
      return;
    }

    // 2. Caso contrario, consultar seguimiento público por patente (Zero-Trust)
    const cleanPlate = normalizePlateSearch(raw);
    if (cleanPlate.length < 5 || cleanPlate.length > 14) {
      this.errorMsg.set('Formato de patente inválido. Probá con AA 123 BB o ABC 123.');
      return;
    }

    const displayPlate = formatStandardPlate(raw) || raw.toUpperCase();
    this.lastPlateQueried.set(displayPlate);
    this.isSearching.set(true);
    this.trackResult.set(null);

    this.ordersService.trackPublicByPatente(raw).subscribe({
      next: (res) => {
        this.trackResult.set(res);
        this.isSearching.set(false);
      },
      error: (err) => {
        this.isSearching.set(false);
        this.errorMsg.set(
          err?.error?.message || 'No pudimos consultar el estado en este momento. Intentá en unos segundos.',
        );
      },
    });
  }

  buildWhatsAppTrackLink(patente: string, codigoOrden: string): string {
    return whatsappLink(
      `Hola Maxi, consulto por mi vehículo ${patente} (Orden ${codigoOrden}) que vi en la web.`,
    );
  }

  buildWhatsAppNotFoundLink(patente: string): string {
    return whatsappLink(
      `Hola Maxi, busqué la patente ${patente} en la web y no me figura. ¿Me confirmás cómo está mi auto?`,
    );
  }
}
