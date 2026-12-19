import { Component, ChangeDetectionStrategy, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, firstValueFrom, switchMap, tap, catchError, of } from 'rxjs';
import { FicheroService } from '../../core/services/fichero.service';
import { WorkshopService } from '../../core/services/workshop.service';
import { AuthService } from '../../core/services/auth.service';
import {
  CatalogoServicioItem,
  ClientSummary,
  FicheroVehiculoItem,
  VehicleFichaDetail,
} from '../../core/models/workshop.models';
import { TipoItem } from '../../core/models/order.model';
import { AdminWorkspaceService } from './admin-workspace.service';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { AppModalShellComponent } from '../common/modal-shell.component';
import { ConfirmDialogComponent } from '../common/confirm-dialog.component';

type FicheroSubTab = 'vehiculos' | 'clientes' | 'catalogo';

@Component({
  selector: 'app-admin-fichero-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    SkeletonCardComponent,
    AppModalShellComponent,
    ConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-volt">Archivo del Taller</span>
          <h1 class="font-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-primary">Fichero &amp; <span class="text-volt">Catálogo</span></h1>
          <p class="text-xs sm:text-sm text-muted">Vehículos, clientes frecuentes y precios base del taller.</p>
        </div>

        <div class="inline-flex rounded-full bg-card border border-border-subtle p-1">
          <button
            type="button"
            (click)="subTab.set('vehiculos')"
            class="px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer"
            [class.bg-volt]="subTab() === 'vehiculos'"
            [class.text-white]="subTab() === 'vehiculos'"
            [class.text-secondary]="subTab() !== 'vehiculos'"
          >
            Vehículos
          </button>
          <button
            type="button"
            (click)="subTab.set('clientes'); loadClients()"
            class="px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer"
            [class.bg-volt]="subTab() === 'clientes'"
            [class.text-white]="subTab() === 'clientes'"
            [class.text-secondary]="subTab() !== 'clientes'"
          >
            Clientes
          </button>
          <button
            type="button"
            (click)="subTab.set('catalogo'); loadCatalogo()"
            class="px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer"
            [class.bg-volt]="subTab() === 'catalogo'"
            [class.text-white]="subTab() === 'catalogo'"
            [class.text-secondary]="subTab() !== 'catalogo'"
          >
            Catálogo
          </button>
        </div>
      </div>

      <!-- ===================== SUBTAB VEHÍCULOS ===================== -->
      @if (subTab() === 'vehiculos') {
        <div class="flex items-center gap-2">
          <input
            type="text"
            [(ngModel)]="ficheroSearchInput"
            (keyup.enter)="onFicheroSearch()"
            placeholder="Patente (AA 123 BB o ABC 123), marca o modelo"
            class="flex-1 min-w-0 h-12 px-4 rounded-xl bg-card border border-border-subtle text-sm font-mono font-bold text-primary uppercase placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:text-muted focus:outline-none focus:border-volt"
          />
          <button
            type="button"
            (click)="onFicheroSearch()"
            aria-label="Buscar"
            class="h-12 w-12 shrink-0 rounded-xl bg-volt hover:bg-volt-hover text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <i class="bx bx-search text-2xl"></i>
          </button>
        </div>

        @if (ficheroError()) {
          <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
            <span>{{ ficheroError() }}</span>
            <button type="button" (click)="onFicheroSearch()" class="font-bold underline cursor-pointer">Reintentar</button>
          </div>
        }

        @if (selectedVehicleDetail(); as vDetail) {
          <div class="fade-up rounded-2xl bg-card border border-border-subtle p-4 space-y-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 space-y-1">
                <span class="plate-badge text-xs">{{ vDetail.patente || 'SIN PATENTE' }}</span>
                <p class="text-lg font-bold text-primary truncate">
                  {{ vDetail.marca }} {{ vDetail.modelo }} @if (vDetail.anio) { ({{ vDetail.anio }}) }
                </p>
              </div>
              <button
                type="button"
                (click)="selectedVehicleDetail.set(null)"
                aria-label="Cerrar ficha"
                class="h-11 w-11 shrink-0 rounded-xl bg-elevated text-secondary hover:text-primary flex items-center justify-center transition-colors cursor-pointer"
              >
                <i class="bx bx-x text-2xl"></i>
              </button>
            </div>

            <div class="rounded-xl bg-elevated border border-border-subtle p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="min-w-0">
                <span class="text-xs text-muted block">Dueño actual</span>
                <p class="text-base font-semibold text-primary truncate">
                  {{ vDetail.titularActual?.nombre || vDetail.titulares?.[0]?.cliente?.nombre || 'Sin dueño cargado' }}
                </p>
                <p class="text-sm text-secondary font-mono">
                  {{ vDetail.titularActual?.telefono || vDetail.titulares?.[0]?.cliente?.telefono || '-' }}
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="newOrderForVehicle(vDetail)"
                  class="h-11 px-4 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-volt-glow cursor-pointer"
                >
                  <i class="bx bx-plus text-lg"></i>
                  <span>Nuevo ingreso</span>
                </button>
                <button
                  type="button"
                  (click)="openEditDetailsFromFicha(vDetail)"
                  class="h-11 px-4 rounded-xl bg-card hover:bg-canvas border border-border-subtle text-sm font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <i class="bx bx-edit-alt text-lg text-volt"></i>
                  <span>Editar datos</span>
                </button>
                <button
                  type="button"
                  (click)="openTransferModal()"
                  class="h-11 px-4 rounded-xl bg-card hover:bg-canvas border border-border-subtle text-sm font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <i class="bx bx-transfer-alt text-lg"></i>
                  <span>Cambiar dueño</span>
                </button>
                @if (authService.isAdmin()) {
                  <button
                    type="button"
                    (click)="requestDeleteVehicleFromDetail(vDetail)"
                    class="h-11 px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <i class="bx bx-trash text-lg"></i>
                    <span>Eliminar</span>
                  </button>
                }
              </div>
            </div>

            <div>
              <h3 class="text-sm font-bold text-primary mb-2">Visitas al taller ({{ vDetail.ordenes?.length || 0 }})</h3>
              <div class="divide-y divide-border-subtle rounded-xl border border-border-subtle overflow-hidden">
                @for (ord of vDetail.ordenes || []; track ord.id) {
                  <div class="p-3 bg-card flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-primary">
                        {{ ord.fechaIngreso | date:'dd/MM/yyyy' }}
                        @if (ord.codigoOrden) { · <span class="font-mono text-xs">{{ ord.codigoOrden }}</span> }
                        @if (ord.kilometrajeIngreso) { · {{ ord.kilometrajeIngreso | number }} km }
                      </p>
                      <p class="text-sm text-secondary font-mono flex flex-wrap items-center gap-x-2">
                        <span>$ {{ (ord.totalAprobado > 0 ? ord.totalAprobado : ord.totalCotizado) | number:'1.0-0' }}</span>
                        @if (getOrderCobrado(ord) > 0) {
                          <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            · Cobrado $ {{ getOrderCobrado(ord) | number:'1.0-0' }}
                          </span>
                        }
                      </p>
                    </div>
                    <a
                      [routerLink]="'/orden/' + ord.hashToken"
                      target="_blank"
                      class="h-11 px-4 shrink-0 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-sm font-semibold text-primary flex items-center gap-1 transition-colors"
                    >
                      Ver <i class="bx bx-link-external"></i>
                    </a>
                  </div>
                } @empty {
                  <div class="p-4 text-center text-sm text-muted bg-card">Este auto no tiene visitas anteriores.</div>
                }
              </div>
            </div>
          </div>
        }

        @if (isLoadingVehiculos()) {
          <div class="space-y-2.5">
            <app-skeleton-card variant="list-row" [count]="4" />
          </div>
        } @else {
          <div class="rounded-2xl bg-card border border-border-subtle divide-y divide-border-subtle">
            @for (veh of ficheroVehiculosList(); track veh.id) {
              <div class="flex items-center justify-between gap-2 pr-2 hover:bg-elevated transition-colors first:rounded-t-2xl last:rounded-b-2xl">
                <button
                  type="button"
                  (click)="onSelectVehicleFicha(veh.patente)"
                  class="flex-1 min-w-0 min-h-[64px] p-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="plate-badge text-xs shrink-0">{{ veh.patente || 'SIN PATENTE' }}</span>
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-primary truncate">{{ veh.marcaModelo }}</p>
                      <p class="text-xs text-muted truncate">
                        {{ veh.titularActual?.nombre || 'Sin dueño cargado' }} · {{ veh.cantidadOrdenes }} visita(s)
                      </p>
                    </div>
                  </div>
                  <i class="bx bx-chevron-right text-2xl text-muted shrink-0"></i>
                </button>
                @if (authService.isAdmin()) {
                  <button
                    type="button"
                    (click)="requestDeleteVehicleFromList(veh)"
                    aria-label="Eliminar vehículo"
                    class="h-10 w-10 shrink-0 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <i class="bx bx-trash text-lg"></i>
                  </button>
                }
              </div>
            } @empty {
              <div class="p-6 text-center text-sm text-muted">No se encontraron vehículos todavía.</div>
            }
          </div>
        }
      }

      <!-- ===================== SUBTAB CLIENTES ===================== -->
      @if (subTab() === 'clientes') {
        <div class="flex items-center gap-2">
          <input
            type="text"
            [(ngModel)]="clientSearchInput"
            (keyup.enter)="loadClients()"
            placeholder="Buscar cliente por nombre o WhatsApp..."
            class="flex-1 h-11 px-4 rounded-xl bg-card border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
          />
          <button
            type="button"
            (click)="loadClients()"
            class="h-11 px-4 rounded-xl bg-volt text-white text-xs font-bold cursor-pointer"
          >
            Buscar
          </button>
        </div>

        @if (clientsError()) {
          <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
            <span>{{ clientsError() }}</span>
            <button type="button" (click)="loadClients()" class="font-bold underline cursor-pointer">Reintentar</button>
          </div>
        }

        @if (isLoadingClients()) {
          <div class="space-y-2.5">
            <app-skeleton-card variant="list-row" [count]="3" />
          </div>
        } @else {
          <div class="rounded-2xl bg-card border border-border-subtle divide-y divide-border-subtle">
            @for (cli of clientsList(); track cli.id) {
              <div class="p-3.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-bold text-primary truncate">{{ cli.nombre }}</p>
                  <p class="text-xs font-mono text-secondary">{{ cli.telefono }}</p>
                  @if (cli.localidad) {
                    <p class="text-[11px] text-muted">{{ cli.localidad }}</p>
                  }
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    (click)="editClient(cli)"
                    class="h-10 px-3.5 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs font-semibold text-primary cursor-pointer"
                  >
                    Editar
                  </button>
                  @if (authService.isAdmin()) {
                    <button
                      type="button"
                      (click)="confirmDeleteClientTarget.set(cli)"
                      aria-label="Eliminar cliente"
                      class="h-10 w-10 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <i class="bx bx-trash text-lg"></i>
                    </button>
                  }
                </div>
              </div>
            } @empty {
              <div class="p-6 text-center text-sm text-muted">No hay clientes registrados.</div>
            }
          </div>
        }
      }

      <!-- ===================== SUBTAB CATÁLOGO (FASE 5) ===================== -->
      @if (subTab() === 'catalogo') {
        <div class="rounded-2xl bg-card border border-border-subtle p-4 space-y-3">
          <h3 class="text-sm font-bold text-primary">Agregar trabajo o repuesto frecuente</h3>
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              [(ngModel)]="catTitulo"
              placeholder="Categoría (ej: Frenos)"
              class="sm:col-span-3 h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
            />
            <select
              [(ngModel)]="catTipo"
              class="sm:col-span-2 h-10 px-2.5 rounded-xl bg-canvas border border-border-subtle text-xs font-semibold text-primary focus:outline-none focus:border-volt"
            >
              <option value="MANO_DE_OBRA">Mano de obra</option>
              <option value="REPUESTO">Repuesto</option>
            </select>
            <input
              type="text"
              [(ngModel)]="catDescripcion"
              placeholder="Descripción del ítem"
              class="sm:col-span-4 h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs text-primary focus:outline-none focus:border-volt"
            />
            <input
              type="number"
              [(ngModel)]="catPrecio"
              placeholder="Precio $"
              class="sm:col-span-2 h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono text-primary focus:outline-none focus:border-volt"
            />
            <button
              type="button"
              [disabled]="!catTitulo.trim() || !catDescripcion.trim()"
              (click)="addCatalogoItem()"
              class="sm:col-span-1 h-10 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        @if (catalogoError()) {
          <div class="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
            <span>{{ catalogoError() }}</span>
            <button type="button" (click)="loadCatalogo()" class="font-bold underline cursor-pointer">Reintentar</button>
          </div>
        }

        @if (isLoadingCatalogo()) {
          <div class="space-y-2.5">
            <app-skeleton-card variant="list-row" [count]="3" />
          </div>
        } @else {
          <div class="rounded-2xl bg-card border border-border-subtle divide-y divide-border-subtle">
            @for (item of catalogoList(); track item.id) {
              <div class="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-elevated border border-border-subtle text-[10px] font-mono font-bold">
                      {{ item.titulo }}
                    </span>
                    <span class="text-[10px] text-muted">
                      {{ item.tipo === 'REPUESTO' ? 'Repuesto' : 'Mano de obra' }}
                    </span>
                  </div>
                  <p class="text-sm font-semibold text-primary mt-1">{{ item.descripcion }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-sm font-bold text-volt">$ {{ Number(item.precioBase) | number:'1.0-0' }}</span>
                  <button
                    type="button"
                    (click)="confirmDeleteCatalogoId.set(item.id)"
                    aria-label="Eliminar del catálogo"
                    class="h-10 w-10 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                  >
                    <i class="bx bx-trash text-lg"></i>
                  </button>
                </div>
              </div>
            } @empty {
              <div class="p-6 text-center text-sm text-muted">Todavía no cargaste trabajos frecuentes al catálogo.</div>
            }
          </div>
        }
      }

      <!-- Modal Cambiar Dueño (permite elegir existente o crear nuevo) -->
      @if (showTransferOwnerModal()) {
        <app-modal-shell
          titleId="transfer-owner-title"
          maxWidthClass="max-w-md"
          roundedClass="rounded-2xl"
          extraPanelClass="p-5 space-y-4"
          (closed)="showTransferOwnerModal.set(false)"
        >
            <h3 id="transfer-owner-title" class="font-display text-base font-bold uppercase tracking-wider text-primary">
              Cambiar <span class="text-volt">dueño</span>
            </h3>
            <p class="text-sm text-secondary">
              Elegí un cliente existente o cargá uno nuevo para {{ selectedVehicleDetail()?.patente }}.
            </p>

            @if (clientsList().length > 0) {
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Seleccionar cliente existente (opcional)</label>
                <select
                  [(ngModel)]="selectedExistingClientId"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                >
                  <option value="">-- Crear cliente nuevo --</option>
                  @for (c of clientsList(); track c.id) {
                    <option [value]="c.id">{{ c.nombre }} ({{ c.telefono }})</option>
                  }
                </select>
              </div>
            }

            @if (!selectedExistingClientId) {
              <div class="space-y-3">
                <label class="block">
                  <span class="block text-sm font-semibold text-secondary mb-1">Nombre</span>
                  <input
                    type="text"
                    [(ngModel)]="transferNewOwnerName"
                    placeholder="Ej: Marcelo Gómez"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                  />
                </label>
                <label class="block">
                  <span class="block text-sm font-semibold text-secondary mb-1">WhatsApp / Teléfono</span>
                  <input
                    type="tel"
                    inputmode="tel"
                    [(ngModel)]="transferNewOwnerPhone"
                    placeholder="Ej: 3804123456"
                    class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
                  />
                </label>
              </div>
            }

            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                (click)="showTransferOwnerModal.set(false)"
                class="h-11 rounded-xl border border-border-subtle text-sm font-semibold text-secondary hover:text-primary bg-canvas cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmTransferOwner()"
                [disabled]="!selectedExistingClientId && (!transferNewOwnerName || !transferNewOwnerPhone)"
                class="h-11 rounded-xl bg-volt hover:bg-volt-hover text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                Confirmar
              </button>
            </div>
        </app-modal-shell>
      }

      @if (confirmDeleteCatalogoId(); as catId) {
        <app-confirm-dialog
          title="¿Eliminar del catálogo?"
          message="Este trabajo o repuesto dejará de aparecer como acceso rápido al presupuestar."
          confirmLabel="Sí, eliminar"
          [busy]="isDeletingCatalogo()"
          (confirmed)="deleteCatalogoItem(catId)"
          (cancelled)="confirmDeleteCatalogoId.set(null)"
        />
      }

      @if (confirmDeleteVehicleTarget(); as vehTarget) {
        <app-confirm-dialog
          title="¿Eliminar vehículo?"
          [message]="'¿Estás seguro de que querés eliminar el vehículo ' + vehTarget.patente + ' (' + vehTarget.label + ')? Esta acción no se puede deshacer.'"
          confirmLabel="Sí, eliminar"
          tone="danger"
          [busy]="isDeletingVehicle()"
          (confirmed)="deleteVehicle(vehTarget.id)"
          (cancelled)="confirmDeleteVehicleTarget.set(null)"
        />
      }

      @if (confirmDeleteClientTarget(); as cliTarget) {
        <app-confirm-dialog
          title="¿Eliminar cliente?"
          [message]="'¿Estás seguro de que querés eliminar al cliente &quot;' + cliTarget.nombre + '&quot;? Esta acción no se puede deshacer.'"
          confirmLabel="Sí, eliminar"
          tone="danger"
          [busy]="isDeletingClient()"
          (confirmed)="deleteClient(cliTarget.id)"
          (cancelled)="confirmDeleteClientTarget.set(null)"
        />
      }
    </section>
  `,
})
export class AdminFicheroTabComponent implements OnInit {
  private readonly ficheroService = inject(FicheroService);
  private readonly workshopService = inject(WorkshopService);
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(AuthService);
  readonly ws = inject(AdminWorkspaceService);
  protected readonly Number = Number;

  private readonly vehicleSearch$ = new Subject<string>();
  private readonly clientSearch$ = new Subject<string | undefined>();

  readonly subTab = signal<FicheroSubTab>('vehiculos');

  ficheroSearchInput = '';
  readonly ficheroVehiculosList = signal<FicheroVehiculoItem[]>([]);
  readonly selectedVehicleDetail = signal<VehicleFichaDetail | null>(null);
  readonly isLoadingVehiculos = signal(false);
  readonly ficheroError = signal('');

  clientSearchInput = '';
  readonly clientsList = signal<ClientSummary[]>([]);
  readonly isLoadingClients = signal(false);
  readonly clientsError = signal('');

  readonly showTransferOwnerModal = signal(false);
  selectedExistingClientId = '';
  transferNewOwnerName = '';
  transferNewOwnerPhone = '';

  readonly catalogoList = signal<CatalogoServicioItem[]>([]);
  readonly isLoadingCatalogo = signal(false);
  readonly catalogoError = signal('');
  readonly confirmDeleteCatalogoId = signal<string | null>(null);
  readonly isDeletingCatalogo = signal(false);

  readonly confirmDeleteVehicleTarget = signal<{ id: string; patente: string; label: string } | null>(null);
  readonly isDeletingVehicle = signal(false);
  readonly confirmDeleteClientTarget = signal<ClientSummary | null>(null);
  readonly isDeletingClient = signal(false);

  catTitulo = '';
  catTipo: TipoItem = 'MANO_DE_OBRA';
  catDescripcion = '';
  catPrecio: number | null = 0;

  constructor() {
    this.vehicleSearch$
      .pipe(
        tap(() => {
          this.isLoadingVehiculos.set(true);
          this.ficheroError.set('');
        }),
        switchMap((term) =>
          this.ficheroService.buscar(term).pipe(
            catchError(() => {
              this.ficheroError.set('No se pudo consultar el fichero.');
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        if (res) {
          this.ficheroVehiculosList.set(res.vehiculos || []);
        }
        this.isLoadingVehiculos.set(false);
      });

    this.clientSearch$
      .pipe(
        tap(() => {
          this.isLoadingClients.set(true);
          this.clientsError.set('');
        }),
        switchMap((term) =>
          this.ficheroService.listClients(term).pipe(
            catchError(() => {
              this.clientsError.set('No se pudieron cargar los clientes.');
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        if (list) {
          this.clientsList.set(list);
        }
        this.isLoadingClients.set(false);
      });
  }

  ngOnInit(): void {
    this.onFicheroSearch();
  }

  onFicheroSearch(): void {
    this.vehicleSearch$.next(this.ficheroSearchInput);
  }

  getOrderCobrado(ord: NonNullable<VehicleFichaDetail['ordenes']>[number]): number {
    if (typeof ord.totalCobrado === 'number') {
      return ord.totalCobrado;
    }
    if (Array.isArray(ord.pagos) && ord.pagos.length > 0) {
      return ord.pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);
    }
    const cached = this.ws.ordersList().find((o) => o.id === ord.id);
    return cached ? this.ws.getTotalCobrado(cached) : 0;
  }

  onSelectVehicleFicha(patente: string): void {
    if (!patente) return;
    this.ficheroService
      .getVehicleByPlate(patente)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.selectedVehicleDetail.set(res),
        error: () => this.ws.showToast('No se pudo abrir la ficha del vehículo'),
      });
  }

  openEditDetailsFromFicha(vDetail: VehicleFichaDetail): void {
    const titular = vDetail.titularActual || vDetail.titulares?.[0]?.cliente || null;
    this.ws.openEditDetails({
      orderId: null,
      vehiculo: vDetail,
      cliente: titular,
    });
  }

  newOrderForVehicle(vDetail: VehicleFichaDetail): void {
    const titular = vDetail.titularActual || vDetail.titulares?.[0]?.cliente || null;
    this.ws.openNewOrderModal({
      patente: vDetail.patente,
      marcaModelo: `${vDetail.marca} ${vDetail.modelo}`.trim(),
      clienteNombre: titular?.nombre,
      clienteTelefono: titular?.telefono,
    });
  }

  openTransferModal(): void {
    this.selectedExistingClientId = '';
    this.transferNewOwnerName = '';
    this.transferNewOwnerPhone = '';
    this.loadClients();
    this.showTransferOwnerModal.set(true);
  }

  async confirmTransferOwner(): Promise<void> {
    const v = this.selectedVehicleDetail();
    if (!v) return;

    try {
      let clienteId = this.selectedExistingClientId;
      if (!clienteId) {
        if (!this.transferNewOwnerName || !this.transferNewOwnerPhone) return;
        const newClient = await firstValueFrom(
          this.ficheroService.createClient({
            nombre: this.transferNewOwnerName,
            telefono: this.transferNewOwnerPhone,
          })
        );
        clienteId = newClient.id;
      }

      await firstValueFrom(
        this.ficheroService.assignTitular({
          vehiculoId: v.id,
          clienteId,
        })
      );

      this.showTransferOwnerModal.set(false);
      this.onSelectVehicleFicha(v.patente);
      this.onFicheroSearch();
      this.ws.showToast('Dueño actualizado');
    } catch {
      this.ws.showToast('No se pudo cambiar el dueño');
    }
  }

  loadClients(): void {
    this.clientSearch$.next(this.clientSearchInput.trim() || undefined);
  }

  editClient(cli: ClientSummary): void {
    this.ws.openEditDetails({
      orderId: null,
      vehiculo: null,
      cliente: cli,
    });
  }

  loadCatalogo(): void {
    this.isLoadingCatalogo.set(true);
    this.catalogoError.set('');
    this.workshopService
      .listCatalogo()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.catalogoList.set(list || []);
          this.isLoadingCatalogo.set(false);
        },
        error: () => {
          this.catalogoError.set('No se pudo cargar el catálogo.');
          this.isLoadingCatalogo.set(false);
        },
      });
  }

  async addCatalogoItem(): Promise<void> {
    if (!this.catTitulo.trim() || !this.catDescripcion.trim()) return;
    try {
      const created = await firstValueFrom(
        this.workshopService.createCatalogoItem({
          titulo: this.catTitulo.trim(),
          tipo: this.catTipo,
          descripcion: this.catDescripcion.trim(),
          precioBase: Math.max(0, Number(this.catPrecio) || 0),
        })
      );
      this.catalogoList.update((list) => [created, ...list]);
      this.catDescripcion = '';
      this.catPrecio = 0;
      this.ws.showToast('Ítem guardado en catálogo');
    } catch {
      this.ws.showToast('No se pudo guardar el ítem');
    }
  }

  async deleteCatalogoItem(id: string): Promise<void> {
    this.isDeletingCatalogo.set(true);
    try {
      await firstValueFrom(this.workshopService.deleteCatalogoItem(id));
      this.catalogoList.update((list) => list.filter((i) => i.id !== id));
      this.confirmDeleteCatalogoId.set(null);
      this.ws.showToast('Ítem eliminado del catálogo');
    } catch {
      this.ws.showToast('No se pudo eliminar');
    } finally {
      this.isDeletingCatalogo.set(false);
    }
  }

  requestDeleteVehicleFromList(veh: FicheroVehiculoItem): void {
    this.confirmDeleteVehicleTarget.set({
      id: veh.id,
      patente: veh.patente || 'SIN PATENTE',
      label: veh.marcaModelo,
    });
  }

  requestDeleteVehicleFromDetail(vDetail: VehicleFichaDetail): void {
    this.confirmDeleteVehicleTarget.set({
      id: vDetail.id,
      patente: vDetail.patente || 'SIN PATENTE',
      label: `${vDetail.marca} ${vDetail.modelo}`.trim(),
    });
  }

  async deleteVehicle(id: string): Promise<void> {
    this.isDeletingVehicle.set(true);
    try {
      await firstValueFrom(this.ficheroService.deleteVehicle(id));
      this.ficheroVehiculosList.update((list) => list.filter((v) => v.id !== id));
      if (this.selectedVehicleDetail()?.id === id) {
        this.selectedVehicleDetail.set(null);
      }
      this.confirmDeleteVehicleTarget.set(null);
      this.ws.showToast('Vehículo eliminado del fichero');
    } catch (err: unknown) {
      this.confirmDeleteVehicleTarget.set(null);
      this.ws.showToast(this.extractErrorMessage(err, 'No se pudo eliminar el vehículo'));
    } finally {
      this.isDeletingVehicle.set(false);
    }
  }

  async deleteClient(id: string): Promise<void> {
    this.isDeletingClient.set(true);
    try {
      await firstValueFrom(this.ficheroService.deleteClient(id));
      this.clientsList.update((list) => list.filter((c) => c.id !== id));
      this.onFicheroSearch();
      const currentDetail = this.selectedVehicleDetail();
      if (currentDetail?.titularActual?.id === id && currentDetail.patente) {
        this.onSelectVehicleFicha(currentDetail.patente);
      }
      this.confirmDeleteClientTarget.set(null);
      this.ws.showToast('Cliente eliminado del fichero');
    } catch (err: unknown) {
      this.confirmDeleteClientTarget.set(null);
      this.ws.showToast(this.extractErrorMessage(err, 'No se pudo eliminar el cliente'));
    } finally {
      this.isDeletingClient.set(false);
    }
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err && typeof err === 'object' && 'error' in err) {
      const apiErr = (err as { error?: unknown }).error;
      if (apiErr && typeof apiErr === 'object' && 'message' in apiErr) {
        const msg = (apiErr as { message?: unknown }).message;
        if (typeof msg === 'string' && msg.trim()) return msg;
        if (Array.isArray(msg) && typeof msg[0] === 'string') return msg[0];
      }
    }
    return fallback;
  }
}
