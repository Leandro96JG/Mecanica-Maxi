import { Component, ChangeDetectionStrategy, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { FicheroService } from '../../core/services/fichero.service';

export type AdminTab = 'ordenes' | 'fichero' | 'metricas';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas text-primary selection:bg-volt selection:text-carbon flex flex-col pb-20 lg:pb-0">
      
      <!-- 1. Cabecera Cockpit Desktop (>= 1024px) -->
      <header class="w-full bg-white border-b border-border-subtle py-3 px-4 sm:px-6 shadow-sm sticky top-0 z-30">
        <div class="max-w-7xl mx-auto flex items-center justify-between">
          <!-- Logo Taller -->
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-carbon text-volt flex items-center justify-center font-display font-bold text-lg shadow-md">
              MG
            </div>
            <div>
              <span class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-carbon block leading-none">
                BENTO <span class="text-volt bg-carbon px-1.5 py-0.5 rounded">COCKPIT</span>
              </span>
              <span class="font-mono text-[10px] text-muted">Mecánica Gordillo · La Rioja</span>
            </div>
          </div>

          <!-- Selector Central en Cápsula (Estilo Bento Cockpit de la Imagen 2) -->
          <nav class="hidden md:inline-flex p-1 rounded-full bg-carbon text-white shadow-inner">
            <button
              type="button"
              (click)="activeTab.set('ordenes')"
              class="px-5 py-2 rounded-full font-sans text-xs font-bold uppercase tracking-wider transition-all"
              [class.bg-white]="activeTab() === 'ordenes'"
              [class.text-carbon]="activeTab() === 'ordenes'"
              [class.text-zinc-400]="activeTab() !== 'ordenes'"
            >
              Órdenes
            </button>
            <button
              type="button"
              (click)="activeTab.set('fichero')"
              class="px-5 py-2 rounded-full font-sans text-xs font-bold uppercase tracking-wider transition-all"
              [class.bg-white]="activeTab() === 'fichero'"
              [class.text-carbon]="activeTab() === 'fichero'"
              [class.text-zinc-400]="activeTab() !== 'fichero'"
            >
              Fichero
            </button>
            <button
              type="button"
              (click)="activeTab.set('metricas')"
              class="px-5 py-2 rounded-full font-sans text-xs font-bold uppercase tracking-wider transition-all"
              [class.bg-white]="activeTab() === 'metricas'"
              [class.text-carbon]="activeTab() === 'metricas'"
              [class.text-zinc-400]="activeTab() !== 'metricas'"
            >
              Métricas
            </button>
          </nav>

          <!-- Píldora Superior Derecha de Contexto & Usuario -->
          <div class="flex items-center gap-3">
            <div class="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-canvas border border-border-subtle font-mono text-xs font-semibold text-carbon">
              <span class="h-2 w-2 rounded-full bg-volt"></span>
              <span>📍 La Rioja, AR</span>
            </div>

            <div class="flex items-center gap-2">
              <span class="font-sans text-xs font-bold text-carbon hidden md:inline">
                {{ authService.currentUser()?.nombre }}
              </span>
              <button
                type="button"
                (click)="authService.logout()"
                title="Cerrar Sesión"
                class="h-9 w-9 rounded-xl bg-canvas hover:bg-zinc-200 border border-border-subtle flex items-center justify-center text-carbon transition-colors"
              >
                <i class="bx bx-log-out text-lg"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- 2. Contenido Principal Bento -->
      <main class="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 flex-1">
        
        <!-- Pestaña 1: Órdenes Activas (Cockpit Completo) -->
        @if (activeTab() === 'ordenes') {
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            <!-- Columna Izquierda (8 cols): Tarjeta Principal de Vehículo (Calcada de la Imagen 2) -->
            <div class="lg:col-span-8 flex flex-col gap-6">
              
              <!-- Tarjeta de Auto Seleccionado -->
              <div class="relative w-full rounded-3xl lg:rounded-4xl bg-vehicle-stage border border-border-subtle shadow-md overflow-hidden">
                <!-- Cabecera Superior: Estado y Patente -->
                <div class="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
                  <span class="px-3.5 py-1.5 rounded-full bg-white/90 text-carbon font-sans text-xs font-bold uppercase tracking-wider shadow-sm">
                    EN TALLER · BOX 1
                  </span>
                  <div class="px-3.5 py-1.5 rounded-full bg-carbon text-white font-mono text-xs font-semibold tracking-wider shadow-sm flex items-center gap-1.5">
                    <i class="bx bx-car text-volt text-sm"></i>
                    <span>AA 123 BB</span>
                    <span class="text-zinc-400">(2021)</span>
                  </div>
                </div>

                <!-- Imagen Real de Vehículo -->
                <div class="relative h-64 sm:h-80 w-full overflow-hidden flex items-center justify-center">
                  <img
                    src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1280&q=80"
                    alt="Toyota Corolla SEG"
                    class="h-full w-full object-cover object-center"
                  />

                  <!-- Widgets Flotantes Glassmorphism Bento (Izquierda) -->
                  <div class="absolute left-4 top-16 flex flex-col gap-2.5">
                    <!-- Widget KM -->
                    <div class="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/80 backdrop-blur-md border border-white/60 shadow-sm">
                      <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-volt text-carbon font-bold text-base shadow-sm">
                        <i class="bx bx-tachometer"></i>
                      </div>
                      <div>
                        <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Kilometraje</p>
                        <p class="font-mono text-xs font-bold text-carbon">48.500 KM</p>
                      </div>
                    </div>

                    <!-- Widget Monto Aprobado -->
                    <div class="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/80 backdrop-blur-md border border-white/60 shadow-sm">
                      <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-volt text-carbon font-bold text-base shadow-sm">
                        <i class="bx bx-dollar-circle"></i>
                      </div>
                      <div>
                        <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Monto Aprobado</p>
                        <p class="font-mono text-xs font-bold text-carbon">$ 0 (Pendiente)</p>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Barra Flotante Inferior -->
                <div class="p-4 sm:p-5 bg-white/95 backdrop-blur-sm border-t border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h3 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-carbon">
                      TOYOTA COROLLA 2.0 SEG
                    </h3>
                    <p class="text-xs text-muted mt-0.5 line-clamp-1">
                      Service Completo 50.000 KM + Frenos Delanteros (2 Motivos)
                    </p>
                  </div>

                  <a
                    routerLink="/orden/orden_demo_hash_abc123"
                    target="_blank"
                    class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-carbon hover:bg-carbon/90 text-white font-sans text-xs font-bold uppercase tracking-wider transition-colors shadow-sm active:scale-95"
                  >
                    <span>Ver Orden</span>
                    <i class="bx bx-up-arrow-alt rotate-45 text-volt text-base"></i>
                  </a>
                </div>
              </div>

              <!-- Fila Inferior de 3 Tarjetas Bento (Calcadas de la Imagen 2) -->
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <!-- Tarjeta 1: Cliente & Ubicación -->
                <div class="p-4 rounded-3xl bg-white border border-border-subtle shadow-sm flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Titular</span>
                    <i class="bx bx-map-pin text-volt text-lg"></i>
                  </div>
                  <div class="my-2">
                    <p class="font-display text-sm font-bold uppercase tracking-wider text-carbon truncate">Roberto Fernández</p>
                    <p class="text-xs text-muted font-mono">+54 9 380 455-6677</p>
                  </div>
                  <span class="text-[10px] text-muted font-sans">Av. San Nicolás de Bari 450</span>
                </div>

                <!-- Tarjeta 2: Fecha y Turno (Badge Volt NOV 10) -->
                <div class="p-4 rounded-3xl bg-white border border-border-subtle shadow-sm flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Fecha Ingreso</span>
                    <i class="bx bx-calendar-event text-carbon text-lg"></i>
                  </div>
                  <div class="flex items-center gap-3 my-2">
                    <div class="h-10 w-10 rounded-2xl bg-volt text-carbon font-mono font-bold flex flex-col items-center justify-center text-xs leading-none shadow-sm">
                      <span class="text-[8px] uppercase">HOY</span>
                      <span>11</span>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Turno Mañana</p>
                      <p class="text-[10px] text-muted font-sans">Ingreso: 08:30 hs</p>
                    </div>
                  </div>
                  <span class="text-[10px] text-emerald-600 font-bold uppercase">En boxes de diagnóstico</span>
                </div>

                <!-- Tarjeta 3: Métricas del Mes (Tarjeta Carbón #111315 de la Imagen 2) -->
                <div class="p-4 rounded-3xl bg-carbon text-white border border-border-dark shadow-md flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">Total Mes</span>
                    <i class="bx bx-bar-chart-alt-2 text-volt text-lg"></i>
                  </div>
                  <div class="my-2">
                    <p class="font-display text-2xl font-bold text-white tracking-tight">
                      {{ monthlyStats()?.resumen?.totalIngresados || 1 }} <span class="text-xs font-sans text-zinc-400 font-normal">Vehículos</span>
                    </p>
                    <p class="font-mono text-xs font-semibold text-volt mt-0.5">
                      $ {{ (monthlyStats()?.resumen?.montoCotizadoTotal || 164802) | number:'1.0-0' }}
                    </p>
                  </div>
                  <span class="text-[10px] text-zinc-400 font-sans">Mecánica Gordillo · La Rioja</span>
                </div>
              </div>

            </div>

            <!-- Columna Derecha (4 cols): Panel de Acciones Rápidas (Grilla 2x2) -->
            <div class="lg:col-span-4 flex flex-col gap-4">
              <div class="p-5 rounded-3xl bg-white border border-border-subtle shadow-sm">
                <h3 class="font-display text-xs font-bold uppercase tracking-wider text-carbon mb-4">
                  Acciones Rápidas
                </h3>

                <!-- Grilla 2x2 Bento -->
                <div class="grid grid-cols-2 gap-3 mb-4">
                  <!-- Botón Negro Primario: + Nuevo Ingreso -->
                  <button
                    type="button"
                    (click)="crearNuevaOrdenDemo()"
                    class="h-28 rounded-2xl bg-carbon hover:bg-carbon/90 text-white p-3 flex flex-col justify-between text-left transition-all active:scale-95 shadow-md"
                  >
                    <div class="h-8 w-8 rounded-xl bg-volt text-carbon font-bold flex items-center justify-center text-lg">
                      <i class="bx bx-plus"></i>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider">Nuevo Ingreso</p>
                      <p class="text-[10px] text-zinc-400">Registrar auto</p>
                    </div>
                  </button>

                  <!-- Botón WhatsApp -->
                  <a
                    href="https://wa.me/5493804556677"
                    target="_blank"
                    class="h-28 rounded-2xl bg-canvas hover:bg-zinc-200 border border-border-subtle p-3 flex flex-col justify-between text-left transition-all active:scale-95"
                  >
                    <div class="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-lg">
                      <i class="bx bxl-whatsapp"></i>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Enviar WhatsApp</p>
                      <p class="text-[10px] text-muted">Aviso al cliente</p>
                    </div>
                  </a>

                  <!-- Botón Fichero -->
                  <button
                    type="button"
                    (click)="activeTab.set('fichero')"
                    class="h-28 rounded-2xl bg-canvas hover:bg-zinc-200 border border-border-subtle p-3 flex flex-col justify-between text-left transition-all active:scale-95"
                  >
                    <div class="h-8 w-8 rounded-xl bg-zinc-200 text-carbon font-bold flex items-center justify-center text-lg">
                      <i class="bx bx-folder"></i>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Fichero</p>
                      <p class="text-[10px] text-muted">Historial patente</p>
                    </div>
                  </button>

                  <!-- Botón Métricas -->
                  <button
                    type="button"
                    (click)="activeTab.set('metricas')"
                    class="h-28 rounded-2xl bg-canvas hover:bg-zinc-200 border border-border-subtle p-3 flex flex-col justify-between text-left transition-all active:scale-95"
                  >
                    <div class="h-8 w-8 rounded-xl bg-zinc-200 text-carbon font-bold flex items-center justify-center text-lg">
                      <i class="bx bx-line-chart"></i>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Métricas</p>
                      <p class="text-[10px] text-muted">Control mensual</p>
                    </div>
                  </button>
                </div>

                <!-- Buscador Rápido Inferior -->
                <div class="pt-3 border-t border-border-subtle">
                  <div class="relative flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Buscar patente o cliente..."
                      class="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-carbon focus:outline-none focus:border-carbon"
                    />
                    <button class="h-10 px-3.5 rounded-xl bg-volt text-carbon font-bold text-xs uppercase tracking-wider shadow-sm">
                      <i class="bx bx-search"></i>
                    </button>
                  </div>
                </div>

              </div>
            </div>

          </div>
        }

        <!-- Pestaña 2: Fichero de Patentes -->
        @if (activeTab() === 'fichero') {
          <div class="rounded-3xl bg-white p-6 border border-border-subtle shadow-sm">
            <h2 class="font-display text-lg font-bold uppercase tracking-wider text-carbon mb-4">
              Fichero Histórico de Vehículos (La Rioja)
            </h2>
            <p class="text-xs text-muted font-sans mb-6">
              Búsqueda instantánea de patentes argentinas y control de titulares desacoplados.
            </p>

            <div class="divide-y divide-border-subtle">
              <div class="py-4 flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <span class="font-mono text-sm font-bold bg-canvas px-3 py-1.5 rounded-lg border border-border-subtle">
                    AA 123 BB
                  </span>
                  <div>
                    <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Toyota Corolla 2.0 SEG (2021)</p>
                    <p class="text-[11px] text-muted font-sans">Titular: Roberto Carlos Fernández · 48.500 KM</p>
                  </div>
                </div>
                <a routerLink="/orden/orden_demo_hash_abc123" class="px-4 py-1.5 rounded-full bg-carbon text-white text-xs font-bold uppercase">
                  Ver Historial
                </a>
              </div>

              <div class="py-4 flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <span class="font-mono text-sm font-bold bg-canvas px-3 py-1.5 rounded-lg border border-border-subtle">
                    123 AAA
                  </span>
                  <div>
                    <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Honda Tornado XR 250 (2015)</p>
                    <p class="text-[11px] text-muted font-sans">Titular: Roberto Carlos Fernández · 18.200 KM</p>
                  </div>
                </div>
                <span class="px-3 py-1 rounded-full bg-canvas text-muted text-xs font-bold uppercase">
                  Sin orden activa
                </span>
              </div>
            </div>
          </div>
        }

        <!-- Pestaña 3: Métricas Mensuales -->
        @if (activeTab() === 'metricas') {
          <div class="rounded-3xl bg-white p-6 border border-border-subtle shadow-sm">
            <h2 class="font-display text-lg font-bold uppercase tracking-wider text-carbon mb-2">
              Telemetría y Control de Gestión Mensual
            </h2>
            <p class="text-xs text-muted font-sans mb-6">Métricas de facturación, WIP y rendimiento del taller de Maxi.</p>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                <span class="text-xs font-mono font-bold uppercase text-muted">Total Ingresos del Mes</span>
                <p class="font-display text-3xl font-bold text-carbon mt-2">1</p>
                <p class="text-[11px] text-muted mt-1">Vehículos registrados</p>
              </div>

              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                <span class="text-xs font-mono font-bold uppercase text-muted">Monto Cotizado</span>
                <p class="font-mono text-2xl font-bold text-carbon mt-2">$ 164.802</p>
                <p class="text-[11px] text-muted mt-1">100% de trabajos sugeridos</p>
              </div>

              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                <span class="text-xs font-mono font-bold uppercase text-volt">Monto Aprobado por Clientes</span>
                <p class="font-mono text-2xl font-bold text-emerald-600 mt-2">$ 0</p>
                <p class="text-[11px] text-muted mt-1">Órdenes en revisión</p>
              </div>
            </div>
          </div>
        }

      </main>

      <!-- 3. Barra Inferior Táctil Mobile (< 1024px) -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-white/95 backdrop-blur-lg border-t border-border-subtle z-50 flex items-center justify-around px-2 shadow-lg">
        <button
          type="button"
          (click)="activeTab.set('ordenes')"
          class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-sans font-bold transition-colors"
          [class.text-carbon]="activeTab() === 'ordenes'"
          [class.text-zinc-400]="activeTab() !== 'ordenes'"
        >
          <i class="bx bx-receipt text-xl"></i>
          <span class="text-[10px] uppercase tracking-wider">Órdenes</span>
        </button>

        <button
          type="button"
          (click)="crearNuevaOrdenDemo()"
          class="relative -top-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-volt text-carbon shadow-lg shadow-volt/40 active:scale-90 transition-transform font-bold text-2xl border-4 border-canvas"
        >
          <i class="bx bx-plus"></i>
        </button>

        <button
          type="button"
          (click)="activeTab.set('fichero')"
          class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-sans font-bold transition-colors"
          [class.text-carbon]="activeTab() === 'fichero'"
          [class.text-zinc-400]="activeTab() !== 'fichero'"
        >
          <i class="bx bx-folder text-xl"></i>
          <span class="text-[10px] uppercase tracking-wider">Fichero</span>
        </button>

        <button
          type="button"
          (click)="activeTab.set('metricas')"
          class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-sans font-bold transition-colors"
          [class.text-carbon]="activeTab() === 'metricas'"
          [class.text-zinc-400]="activeTab() !== 'metricas'"
        >
          <i class="bx bx-bar-chart-alt-2 text-xl"></i>
          <span class="text-[10px] uppercase tracking-wider">Métricas</span>
        </button>
      </nav>

    </div>
  `,
})
export class AdminShellComponent implements OnInit {
  authService = inject(AuthService);
  private ordersService = inject(OrdersService);

  activeTab = signal<AdminTab>('ordenes');
  monthlyStats = signal<any>(null);

  ngOnInit() {
    this.ordersService.getMonthlyStats().subscribe({
      next: (res) => this.monthlyStats.set(res),
      error: () => {},
    });
  }

  crearNuevaOrdenDemo() {
    alert('Función de Nuevo Ingreso: Abre el modal de toma de fotos y datos de recepción de vehículo.');
  }
}
