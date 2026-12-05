import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { InteractiveDotGridComponent } from '../common/interactive-dot-grid.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, BrandLogoComponent, InteractiveDotGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen w-full bg-canvas flex items-center justify-center p-4 selection:bg-volt selection:text-white relative overflow-hidden">
      <!-- Fondo de Puntos Interactivos Magnéticos -->
      <app-interactive-dot-grid />

      <!-- Botón Toggle Tema Esquina Superior Derecha -->
      <button
        type="button"
        (click)="themeService.toggleTheme()"
        [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
        [title]="themeService.isDark() ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
        class="absolute top-5 right-5 h-10 w-10 rounded-xl bg-surface/80 backdrop-blur-md hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer shadow-sm z-20"
      >
        @if (themeService.isDark()) {
          <i class="bx bx-sun text-lg text-amber-400"></i>
        } @else {
          <i class="bx bx-moon text-lg text-zinc-600"></i>
        }
      </button>

      <div class="w-full max-w-md relative z-10">
        <!-- Logo Cabecera Oficial -->
        <div class="text-center mb-8 flex flex-col items-center">
          <app-brand-logo [compact]="false" [size]="'md'" />
          <p class="font-sans text-xs text-muted uppercase tracking-wider mt-3">
            Panel de Control del Taller · La Rioja
          </p>
        </div>

        <!-- Tarjeta Bento Login -->
        <div class="rounded-3xl bg-surface/90 backdrop-blur-xl p-6 sm:p-8 border border-border-subtle shadow-2xl">
          <h2 class="font-display text-lg font-bold uppercase tracking-wider text-primary mb-6 flex items-center gap-2">
            <i class="bx bx-shield-quarter text-volt text-xl"></i>
            <span>Iniciar Sesión</span>
          </h2>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="flex flex-col gap-4">
            <!-- Email -->
            <div>
              <label class="block text-xs font-sans font-bold uppercase tracking-wider text-primary mb-1.5">
                Correo Electrónico
              </label>
              <div class="relative">
                <i class="bx bx-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-base"></i>
                <input
                  type="email"
                  formControlName="email"
                  placeholder="maxi@mecanicagordillo.com"
                  class="w-full h-12 pl-10 pr-4 rounded-xl bg-canvas border border-border-subtle font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt focus:bg-surface transition-all"
                />
              </div>
              @if (loginForm.get('email')?.touched && loginForm.get('email')?.invalid) {
                <span class="text-[11px] text-rose-500 font-sans mt-1 block">
                  Por favor, ingresá un correo válido.
                </span>
              }
            </div>

            <!-- Password -->
            <div>
              <label class="block text-xs font-sans font-bold uppercase tracking-wider text-primary mb-1.5">
                Contraseña
              </label>
              <div class="relative">
                <i class="bx bx-lock-alt absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-base"></i>
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  placeholder="••••••••••••"
                  class="w-full h-12 pl-10 pr-12 rounded-xl bg-canvas border border-border-subtle font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-volt focus:bg-surface transition-all"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary p-1 cursor-pointer"
                >
                  <i [class]="showPassword() ? 'bx bx-show' : 'bx bx-hide'" class="text-lg"></i>
                </button>
              </div>
              @if (loginForm.get('password')?.touched && loginForm.get('password')?.invalid) {
                <span class="text-[11px] text-rose-500 font-sans mt-1 block">
                  La contraseña debe tener al menos 6 caracteres.
                </span>
              }
            </div>

            <!-- Error Global -->
            @if (errorMessage()) {
              <div class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-sans">
                {{ errorMessage() }}
              </div>
            }

            <!-- Botón Submit Volt -->
            <button
              type="submit"
              [disabled]="loginForm.invalid || isLoading()"
              class="w-full h-12 mt-2 rounded-xl bg-volt hover:bg-volt-hover text-white font-display text-xs font-bold uppercase tracking-wider transition-all shadow-volt-glow flex items-center justify-center gap-2 active:scale-95 disabled:bg-zinc-600 dark:disabled:bg-zinc-800 disabled:text-zinc-200 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
            >
              <span>{{ isLoading() ? 'INGRESANDO...' : 'INGRESAR AL TALLER' }}</span>
              <i class="bx bx-right-arrow-alt text-lg"></i>
            </button>
          </form>

          <!-- Volver a la Landing -->
          <div class="text-center mt-6 pt-4 border-t border-border-subtle">
            <a routerLink="/" class="text-xs font-sans text-muted hover:text-primary transition-colors inline-flex items-center gap-1">
              <i class="bx bx-arrow-back"></i>
              <span>Volver a la Web Comercial</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  readonly themeService = inject(ThemeService);
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  showPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit() {
    if (this.loginForm.invalid) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.getRawValue();

    this.authService.login(email!, password!).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/admin']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.message || 'Error al iniciar sesión. Verificá tu correo y contraseña.'
        );
      },
    });
  }
}
