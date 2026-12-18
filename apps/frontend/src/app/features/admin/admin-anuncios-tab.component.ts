import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  AdminAnuncio,
  CtaAnuncio,
  EstadoAnuncio,
  PushStats,
  TipoAnuncio,
} from '../../core/models/anuncio.models';
import { AnunciosService } from '../../core/services/anuncios.service';
import { AuthService } from '../../core/services/auth.service';
import { PushNotificationService } from '../../core/services/push-notification.service';
import { ConfirmDialogComponent } from '../common/confirm-dialog.component';
import { AppModalShellComponent } from '../common/modal-shell.component';
import { SkeletonCardComponent } from '../common/skeleton-card.component';
import { AdminWorkspaceService } from './admin-workspace.service';

type EstadoFilter = 'TODOS' | EstadoAnuncio;

@Component({
  selector: 'app-admin-anuncios-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AppModalShellComponent,
    ConfirmDialogComponent,
    SkeletonCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="fade-up space-y-5">
      <!-- Cabecera -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span class="font-tech text-[11px] font-bold uppercase tracking-widest text-volt">
            Comunicación Pública &amp; Web Push
          </span>
          <h1 class="font-display text-lg sm:text-2xl font-bold uppercase tracking-wider text-primary">
            Anuncios y <span class="text-volt">Novedades</span>
          </h1>
          <p class="text-xs sm:text-sm text-muted">
            @if (authService.isAdmin()) {
              Publicá promos o avisos en la web y notificá por Push a los clientes suscriptos.
            } @else {
              Cargá borradores de promos o avisos para que un administrador los revise y publique.
            }
          </p>
        </div>

        <button
          type="button"
          (click)="openCreateModal()"
          class="h-11 px-5 rounded-xl bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider shadow-volt-glow inline-flex items-center justify-center gap-2 cursor-pointer transition shrink-0"
        >
          <i class="bx bx-plus-circle text-lg"></i>
          <span>{{ authService.isAdmin() ? 'Nuevo Anuncio' : 'Nuevo Borrador' }}</span>
        </button>
      </div>

      <!-- KPIs -->
      <div
        class="grid gap-3"
        [class.grid-cols-2]="!authService.isAdmin()"
        [class.grid-cols-1]="false"
        [class.sm:grid-cols-3]="authService.isAdmin()"
      >
        <div class="rounded-2xl bg-card border border-border-subtle p-4 flex items-center gap-3">
          <div class="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xl shrink-0">
            <i class="bx bx-check-shield"></i>
          </div>
          <div>
            <p class="font-tech text-[11px] font-bold uppercase tracking-wider text-muted">
              Publicados activos
            </p>
            <p class="font-mono text-xl font-bold text-primary">{{ publishedActiveCount() }}</p>
          </div>
        </div>

        <div class="rounded-2xl bg-card border border-border-subtle p-4 flex items-center gap-3">
          <div class="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center text-xl shrink-0">
            <i class="bx bx-edit"></i>
          </div>
          <div>
            <p class="font-tech text-[11px] font-bold uppercase tracking-wider text-muted">
              Borradores pendientes
            </p>
            <p class="font-mono text-xl font-bold text-primary">{{ draftsCount() }}</p>
          </div>
        </div>

        @if (authService.isAdmin()) {
          <div class="rounded-2xl bg-card border border-border-subtle p-4 flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-volt/15 text-volt border border-volt/30 flex items-center justify-center text-xl shrink-0">
              <i class="bx bxs-bell-ring"></i>
            </div>
            <div class="min-w-0">
              <p class="font-tech text-[11px] font-bold uppercase tracking-wider text-muted">
                Suscriptores Push
              </p>
              @if (pushStats(); as stats) {
                <p class="font-mono text-xl font-bold text-primary">
                  {{ stats.activeSubscribers }}
                  @if (!stats.configured) {
                    <span class="text-[11px] font-sans font-normal text-amber-500 ml-1">
                      (VAPID pendiente)
                    </span>
                  }
                </p>
              } @else {
                <p class="font-mono text-sm text-muted">—</p>
              }
            </div>
          </div>
        }
      </div>

      <!-- Filtros -->
      <div class="flex flex-wrap items-center gap-2">
        @for (tab of filterOptions; track tab.value) {
          <button
            type="button"
            (click)="activeFilter.set(tab.value)"
            class="h-9 px-3.5 rounded-full font-tech text-xs font-bold uppercase tracking-wider border transition cursor-pointer"
            [class]="
              activeFilter() === tab.value
                ? 'bg-volt text-white border-volt shadow-sm'
                : 'bg-card text-secondary hover:text-primary border-border-subtle'
            "
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <!-- Listado -->
      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <app-skeleton-card />
          <app-skeleton-card />
        </div>
      } @else if (errorMsg()) {
        <div class="rounded-2xl bg-card border border-rose-500/30 p-6 text-center space-y-3">
          <p class="text-sm text-rose-500 dark:text-rose-400 font-semibold">{{ errorMsg() }}</p>
          <button
            type="button"
            (click)="loadAll()"
            class="h-10 px-4 rounded-xl bg-elevated border border-border-subtle text-xs font-tech font-bold uppercase text-primary cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      } @else if (filteredAnuncios().length === 0) {
        <div class="rounded-3xl bg-card border border-border-subtle p-8 text-center space-y-3">
          <div class="h-14 w-14 mx-auto rounded-2xl bg-elevated border border-border-subtle text-muted flex items-center justify-center text-3xl">
            <i class="bx bx-broadcast"></i>
          </div>
          <h2 class="font-display text-base font-bold uppercase tracking-wider text-primary">
            No hay anuncios en esta vista
          </h2>
          <p class="text-xs sm:text-sm text-muted max-w-md mx-auto">
            Creá una promo, cambio de horario o aviso importante para mostrarlo en la web pública del taller.
          </p>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (item of filteredAnuncios(); track item.id) {
            <article class="rounded-3xl bg-card border border-border-subtle p-5 flex flex-col justify-between gap-4 shadow-sm">
              <div class="space-y-3">
                <!-- Badges superiores -->
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span
                      class="px-2.5 py-0.5 rounded-full border font-tech text-[10px] font-bold uppercase tracking-wider"
                      [class]="estadoBadgeClass(item.estado)"
                    >
                      {{ item.estado }}
                    </span>
                    <span
                      class="px-2.5 py-0.5 rounded-full border font-tech text-[10px] font-bold uppercase tracking-wider"
                      [class]="tipoBadgeClass(item.tipo)"
                    >
                      {{ item.tipo }}
                    </span>
                    @if (item.destacadoBanner) {
                      <span class="px-2.5 py-0.5 rounded-full bg-volt/15 text-volt border border-volt/30 font-tech text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <i class="bx bxs-star text-xs"></i> Banner
                      </span>
                    }
                  </div>

                  @if (item.vigenteHasta) {
                    <span
                      class="text-[11px] font-mono"
                      [class]="isExpired(item) ? 'text-rose-500 font-bold' : 'text-muted'"
                    >
                      {{ isExpired(item) ? 'Vencido ' : 'Hasta ' }}{{ item.vigenteHasta | date : 'dd/MM/yyyy' }}
                    </span>
                  }
                </div>

                <!-- Contenido -->
                <div class="space-y-1.5">
                  <h2 class="font-tech text-base font-bold text-primary leading-snug">
                    {{ item.titulo }}
                  </h2>
                  <p class="text-sm text-secondary whitespace-pre-line leading-relaxed">
                    {{ item.mensaje }}
                  </p>
                </div>

                <!-- CTA & Trazabilidad -->
                <div class="rounded-2xl bg-elevated/70 border border-border-subtle p-3 space-y-1.5 text-xs">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-muted">
                    <span>
                      Autor: <strong class="text-secondary">{{ item.creadoPor?.nombre || 'Equipo' }}</strong>
                    </span>
                    @if (item.ctaTipo !== 'NINGUNO') {
                      <span class="font-tech uppercase text-[10px] font-bold text-primary">
                        CTA: {{ item.ctaTipo === 'PEDIR_TURNO' ? 'Pedir turno' : 'WhatsApp' }}
                      </span>
                    }
                  </div>

                  @if (item.pushEnviadoAt) {
                    <p class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <i class="bx bxs-bell-ring text-sm"></i>
                      <span>
                        Push enviado {{ item.pushEnviadoAt | date : 'dd/MM HH:mm' }} ·
                        {{ item.pushEnviados }} OK / {{ item.pushFallidos }} fallidos
                      </span>
                    </p>
                  }
                </div>
              </div>

              <!-- Acciones -->
              <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle">
                @if (canEdit(item)) {
                  <button
                    type="button"
                    (click)="openEditModal(item)"
                    class="h-9 px-3 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <i class="bx bx-edit-alt text-base"></i>
                    <span>Editar</span>
                  </button>
                }

                @if (authService.isAdmin()) {
                  @if (item.estado !== 'PUBLICADO') {
                    <button
                      type="button"
                      [disabled]="busyActionId() === item.id || isExpired(item)"
                      (click)="publish(item)"
                      class="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
                    >
                      <i class="bx bx-globe text-base"></i>
                      <span>Publicar</span>
                    </button>
                  }

                  @if (item.estado === 'PUBLICADO') {
                    <button
                      type="button"
                      [disabled]="busyActionId() === item.id || isExpired(item)"
                      (click)="confirmSendPush(item)"
                      class="h-9 px-3.5 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-tech font-bold uppercase tracking-wider shadow-sm inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
                    >
                      <i class="bx bxs-bell-ring text-base"></i>
                      <span>{{ item.pushEnviadoAt ? 'Reenviar Push' : 'Enviar Push' }}</span>
                    </button>

                    <button
                      type="button"
                      [disabled]="busyActionId() === item.id"
                      (click)="archive(item)"
                      class="h-9 px-3 rounded-xl bg-elevated hover:bg-canvas border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-secondary hover:text-primary inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
                    >
                      <i class="bx bx-archive-in text-base"></i>
                      <span>Archivar</span>
                    </button>
                  }

                  <button
                    type="button"
                    [disabled]="busyActionId() === item.id"
                    (click)="deleteTarget.set(item)"
                    aria-label="Eliminar anuncio"
                    title="Eliminar anuncio"
                    class="ml-auto h-9 w-9 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 inline-flex items-center justify-center disabled:opacity-50 cursor-pointer transition"
                  >
                    <i class="bx bx-trash text-base"></i>
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>

    <!-- Modal Crear / Editar -->
    @if (showFormModal()) {
      <app-modal-shell
        titleId="anuncio-form-title"
        maxWidthClass="max-w-2xl"
        (closed)="closeFormModal()"
      >
        <header class="px-5 py-4 bg-carbon text-white flex items-center justify-between border-b border-border-dark shrink-0">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-volt text-white flex items-center justify-center text-xl shadow-volt-glow">
              <i class="bx bx-broadcast"></i>
            </div>
            <div>
              <h2 id="anuncio-form-title" class="font-display text-sm sm:text-base font-bold uppercase tracking-wider">
                {{ editingId() ? 'Editar Anuncio' : (authService.isAdmin() ? 'Nuevo Anuncio' : 'Nuevo Borrador') }}
              </h2>
              <p class="text-xs text-zinc-300">
                @if (authService.isAdmin()) {
                  Creá como borrador y publicalo cuando esté listo.
                } @else {
                  Se guardará como Borrador para revisión de un Administrador.
                }
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="closeFormModal()"
            aria-label="Cerrar"
            class="h-9 w-9 rounded-full bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <i class="bx bx-x text-2xl"></i>
          </button>
        </header>

        <div class="p-5 overflow-y-auto space-y-4">
          @if (!authService.isAdmin()) {
            <div class="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
              <i class="bx bx-info-circle text-lg shrink-0"></i>
              <span>Este anuncio se guardará como <strong>Borrador</strong>. Un Administrador lo aprobará antes de publicarlo o enviar Push.</span>
            </div>
          }

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-secondary mb-1">Título *</label>
              <input
                type="text"
                maxlength="100"
                [(ngModel)]="formTitulo"
                placeholder="Ej: 20% OFF en Service 10.000 KM"
                class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-secondary mb-1">Categoría</label>
              <select
                [(ngModel)]="formTipo"
                class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
              >
                <option value="PROMO">PROMO (Descuento / Beneficio)</option>
                <option value="AVISO">AVISO (Novedad general)</option>
                <option value="HORARIO">HORARIO (Feriados / Atención)</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-secondary mb-1">Vigente hasta (opcional)</label>
              <input
                type="date"
                [(ngModel)]="formVigenteHasta"
                class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-primary focus:outline-none focus:border-volt"
              />
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-semibold text-secondary">Mensaje *</label>
              <span class="text-[11px] font-mono text-muted">{{ formMensaje.length }}/500</span>
            </div>
            <textarea
              rows="3"
              maxlength="500"
              [(ngModel)]="formMensaje"
              placeholder="Contale a los clientes el detalle de la promo o aviso..."
              class="w-full p-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
            ></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-secondary mb-1">Botón de acción (CTA)</label>
              <select
                [(ngModel)]="formCtaTipo"
                class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
              >
                <option value="NINGUNO">Sin botón de acción</option>
                <option value="PEDIR_TURNO">Abrir modal "Pedir turno"</option>
                <option value="WHATSAPP">Abrir WhatsApp del taller</option>
              </select>
            </div>

            @if (formCtaTipo !== 'NINGUNO') {
              <div>
                <label class="block text-xs font-semibold text-secondary mb-1">Texto del botón (opcional)</label>
                <input
                  type="text"
                  maxlength="60"
                  [(ngModel)]="formCtaTexto"
                  [placeholder]="formCtaTipo === 'PEDIR_TURNO' ? 'Pedir turno ahora' : 'Consultar por WhatsApp'"
                  class="w-full h-11 px-3 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-volt"
                />
              </div>
            }
          </div>

          <label class="flex items-center gap-3 rounded-2xl bg-elevated border border-border-subtle p-3.5 cursor-pointer">
            <input
              type="checkbox"
              [(ngModel)]="formDestacadoBanner"
              class="h-5 w-5 rounded border-border-subtle text-volt accent-volt cursor-pointer"
            />
            <div>
              <span class="block text-xs font-tech font-bold uppercase tracking-wider text-primary">
                Destacar en banner superior de la landing
              </span>
              <span class="block text-xs text-muted">
                Solo un anuncio publicado aparece arriba de la barra principal para no recargar la pantalla.
              </span>
            </div>
          </label>

          <!-- Vista previa en vivo -->
          <div class="rounded-2xl bg-canvas border border-border-subtle p-4 space-y-3">
            <span class="block font-tech text-[10px] font-bold uppercase tracking-widest text-muted">
              Vista previa en vivo
            </span>

            @if (formDestacadoBanner) {
              <div class="rounded-xl bg-volt text-white px-3 py-2 flex items-center gap-2 text-xs">
                <span class="px-1.5 py-0.5 rounded bg-black/25 font-tech text-[10px] font-bold uppercase">
                  {{ formTipo }}
                </span>
                <span class="font-semibold truncate">{{ formTitulo || 'Título del anuncio' }}</span>
              </div>
            }

            <div class="rounded-2xl bg-card border border-border-subtle p-3 flex items-start gap-3">
              <img
                src="/icons/icon-192x192.png"
                alt="Ícono notificación"
                class="h-9 w-9 rounded-lg object-cover shrink-0 border border-border-subtle"
              />
              <div class="min-w-0">
                <p class="text-[10px] font-mono uppercase text-muted">Notificación Push · Mecánica Gordillo</p>
                <p class="text-xs font-bold text-primary truncate">
                  {{ formTitulo || 'Título de la notificación' }}
                </p>
                <p class="text-xs text-secondary line-clamp-2">
                  {{ formMensaje || 'Así se verá el mensaje en la pantalla bloqueada del cliente.' }}
                </p>
              </div>
            </div>
          </div>

          @if (formError()) {
            <p class="text-xs text-rose-500 font-semibold flex items-center gap-1.5">
              <i class="bx bx-error-circle text-base"></i>{{ formError() }}
            </p>
          }

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="closeFormModal()"
              class="h-11 px-5 rounded-xl bg-canvas border border-border-subtle text-xs font-tech font-bold uppercase text-secondary hover:text-primary cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              [disabled]="savingForm()"
              (click)="submitForm()"
              class="h-11 px-6 rounded-xl bg-volt hover:bg-volt-hover text-white text-xs font-tech font-bold uppercase tracking-wider shadow-volt-glow disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
            >
              <i class="bx bx-save text-base"></i>
              <span>{{ savingForm() ? 'Guardando...' : (editingId() ? 'Guardar Cambios' : 'Guardar Borrador') }}</span>
            </button>
          </div>
        </div>
      </app-modal-shell>
    }

    <!-- Confirmación Enviar Push -->
    @if (pushConfirmTarget(); as target) {
      <app-confirm-dialog
        [title]="target.pushEnviadoAt ? '¿Reenviar notificación Push?' : '¿Enviar notificación Push?'"
        [message]="buildPushConfirmMessage(target)"
        [confirmLabel]="target.pushEnviadoAt ? 'Sí, reenviar ahora' : 'Sí, enviar ahora'"
        tone="warning"
        [busy]="busyActionId() === target.id"
        (confirmed)="executeSendPush(target)"
        (cancelled)="pushConfirmTarget.set(null)"
      />
    }

    <!-- Confirmación Eliminar -->
    @if (deleteTarget(); as target) {
      <app-confirm-dialog
        title="¿Eliminar anuncio?"
        [message]="'Se eliminará definitivamente «' + target.titulo + '».'"
        confirmLabel="Sí, eliminar"
        tone="danger"
        [busy]="busyActionId() === target.id"
        (confirmed)="executeDelete(target)"
        (cancelled)="deleteTarget.set(null)"
      />
    }
  `,
})
export class AdminAnunciosTabComponent implements OnInit {
  private readonly anunciosService = inject(AnunciosService);
  private readonly pushService = inject(PushNotificationService);
  private readonly ws = inject(AdminWorkspaceService);
  readonly authService = inject(AuthService);

  readonly loading = signal(true);
  readonly errorMsg = signal('');
  readonly anuncios = signal<AdminAnuncio[]>([]);
  readonly pushStats = signal<PushStats | null>(null);
  readonly activeFilter = signal<EstadoFilter>('TODOS');
  readonly busyActionId = signal<string | null>(null);

  readonly showFormModal = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly savingForm = signal(false);
  readonly formError = signal('');

  readonly pushConfirmTarget = signal<AdminAnuncio | null>(null);
  readonly deleteTarget = signal<AdminAnuncio | null>(null);

  formTitulo = '';
  formMensaje = '';
  formTipo: TipoAnuncio = 'PROMO';
  formVigenteHasta = '';
  formDestacadoBanner = false;
  formCtaTipo: CtaAnuncio = 'NINGUNO';
  formCtaTexto = '';

  readonly filterOptions: ReadonlyArray<{ value: EstadoFilter; label: string }> = [
    { value: 'TODOS', label: 'Todos' },
    { value: 'PUBLICADO', label: 'Publicados' },
    { value: 'BORRADOR', label: 'Borradores' },
    { value: 'ARCHIVADO', label: 'Archivados' },
  ];

  readonly filteredAnuncios = computed(() => {
    const filter = this.activeFilter();
    const list = this.anuncios();
    if (filter === 'TODOS') return list;
    return list.filter((a) => a.estado === filter);
  });

  readonly publishedActiveCount = computed(
    () =>
      this.anuncios().filter((a) => a.estado === 'PUBLICADO' && !this.isExpired(a)).length,
  );

  readonly draftsCount = computed(
    () => this.anuncios().filter((a) => a.estado === 'BORRADOR').length,
  );

  ngOnInit(): void {
    void this.loadAll();
  }

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set('');
    try {
      const res = await firstValueFrom(this.anunciosService.getAdminAnuncios());
      this.anuncios.set(res.items || []);
      this.ws.pendingAnuncioDraftsCount.set(res.pendingDraftsCount ?? 0);

      if (this.authService.isAdmin()) {
        try {
          const stats = await firstValueFrom(this.pushService.getAdminStats());
          this.pushStats.set(stats);
        } catch {
          this.pushStats.set(null);
        }
      }
    } catch {
      this.errorMsg.set('No pudimos cargar los anuncios del taller.');
    } finally {
      this.loading.set(false);
    }
  }

  canEdit(item: AdminAnuncio): boolean {
    if (this.authService.isAdmin()) return true;
    return item.estado === 'BORRADOR';
  }

  isExpired(item: AdminAnuncio): boolean {
    if (!item.vigenteHasta) return false;
    return new Date(item.vigenteHasta).getTime() <= Date.now();
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.formTitulo = '';
    this.formMensaje = '';
    this.formTipo = 'PROMO';
    this.formVigenteHasta = '';
    this.formDestacadoBanner = false;
    this.formCtaTipo = 'NINGUNO';
    this.formCtaTexto = '';
    this.formError.set('');
    this.showFormModal.set(true);
  }

  openEditModal(item: AdminAnuncio): void {
    this.editingId.set(item.id);
    this.formTitulo = item.titulo;
    this.formMensaje = item.mensaje;
    this.formTipo = item.tipo;
    this.formVigenteHasta = item.vigenteHasta ? item.vigenteHasta.slice(0, 10) : '';
    this.formDestacadoBanner = item.destacadoBanner;
    this.formCtaTipo = item.ctaTipo;
    this.formCtaTexto = item.ctaTexto ?? '';
    this.formError.set('');
    this.showFormModal.set(true);
  }

  closeFormModal(): void {
    this.showFormModal.set(false);
    this.editingId.set(null);
    this.formError.set('');
  }

  async submitForm(): Promise<void> {
    this.formError.set('');
    if (!this.formTitulo.trim() || !this.formMensaje.trim()) {
      this.formError.set('Completá el título y el mensaje del anuncio.');
      return;
    }

    const vigenteIso = this.formVigenteHasta
      ? new Date(`${this.formVigenteHasta}T23:59:59`).toISOString()
      : undefined;

    this.savingForm.set(true);
    try {
      const id = this.editingId();
      if (id) {
        await firstValueFrom(
          this.anunciosService.updateAnuncio(id, {
            titulo: this.formTitulo.trim(),
            mensaje: this.formMensaje.trim(),
            tipo: this.formTipo,
            destacadoBanner: this.formDestacadoBanner,
            ctaTipo: this.formCtaTipo,
            ctaTexto: this.formCtaTipo === 'NINGUNO' ? null : this.formCtaTexto.trim() || null,
            vigenteHasta: vigenteIso ?? null,
          }),
        );
        this.ws.showToast('Anuncio actualizado');
      } else {
        await firstValueFrom(
          this.anunciosService.createAnuncio({
            titulo: this.formTitulo.trim(),
            mensaje: this.formMensaje.trim(),
            tipo: this.formTipo,
            destacadoBanner: this.formDestacadoBanner,
            ctaTipo: this.formCtaTipo,
            ctaTexto: this.formCtaTipo === 'NINGUNO' ? undefined : this.formCtaTexto.trim() || undefined,
            vigenteHasta: vigenteIso,
          }),
        );
        this.ws.showToast(
          this.authService.isAdmin()
            ? 'Borrador creado. Publicalo cuando esté listo.'
            : 'Borrador enviado para revisión de un Administrador.',
        );
      }
      this.closeFormModal();
      await this.loadAll();
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.formError.set(msg || 'No se pudo guardar el anuncio.');
    } finally {
      this.savingForm.set(false);
    }
  }

  async publish(item: AdminAnuncio): Promise<void> {
    this.busyActionId.set(item.id);
    try {
      await firstValueFrom(this.anunciosService.publishAnuncio(item.id));
      this.ws.showToast('Anuncio publicado en la web');
      await this.loadAll();
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.ws.showToast(msg || 'No se pudo publicar el anuncio');
    } finally {
      this.busyActionId.set(null);
    }
  }

  async archive(item: AdminAnuncio): Promise<void> {
    this.busyActionId.set(item.id);
    try {
      await firstValueFrom(this.anunciosService.archiveAnuncio(item.id));
      this.ws.showToast('Anuncio archivado');
      await this.loadAll();
    } catch {
      this.ws.showToast('No se pudo archivar el anuncio');
    } finally {
      this.busyActionId.set(null);
    }
  }

  async confirmSendPush(item: AdminAnuncio): Promise<void> {
    if (this.authService.isAdmin()) {
      try {
        const stats = await firstValueFrom(this.pushService.getAdminStats());
        this.pushStats.set(stats);
      } catch {
        // Mantiene último conteo conocido
      }
    }
    this.pushConfirmTarget.set(item);
  }

  buildPushConfirmMessage(item: AdminAnuncio): string {
    const count = this.pushStats()?.activeSubscribers ?? 0;
    const base = `Se enviará una notificación Push a ${count} dispositivo(s) suscriptos para «${item.titulo}».`;
    if (item.pushEnviadoAt) {
      return `${base} Atención: este anuncio ya fue enviado antes; confirmá solo si querés reenviarlo.`;
    }
    return base;
  }

  async executeSendPush(item: AdminAnuncio): Promise<void> {
    this.busyActionId.set(item.id);
    try {
      const res = await firstValueFrom(
        this.anunciosService.sendPush(item.id, Boolean(item.pushEnviadoAt)),
      );
      this.pushConfirmTarget.set(null);
      this.ws.showToast(
        `Push enviado: ${res.enviados} entregados${res.fallidos ? ` (${res.fallidos} fallidos)` : ''}`,
      );
      await this.loadAll();
    } catch (err: unknown) {
      const msg = (err as { error?: { message?: string } })?.error?.message;
      this.pushConfirmTarget.set(null);
      this.ws.showToast(msg || 'No se pudo enviar la notificación Push');
    } finally {
      this.busyActionId.set(null);
    }
  }

  async executeDelete(item: AdminAnuncio): Promise<void> {
    this.busyActionId.set(item.id);
    try {
      await firstValueFrom(this.anunciosService.deleteAnuncio(item.id));
      this.deleteTarget.set(null);
      this.ws.showToast('Anuncio eliminado');
      await this.loadAll();
    } catch {
      this.deleteTarget.set(null);
      this.ws.showToast('No se pudo eliminar el anuncio');
    } finally {
      this.busyActionId.set(null);
    }
  }

  estadoBadgeClass(estado: EstadoAnuncio): string {
    if (estado === 'PUBLICADO') {
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    }
    if (estado === 'BORRADOR') {
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    }
    return 'bg-zinc-500/15 text-muted border-border-subtle';
  }

  tipoBadgeClass(tipo: TipoAnuncio): string {
    if (tipo === 'PROMO') {
      return 'bg-volt/15 text-volt border-volt/30';
    }
    if (tipo === 'HORARIO') {
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    }
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
  }
}
