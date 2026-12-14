import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  input,
  output,
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';

@Component({
  selector: 'app-modal-shell',
  standalone: true,
  imports: [A11yModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'onEscape()',
  },
  template: `
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm print:p-0 print:bg-white print:static"
      (click)="onBackdropClick()"
    >
      <div
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId() || null"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="autoFocus()"
        [class]="panelClass()"
        (click)="$event.stopPropagation()"
      >
        <ng-content />
      </div>
    </div>
  `,
})
export class AppModalShellComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  titleId = input<string>('');
  maxWidthClass = input<string>('max-w-2xl');
  roundedClass = input<string>('rounded-t-3xl sm:rounded-3xl');
  extraPanelClass = input<string>('');
  closeOnBackdrop = input<boolean>(true);
  closeOnEscape = input<boolean>(true);
  autoFocus = input<boolean>(true);

  closed = output<void>();

  panelClass(): string {
    return [
      'fade-up relative w-full bg-surface shadow-2xl border border-border-subtle overflow-hidden flex flex-col max-h-[94dvh]',
      this.maxWidthClass(),
      this.roundedClass(),
      this.extraPanelClass(),
    ]
      .filter(Boolean)
      .join(' ');
  }

  ngOnInit(): void {
    if (typeof document !== 'undefined') {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      this.destroyRef.onDestroy(() => {
        document.body.style.overflow = prevOverflow;
      });
    }
  }

  onBackdropClick(): void {
    if (this.closeOnBackdrop()) {
      this.closed.emit();
    }
  }

  onEscape(): void {
    if (this.closeOnEscape()) {
      this.closed.emit();
    }
  }
}
