import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { WorkshopService } from '../../core/services/workshop.service';
import { EstadoTurno, TurnoItem } from '../../core/models/workshop.models';
import { AdminWorkspaceService } from './admin-workspace.service';
import { SkeletonCardComponent } from '../common/skeleton-card.component';

type TurnoFilter = 'ALL' | EstadoTurno;

@Component({
  selector: 'app-admin-turnos-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-primary">Agenda de Turnos</h1>
          <p class="text-sm text-muted">Solicitudes online de clientes y reservas del taller.</p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="loadTurnos()"
            aria-label="Actualizar turnos"
            class="h-11 w-11 rounded-xl bg-card hover:bg-elevated border border-border-subtle flex items-center justify-center text-secondary cursor-pointer"
          >
            <i class="bx bx-refresh text-xl" [class.bx-spin]="isLoading()"></i>
          </button>
          <button
            type="button"
            (click)="showCreateModal.set(true)"
            class="h-11 px-4 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-volt-glow cursor-pointer"
          >
            <i class="bx bx-plus text-lg"></i>
            <span>Agendar turno</span>
          </button>
        </div>
      </div>

      <!-- Filtros -->
      <div class="flex flex-wrap gap-1.5 sm:gap-2">
        @for (f of filters; track f.id) {
          <button
            type="button"
            (click)="activeFilter.set(f.id)"
            class="h-9 sm:h-10 px-3.5 sm:px-4 rounded-full text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer"
            [class.bg-volt]="activeFilter() === f.id"
            [class.text-white]="activeFilter() === f.id"
            [class.border-volt]="activeFilter() === f.id"
            [class.bg-card]="activeFilter() !== f.id"
            [class.text-secondary]="activeFilter() !== f.id"
            [class.border-border-subtle]="activeFilter() !== f.id"
          >
            {{ f.label }}
          </button>
        }
      </div>

      @if (isLoading() && turnos().length === 0) {
        <div class="space-y-3">
          <app-skeleton-card variant="list-row" [count]="4" />
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (t of filteredTurnos(); track t.id) {
            <article class="rounded-2xl bg-card border border-border-subtle p-4 flex flex-col gap-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="font-mono text-xs font-bold text-volt">
                    {{ t.fechaTurno | date:'dd/MM/yyyy' }} · {{ t.franjaHoraria }}
                  </span>
                  <h2 class="text-base font-bold text-primary mt-0.5">{{ t.clienteNombre }}</h2>
                  <p class="text-xs font-mono text-secondary">{{ t.clienteTelefono }}</p>
                </div>
                <span
                  class="px-2.5 py-1 rounded-full text-[11px] font-bold border uppercase"
                  [class]="badgeClass(t.estado)"
                >
                  {{ t.estado }}
                </span>
              </div>

              @if (t.patente || t.marcaModelo) {
                <div class="flex items-center gap-2 text-xs">
                  @if (t.patente) {
                    <span class="plate-badge text-[10px]">{{ t.patente }}</span>
                  }
                  @if (t.marcaModelo) {
                    <span class="font-semibold text-primary">{{ t.marcaModelo }}</span>
                  }
                </div>
              }

              <p class="text-xs sm:text-sm text-secondary bg-elevated rounded-xl p-3 border border-border-subtle">
                {{ t.motivoConsulta }}
              </p>

              <div class="flex flex-wrap items-center gap-2 pt-1">
                @if (t.estado === 'PENDIENTE') {
                  <button
                    type="button"
                    (click)="setEstado(t.id, 'CONFIRMADO')"
                    class="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirmar
                  </button>
                }
                @if (t.estado === 'PENDIENTE' || t.estado === 'CONFIRMADO') {
                  <button
                    type="button"
                    (click)="convertToOrder(t)"
                    class="h-10 px-3.5 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-bold cursor-pointer"
                  >
                    + Ingresar al taller
                  </button>
                  <button
                    type="button"
                    (click)="setEstado(t.id, 'CANCELADO')"
                    class="h-10 px-3 rounded-xl bg-elevated text-amber-500 border border-border-subtle text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                }
                <a
                  [href]="waUrl(t)"
                  target="_blank"
                  rel="noopener"
                  class="h-10 px-3 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs font-semibold text-primary inline-flex items-center gap-1"
                >
                  <i class="bx bxl-whatsapp text-emerald-500 text-base"></i>
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  (click)="deleteTurno(t.id)"
                  aria-label="Eliminar turno"
                  class="h-10 w-10 ml-auto rounded-xl text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                >
                  <i class="bx bx-trash text-lg"></i>
                </button>
              </div>
            </article>
          } @empty {
            <div class="md:col-span-2 rounded-2xl bg-card border border-dashed border-border-subtle p-8 text-center text-sm text-muted">
              No hay turnos en esta vista.
            </div>
          }
        </div>
      }

      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div class="fade-up w-full max-w-md bg-surface rounded-2xl p-5 border border-border-subtle space-y-3">
            <h3 class="text-lg font-bold text-primary">Nuevo turno</h3>
            <input
              type="text"
              [(ngModel)]="newNombre"
              placeholder="Nombre del cliente *"
              class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary"
            />
            <input
              type="tel"
              [(ngModel)]="newTelefono"
              placeholder="WhatsApp *"
              class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary"
            />
            <div class="grid grid-cols-2 gap-2">
              <input
                type="text"
                [(ngModel)]="newPatente"
                placeholder="Patente"
                class="h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono uppercase text-primary"
              />
              <input
                type="date"
                [(ngModel)]="newFecha"
                class="h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary"
              />
            </div>
            <input
              type="text"
              [(ngModel)]="newVehiculo"
              placeholder="Marca y modelo"
              class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary"
            />
            <textarea
              [(ngModel)]="newMotivo"
              rows="2"
              placeholder="Motivo de la visita *"
              class="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary"
            ></textarea>
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                (click)="showCreateModal.set(false)"
                class="h-11 rounded-xl bg-canvas border border-border-subtle text-sm font-semibold text-secondary cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="createTurno()"
                [disabled]="!newNombre.trim() || !newTelefono.trim() || !newMotivo.trim()"
                class="h-11 rounded-xl bg-volt text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class AdminTurnosTabComponent implements OnInit {
  private readonly workshopService = inject(WorkshopService);
  readonly ws = inject(AdminWorkspaceService);

  readonly filters: ReadonlyArray<{ id: TurnoFilter; label: string }> = [
    { id: 'ALL', label: 'Todos' },
    { id: 'PENDIENTE', label: 'Pendientes' },
    { id: 'CONFIRMADO', label: 'Confirmados' },
    { id: 'INGRESADO', label: 'Ingresados' },
    { id: 'CANCELADO', label: 'Cancelados' },
  ];

  readonly activeFilter = signal<TurnoFilter>('ALL');
  readonly turnos = signal<TurnoItem[]>([]);
  readonly isLoading = signal(false);
  readonly showCreateModal = signal(false);

  newNombre = '';
  newTelefono = '';
  newPatente = '';
  newVehiculo = '';
  newFecha = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  newMotivo = '';

  readonly filteredTurnos = computed(() => {
    const f = this.activeFilter();
    const list = this.turnos();
    return f === 'ALL' ? list : list.filter((t) => t.estado === f);
  });

  ngOnInit(): void {
    void this.loadTurnos();
  }

  async loadTurnos(): Promise<void> {
    this.isLoading.set(true);
    try {
      const list = await firstValueFrom(this.workshopService.listTurnos());
      this.turnos.set(list || []);
    } catch {
      this.ws.showToast('No se pudieron cargar los turnos');
    } finally {
      this.isLoading.set(false);
    }
  }

  async setEstado(id: string, estado: EstadoTurno): Promise<void> {
    try {
      const updated = await firstValueFrom(this.workshopService.updateTurno(id, { estado }));
      this.turnos.update((list) => list.map((t) => (t.id === id ? updated : t)));
      this.ws.showToast('Turno actualizado');
    } catch {
      this.ws.showToast('No se pudo actualizar el turno');
    }
  }

  convertToOrder(t: TurnoItem): void {
    this.ws.openNewOrderModal({
      patente: t.patente || undefined,
      marcaModelo: t.marcaModelo || undefined,
      clienteNombre: t.clienteNombre,
      clienteTelefono: t.clienteTelefono,
      observaciones: t.motivoConsulta,
      turnoId: t.id,
    });
  }

  async createTurno(): Promise<void> {
    try {
      const created = await firstValueFrom(
        this.workshopService.createTurno({
          clienteNombre: this.newNombre.trim(),
          clienteTelefono: this.newTelefono.trim(),
          patente: this.newPatente.trim() || undefined,
          marcaModelo: this.newVehiculo.trim() || undefined,
          fechaTurno: this.newFecha,
          franjaHoraria: 'MAÑANA (08:30 a 13:00)',
          motivoConsulta: this.newMotivo.trim(),
        })
      );
      this.turnos.update((list) => [created, ...list]);
      this.showCreateModal.set(false);
      this.newNombre = '';
      this.newTelefono = '';
      this.newPatente = '';
      this.newVehiculo = '';
      this.newMotivo = '';
      this.ws.showToast('Turno agendado');
    } catch {
      this.ws.showToast('No se pudo crear el turno');
    }
  }

  async deleteTurno(id: string): Promise<void> {
    try {
      await firstValueFrom(this.workshopService.deleteTurno(id));
      this.turnos.update((list) => list.filter((t) => t.id !== id));
      this.ws.showToast('Turno eliminado');
    } catch {
      this.ws.showToast('No se pudo eliminar');
    }
  }

  waUrl(t: TurnoItem): string {
    const digits = t.clienteTelefono.replace(/\D/g, '').replace(/^0+/, '');
    const phone = digits ? (digits.startsWith('54') ? digits : `549${digits}`) : '';
    const msg = `Hola ${t.clienteNombre}! Te escribimos de Mecánica Gordillo por tu turno del ${t.fechaTurno.slice(0, 10)} (${t.franjaHoraria}).`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  badgeClass(estado: EstadoTurno): string {
    switch (estado) {
      case 'CONFIRMADO':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'INGRESADO':
        return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
      case 'CANCELADO':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'PENDIENTE':
      default:
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
  }
}
