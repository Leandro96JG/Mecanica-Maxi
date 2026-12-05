import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';

export type SkeletonVariant =
  | 'order-card'
  | 'kpi-card'
  | 'list-row'
  | 'public-order'
  | 'track-card';

@Component({
  selector: 'app-skeleton-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (idx of items(); track idx) {
      @switch (variant()) {
        @case ('kpi-card') {
          <div class="rounded-3xl bg-card border border-border-subtle p-5 animate-pulse">
            <div class="h-3 w-24 rounded bg-elevated"></div>
            <div class="mt-3 h-8 w-28 rounded-lg bg-elevated"></div>
            <div class="mt-2 h-3 w-20 rounded bg-elevated"></div>
          </div>
        }
        @case ('list-row') {
          <div class="rounded-2xl bg-card border border-border-subtle p-4 flex items-center justify-between gap-4 animate-pulse">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <div class="h-10 w-20 rounded-lg bg-elevated shrink-0"></div>
              <div class="space-y-2 flex-1">
                <div class="h-4 w-40 rounded bg-elevated"></div>
                <div class="h-3 w-28 rounded bg-elevated"></div>
              </div>
            </div>
            <div class="h-8 w-20 rounded-full bg-elevated shrink-0"></div>
          </div>
        }
        @case ('track-card') {
          <div class="rounded-3xl bg-card border border-border-subtle p-5 sm:p-6 animate-pulse space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div class="h-7 w-28 rounded-lg bg-elevated"></div>
              <div class="h-6 w-32 rounded-full bg-elevated"></div>
            </div>
            <div class="h-5 w-48 rounded bg-elevated"></div>
            <div class="grid grid-cols-5 gap-2 pt-2">
              @for (s of [1, 2, 3, 4, 5]; track s) {
                <div class="h-2 rounded-full bg-elevated"></div>
              }
            </div>
          </div>
        }
        @case ('public-order') {
          <div class="space-y-5 animate-pulse">
            <div class="rounded-3xl bg-card border border-border-subtle p-6 space-y-4">
              <div class="flex justify-between items-center">
                <div class="h-7 w-36 rounded-lg bg-elevated"></div>
                <div class="h-7 w-40 rounded-full bg-elevated"></div>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                @for (c of [1, 2, 3, 4]; track c) {
                  <div class="space-y-2">
                    <div class="h-3 w-16 rounded bg-elevated"></div>
                    <div class="h-5 w-24 rounded bg-elevated"></div>
                  </div>
                }
              </div>
            </div>
            <div class="rounded-3xl bg-card border border-border-subtle p-6 space-y-3">
              <div class="h-5 w-52 rounded bg-elevated"></div>
              <div class="h-24 w-full rounded-2xl bg-elevated"></div>
              <div class="h-24 w-full rounded-2xl bg-elevated"></div>
            </div>
          </div>
        }
        @default {
          <div class="rounded-3xl bg-card border border-border-subtle p-5 space-y-4 animate-pulse">
            <div class="flex items-center justify-between gap-3">
              <div class="h-7 w-24 rounded-lg bg-elevated"></div>
              <div class="h-6 w-28 rounded-full bg-elevated"></div>
            </div>
            <div class="space-y-2">
              <div class="h-5 w-44 rounded bg-elevated"></div>
              <div class="h-3.5 w-32 rounded bg-elevated"></div>
            </div>
            <div class="flex gap-2">
              <div class="h-14 w-14 rounded-xl bg-elevated"></div>
              <div class="h-14 w-14 rounded-xl bg-elevated"></div>
              <div class="h-14 w-14 rounded-xl bg-elevated"></div>
            </div>
            <div class="h-11 w-full rounded-2xl bg-elevated"></div>
          </div>
        }
      }
    }
  `,
})
export class SkeletonCardComponent {
  readonly variant = input<SkeletonVariant>('order-card');
  readonly count = input<number>(1);

  readonly items = computed(() => {
    const n = Math.max(1, Math.min(12, this.count()));
    return Array.from({ length: n }, (_, i) => i);
  });
}
