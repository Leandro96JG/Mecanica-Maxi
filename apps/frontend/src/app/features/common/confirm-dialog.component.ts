import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { AppModalShellComponent } from './modal-shell.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [AppModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell
      titleId="confirm-dialog-title"
      maxWidthClass="max-w-sm"
      roundedClass="rounded-2xl"
      extraPanelClass="p-5 space-y-4"
      (closed)="cancelled.emit()"
    >
      <div class="flex items-start gap-3">
        <div
          class="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center text-xl"
          [class]="
            tone() === 'danger'
              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
          "
        >
          <i class="bx" [class.bx-trash]="tone() === 'danger'" [class.bx-error-circle]="tone() !== 'danger'"></i>
        </div>
        <div class="min-w-0">
          <h3 id="confirm-dialog-title" class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-primary">
            {{ title() }}
          </h3>
          <p class="text-sm text-secondary mt-1">{{ message() }}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          (click)="cancelled.emit()"
          [disabled]="busy()"
          class="h-11 rounded-xl border border-border-subtle text-sm font-semibold text-secondary hover:text-primary bg-canvas cursor-pointer disabled:opacity-50"
        >
          {{ cancelLabel() }}
        </button>
        <button
          type="button"
          (click)="confirmed.emit()"
          [disabled]="busy()"
          class="h-11 rounded-xl text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
          [class.bg-rose-600]="tone() === 'danger'"
          [class.hover:bg-rose-700]="tone() === 'danger'"
          [class.bg-amber-600]="tone() !== 'danger'"
          [class.hover:bg-amber-700]="tone() !== 'danger'"
        >
          {{ busy() ? '...' : confirmLabel() }}
        </button>
      </div>
    </app-modal-shell>
  `,
})
export class ConfirmDialogComponent {
  title = input.required<string>();
  message = input.required<string>();
  confirmLabel = input<string>('Sí, confirmar');
  cancelLabel = input<string>('Cancelar');
  tone = input<'danger' | 'warning'>('danger');
  busy = input<boolean>(false);

  confirmed = output<void>();
  cancelled = output<void>();
}
