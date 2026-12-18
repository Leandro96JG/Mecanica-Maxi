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
import { WorkshopService } from '../../core/services/workshop.service';
import { whatsappLink } from '../../core/config/taller.config';
import { TurnoItem } from '../../core/models/workshop.models';

@Component({
  selector: 'app-request-turno-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
      (click)="close.emit()"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="turno-modal-title"
        class="relative w-full max-w-lg bg-surface rounded-t-3xl sm:rounded-3xl shadow-2xl border border-border-subtle overflow-hidden flex flex-col max-h-[92dvh]"
        (click)="$event.stopPropagation()"
      >
        <header class="px-5 py-4 bg-carbon text-white flex items-center justify-between border-b border-border-dark">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow">
              <i class="bx bx-calendar-plus"></i>
            </div>
            <div>
              <h2 id="turno-modal-title" class="font-display text-sm sm:text-base font-bold uppercase tracking-wider">Solicitar turno online</h2>
              <p class="text-xs text-zinc-300">Coordinamos día y horario en Mecánica Gordillo</p>
            </div>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar"
            class="h-10 w-10 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <div class="p-5 overflow-y-auto space-y-4 text-primary">
          @if (createdTurno(); as turno) {
            <div class="py-4 text-center space-y-4">
              <div class="h-14 w-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-3xl border border-emerald-500/30">
                <i class="bx bx-check-circle"></i>
              </div>
              <div>
                <h3 class="font-tech text-xl font-bold uppercase text-primary">¡Solicitud recibida!</h3>
                <p class="text-sm text-secondary mt-1">
                  Reservamos tu pedido para el <strong>{{ turno.fechaTurno | date:'dd/MM/yyyy' }}</strong> ({{ turno.franjaHoraria }}).
                  Maxi te confirma por WhatsApp a la brevedad.
                </p>
              </div>
              <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
                <a
                  [href]="waConfirmUrl(turno)"
                  target="_blank"
                  rel="noopener"
                  class="flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-tech text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <i class="bx bxl-whatsapp text-xl"></i>
                  <span>Avisar por WhatsApp</span>
                </a>
                <button
                  type="button"
                  (click)="close.emit()"
                  class="h-12 px-6 rounded-xl bg-elevated border border-border-subtle text-primary font-tech text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Listo
                </button>
              </div>
            </div>
          } @else {
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Tu nombre *</label>
                <input
                  type="text"
                  [(ngModel)]="clienteNombre"
                  placeholder="Ej: Martín Gómez"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">WhatsApp *</label>
                <input
                  type="tel"
                  inputmode="tel"
                  [(ngModel)]="clienteTelefono"
                  placeholder="Ej: 3804556677"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Patente (opcional)</label>
                <input
                  type="text"
                  [(ngModel)]="patente"
                  placeholder="AA 123 BB"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono uppercase text-primary focus:outline-none focus:border-volt"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Vehículo (opcional)</label>
                <input
                  type="text"
                  [(ngModel)]="marcaModelo"
                  placeholder="Ej: Toyota Hilux 2021"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Fecha preferida *</label>
                <input
                  type="date"
                  [min]="minDate"
                  [(ngModel)]="fechaTurno"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono leading-none text-primary focus:outline-none focus:border-volt"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Franja horaria</label>
                <select
                  [(ngModel)]="franjaHoraria"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm leading-none text-primary focus:outline-none focus:border-volt"
                >
                  <option value="MAÑANA (08:30 a 13:00)">Mañana (08:30 a 13:00)</option>
                  <option value="TARDE (17:00 a 20:30)">Tarde (17:00 a 20:30)</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-secondary mb-1">¿Qué necesita tu vehículo? *</label>
              <textarea
                [(ngModel)]="motivoConsulta"
                rows="3"
                placeholder="Ej: Service 10.000 km, ruido en frenos delanteros, escaneo..."
                class="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
              ></textarea>
            </div>

            @if (errorMsg()) {
              <p class="text-xs text-rose-400 font-semibold flex items-center gap-1.5">
                <i class="bx bx-error-circle text-base"></i>{{ errorMsg() }}
              </p>
            }

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="close.emit()"
                class="h-12 px-5 rounded-xl bg-canvas border border-border-subtle text-xs font-tech font-bold uppercase text-secondary hover:text-primary cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                [disabled]="isSubmitting()"
                (click)="submit()"
                class="h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-tech font-bold uppercase tracking-wider shadow-volt-glow disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
              >
                @if (isSubmitting()) {
                  <i class="bx bx-loader-alt bx-spin text-lg"></i>
                  <span>Enviando...</span>
                } @else {
                  <i class="bx bx-send text-lg"></i>
                  <span>Enviar solicitud</span>
                }
              </button>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class RequestTurnoModalComponent implements OnInit {
  private readonly workshopService = inject(WorkshopService);
  initialMotivo = input<string>('');
  close = output<void>();

  readonly minDate = new Date().toISOString().slice(0, 10);

  clienteNombre = '';
  clienteTelefono = '';
  patente = '';
  marcaModelo = '';
  fechaTurno = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  franjaHoraria = 'MAÑANA (08:30 a 13:00)';
  motivoConsulta = '';

  ngOnInit(): void {
    const prefill = this.initialMotivo().trim();
    if (prefill && !this.motivoConsulta) {
      this.motivoConsulta = prefill;
    }
  }

  readonly isSubmitting = signal(false);
  readonly errorMsg = signal('');
  readonly createdTurno = signal<TurnoItem | null>(null);

  async submit(): Promise<void> {
    this.errorMsg.set('');
    if (!this.clienteNombre.trim() || this.clienteTelefono.trim().length < 6) {
      this.errorMsg.set('Completá tu nombre y un WhatsApp válido.');
      return;
    }
    if (!this.fechaTurno || !this.motivoConsulta.trim()) {
      this.errorMsg.set('Elegí la fecha y contanos qué necesita tu vehículo.');
      return;
    }

    this.isSubmitting.set(true);
    try {
      const res = await firstValueFrom(
        this.workshopService.requestPublicTurno({
          patente: this.patente.trim() || undefined,
          marcaModelo: this.marcaModelo.trim() || undefined,
          clienteNombre: this.clienteNombre.trim(),
          clienteTelefono: this.clienteTelefono.trim(),
          motivoConsulta: this.motivoConsulta.trim(),
          fechaTurno: this.fechaTurno,
          franjaHoraria: this.franjaHoraria,
        })
      );
      this.createdTurno.set(res);
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.errorMsg.set(msg || 'No pudimos registrar el turno. Podés escribirnos directo por WhatsApp.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  waConfirmUrl(turno: TurnoItem): string {
    return whatsappLink(
      `Hola Maxi! Acabo de pedir un turno online para el ${turno.fechaTurno.slice(0, 10)} (${turno.franjaHoraria})${turno.patente ? ` - Patente ${turno.patente}` : ''}. Motivo: ${turno.motivoConsulta}`
    );
  }
}
