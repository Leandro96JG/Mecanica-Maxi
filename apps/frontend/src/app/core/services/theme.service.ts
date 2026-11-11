import { Injectable, signal, effect } from '@angular/core';

export type AppTheme = 'dark' | 'light';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly THEME_KEY = 'mg_theme';

  // Por defecto activo en Modo Oscuro (Negro + Rojo Competición)
  readonly isDark = signal<boolean>(true);

  constructor() {
    this.initTheme();

    // Sincronización reactiva del class en document.documentElement
    effect(() => {
      const dark = this.isDark();
      if (typeof document !== 'undefined') {
        const root = document.documentElement;
        if (dark) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
      }
    });
  }

  private initTheme(): void {
    if (typeof window === 'undefined') return;

    try {
      const savedTheme = localStorage.getItem(this.THEME_KEY);
      if (savedTheme === 'light') {
        this.isDark.set(false);
      } else {
        // Default o 'dark'
        this.isDark.set(true);
      }
    } catch {
      this.isDark.set(true);
    }
  }

  toggleTheme(): void {
    const nextState = !this.isDark();
    this.setTheme(nextState);
  }

  setTheme(dark: boolean): void {
    this.isDark.set(dark);
    try {
      localStorage.setItem(this.THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // Ignorar restricciones en entornos aislados
    }
  }
}
