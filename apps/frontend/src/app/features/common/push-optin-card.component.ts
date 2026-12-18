import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { PushNotificationService } from '../../core/services/push-notification.service';

@Component({
  selector: 'app-push-optin-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let status = pushService.status();
    @if (status !== 'unsupported') {
      <section
        [class]="
          variant() === 'order'
            ? 'rounded-3xl bg-card border border-border-subtle p-4 sm:p-5 shadow-sm'
            : 'rounded-2xl bg-elevated/80 border border-border-subtle p-3.5 sm:p-4'
        "
      >
        @if (status === 'subscribed') {
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0"
              >
                <i class="bx bxs-bell-ring text-xl"></i>
              </div>
              <div class="min-w-0">
                <p class="font-tech text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Notificaciones activas
                </p>
                <p class="text-xs text-secondary leading-snug">
                  Te avisamos ante promos, horarios y novedades del taller.
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="pushService.unsubscribe()"
              class="h-9 px-3.5 rounded-xl bg-card hover:bg-canvas border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-muted hover:text-primary transition cursor-pointer shrink-0"
            >
              Desactivar
            </button>
          </div>
        } @else if (status === 'ios-needs-pwa') {
          <div class="flex items-start gap-3">
            <div
              class="h-10 w-10 rounded-xl bg-volt/15 text-volt border border-volt/30 flex items-center justify-center shrink-0"
            >
              <i class="bx bx-mobile-alt text-xl"></i>
            </div>
            <div class="space-y-1.5 min-w-0">
              <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                Activá avisos en tu iPhone
              </p>
              <p class="text-xs text-secondary leading-relaxed">
                1. Tocá <strong>Compartir</strong> (<i class="bx bx-share align-middle"></i>) en Safari y elegí
                <strong>"Agregar a pantalla de inicio"</strong>.<br />
                2. Abrí el ícono <strong>Mecánica Gordillo</strong> y tocá <strong>Activar notificaciones</strong>.
              </p>
            </div>
          </div>
        } @else if (status === 'denied') {
          <div class="flex items-start gap-3">
            <div
              class="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0"
            >
              <i class="bx bx-bell-off text-xl"></i>
            </div>
            <div class="min-w-0">
              <p class="font-tech text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Notificaciones bloqueadas
              </p>
              <p class="text-xs text-secondary leading-snug mt-0.5">
                Habilitá el permiso de notificaciones desde el ícono del candado en la barra de tu navegador para recibir promos y avisos.
              </p>
            </div>
          </div>
        } @else if (status === 'dev-disabled') {
          <div class="flex items-center gap-3">
            <div
              class="h-10 w-10 rounded-xl bg-card border border-border-subtle text-muted flex items-center justify-center shrink-0"
            >
              <i class="bx bx-bell text-xl"></i>
            </div>
            <div class="min-w-0">
              <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                Alertas Push (Modo Desarrollo)
              </p>
              <p class="text-xs text-muted leading-snug">
                El Service Worker Push se activa automáticamente en la versión compilada de producción.
              </p>
            </div>
          </div>
        } @else {
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="h-10 w-10 rounded-xl bg-volt/15 text-volt border border-volt/30 flex items-center justify-center shrink-0"
              >
                <i class="bx bx-bell-plus text-xl"></i>
              </div>
              <div class="min-w-0">
                <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                  Recibir promos y avisos
                </p>
                <p class="text-xs text-secondary leading-snug">
                  Enterate al instante de descuentos, feriados y novedades del taller.
                </p>
              </div>
            </div>
            <button
              type="button"
              [disabled]="status === 'busy'"
              (click)="pushService.subscribe()"
              class="h-10 px-4 rounded-xl bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider shadow-volt-glow transition disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              @if (status === 'busy') {
                <i class="bx bx-loader-alt bx-spin text-base"></i>
                <span>Activando...</span>
              } @else {
                <i class="bx bx-bell text-base"></i>
                <span>Activar avisos</span>
              }
            </button>
          </div>
        }

        @if (pushService.errorMessage(); as err) {
          <p class="mt-2.5 text-xs text-rose-500 dark:text-rose-400 font-medium flex items-center gap-1.5">
            <i class="bx bx-error-circle text-sm shrink-0"></i>
            <span>{{ err }}</span>
          </p>
        }
      </section>
    }
  `,
})
export class PushOptinCardComponent {
  readonly pushService = inject(PushNotificationService);
  variant = input<'panel' | 'order'>('panel');
}
