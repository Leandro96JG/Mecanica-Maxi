import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { EstadoOrden } from '../../core/models/order.model';

interface TimelineStep {
  step: 1 | 2 | 3 | 4 | 5;
  label: string;
  shortLabel: string;
  icon: string;
}

const STEPS: readonly TimelineStep[] = [
  { step: 1, label: 'Ingreso', shortLabel: 'Ingreso', icon: 'bx-log-in-circle' },
  { step: 2, label: 'Presupuesto', shortLabel: 'Presup.', icon: 'bx-file' },
  { step: 3, label: 'Aprobado', shortLabel: 'Aprob.', icon: 'bx-pen' },
  { step: 4, label: 'Reparación', shortLabel: 'Taller', icon: 'bx-wrench' },
  { step: 5, label: 'Listo', shortLabel: 'Listo', icon: 'bx-check-double' },
];

export function mapEstadoToStep(estado: EstadoOrden): 1 | 2 | 3 | 4 | 5 {
  switch (estado) {
    case 'COTIZADO':
      return 2;
    case 'APROBADO':
      return 3;
    case 'EN_REPARACION':
      return 4;
    case 'LISTO':
    case 'ENTREGADO':
      return 5;
    case 'EN_TALLER':
    case 'CANCELADO':
    default:
      return 1;
  }
}

@Component({
  selector: 'app-order-status-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (estado() === 'CANCELADO') {
      <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-tech font-semibold uppercase tracking-wider text-rose-400 flex items-center gap-2">
        <i class="bx bx-x-circle text-base"></i>
        <span>Orden cancelada</span>
      </div>
    } @else {
      <div class="w-full" role="list" aria-label="Progreso del vehículo en el taller">
        <div class="grid grid-cols-5 gap-1.5 sm:gap-2">
          @for (s of steps; track s.step) {
            @let done = currentStep() > s.step || (estado() === 'ENTREGADO' && s.step === 5);
            @let active = currentStep() === s.step && estado() !== 'ENTREGADO';
            <div class="flex flex-col items-center text-center" role="listitem">
              <div class="relative flex w-full items-center justify-center">
                <div
                  class="h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center border text-sm sm:text-base transition-all"
                  [class]="
                    done
                      ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                      : active
                        ? 'bg-volt border-volt text-white shadow-[0_0_16px_rgba(239,26,45,0.45)]'
                        : 'bg-elevated border-border-subtle text-muted'
                  "
                >
                  <i class="bx" [class]="done ? 'bx-check' : s.icon"></i>
                </div>
              </div>
              <span
                class="mt-1.5 w-full px-0.5 truncate font-tech text-[9px] sm:text-[11px] font-bold uppercase tracking-tight sm:tracking-wider leading-tight"
                [class]="
                  done
                    ? 'text-emerald-500 dark:text-emerald-400'
                    : active
                      ? 'text-volt'
                      : 'text-muted'
                "
              >
                <span class="hidden sm:inline">{{ s.step === 5 && estado() === 'ENTREGADO' ? 'Entregado' : s.label }}</span>
                <span class="sm:hidden">{{ s.step === 5 && estado() === 'ENTREGADO' ? 'Entreg.' : s.shortLabel }}</span>
              </span>
            </div>
          }
        </div>
        <div class="mt-2.5 h-1.5 w-full rounded-full bg-elevated overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-500"
            [class]="estado() === 'ENTREGADO' || estado() === 'LISTO' ? 'bg-emerald-500' : 'bg-volt'"
            [style.width.%]="progressPercent()"
          ></div>
        </div>
      </div>
    }
  `,
})
export class OrderStatusTimelineComponent {
  readonly estado = input.required<EstadoOrden>();
  readonly pasoActual = input<1 | 2 | 3 | 4 | 5 | null>(null);

  protected readonly steps = STEPS;

  readonly currentStep = computed<1 | 2 | 3 | 4 | 5>(() => {
    return this.pasoActual() ?? mapEstadoToStep(this.estado());
  });

  readonly progressPercent = computed(() => {
    if (this.estado() === 'ENTREGADO') return 100;
    return (this.currentStep() / 5) * 100;
  });
}
