import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { WorkshopService } from '../../core/services/workshop.service';
import { TeamUser } from '../../core/models/workshop.models';
import { AdminWorkspaceService } from './admin-workspace.service';
import { SkeletonCardComponent } from '../common/skeleton-card.component';

@Component({
  selector: 'app-admin-team-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-4">
      <div>
        <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-volt">Equipo del Taller</span>
        <h1 class="font-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-primary">Equipo y <span class="text-volt">Permisos</span></h1>
        <p class="text-xs sm:text-sm text-muted">Mecánicos y administradores con acceso al panel del taller.</p>
      </div>

      <div class="rounded-2xl bg-card border border-border-subtle p-4 space-y-3">
        <h2 class="text-sm font-bold text-primary">Agregar integrante al equipo</h2>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            [(ngModel)]="nombre"
            placeholder="Nombre completo *"
            aria-label="Nombre completo"
            class="sm:col-span-3 h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary"
          />
          <input
            type="email"
            [(ngModel)]="email"
            placeholder="Email de ingreso *"
            aria-label="Email de ingreso"
            class="sm:col-span-4 h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary"
          />
          <input
            type="password"
            [(ngModel)]="password"
            placeholder="Clave (mín 6) *"
            aria-label="Contraseña inicial"
            class="sm:col-span-2 h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary"
          />
          <select
            [(ngModel)]="rol"
            aria-label="Permiso del integrante"
            class="sm:col-span-2 h-11 px-2.5 rounded-xl bg-canvas border border-border-subtle text-xs font-semibold text-primary"
          >
            <option value="MECANICO">Mecánico</option>
            <option value="ADMIN">Administrador</option>
          </select>
          <button
            type="button"
            [disabled]="!nombre.trim() || !email.trim() || password.length < 6 || isSaving()"
            (click)="createUser()"
            class="sm:col-span-1 h-11 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <div class="space-y-2.5">
          <app-skeleton-card variant="list-row" [count]="3" />
        </div>
      } @else if (loadError()) {
        <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
          <span>{{ loadError() }}</span>
          <button type="button" (click)="loadUsers()" class="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer">
            Reintentar
          </button>
        </div>
      } @else {
        <div class="rounded-2xl bg-card border border-border-subtle divide-y divide-border-subtle">
          @for (u of users(); track u.id) {
            <div class="p-4 flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-sm text-primary">{{ u.nombre }}</span>
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-mono font-bold"
                    [class]="u.rol === 'ADMIN' ? 'bg-volt/15 text-volt' : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'"
                  >
                    {{ u.rol === 'ADMIN' ? 'Administrador' : 'Mecánico' }}
                  </span>
                  @if (!u.activo) {
                    <span class="px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-bold">INACTIVO</span>
                  }
                </div>
                <p class="text-xs text-muted font-mono mt-0.5">{{ u.email }}</p>
              </div>
              <button
                type="button"
                (click)="toggleActive(u)"
                class="h-10 px-3.5 rounded-xl border border-border-subtle bg-elevated text-xs font-semibold text-primary cursor-pointer"
              >
                {{ u.activo ? 'Desactivar' : 'Reactivar' }}
              </button>
            </div>
          } @empty {
            <div class="p-6 text-center text-sm text-muted">No hay usuarios cargados en el equipo.</div>
          }
        </div>
      }
    </section>
  `,
})
export class AdminTeamTabComponent implements OnInit {
  private readonly workshopService = inject(WorkshopService);
  private readonly ws = inject(AdminWorkspaceService);

  readonly users = signal<TeamUser[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal('');
  readonly isSaving = signal(false);

  nombre = '';
  email = '';
  password = '';
  rol: 'ADMIN' | 'MECANICO' = 'MECANICO';

  ngOnInit(): void {
    void this.loadUsers();
  }

  async loadUsers(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set('');
    try {
      const list = await firstValueFrom(this.workshopService.listTeamUsers());
      this.users.set(list || []);
    } catch {
      this.loadError.set('Solo administradores pueden ver y gestionar el equipo.');
      this.ws.showToast('Solo administradores pueden ver el equipo');
    } finally {
      this.isLoading.set(false);
    }
  }

  async createUser(): Promise<void> {
    this.isSaving.set(true);
    try {
      const created = await firstValueFrom(
        this.workshopService.createTeamUser({
          nombre: this.nombre.trim(),
          email: this.email.trim(),
          password: this.password,
          rol: this.rol,
        })
      );
      this.users.update((list) => [created, ...list]);
      this.nombre = '';
      this.email = '';
      this.password = '';
      void this.ws.loadMechanics();
      this.ws.showToast('Usuario creado');
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.ws.showToast(msg || 'No se pudo crear el usuario');
    } finally {
      this.isSaving.set(false);
    }
  }

  async toggleActive(u: TeamUser): Promise<void> {
    try {
      const updated = await firstValueFrom(
        this.workshopService.updateTeamUser(u.id, { activo: !u.activo })
      );
      this.users.update((list) => list.map((x) => (x.id === u.id ? updated : x)));
      void this.ws.loadMechanics();
      this.ws.showToast(updated.activo ? 'Usuario activado' : 'Usuario desactivado');
    } catch {
      this.ws.showToast('No se pudo actualizar el usuario');
    }
  }
}
