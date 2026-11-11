import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { OrdersService } from '../../core/services/orders.service';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { normalizePlateSearch } from '../../core/utils/plate-formatter';

@Component({
  selector: 'app-public-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface text-primary selection:bg-volt selection:text-carbon flex flex-col font-sans overflow-x-hidden">
      
      <!-- ==============================================================
           SECCIÓN 1: NAVBAR FLOTANTE DE TELEMETRÍA (ZENITH HUD)
           ============================================================== -->
      <header class="sticky top-0 z-50 w-full backdrop-blur-xl bg-white/85 dark:bg-[#0A0B0D]/85 border-b border-border-subtle shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between tech-bracket">
          
          <!-- Izquierda: Logo Oficial con Silueta Deportiva + Telemetría -->
          <div class="flex items-center gap-3.5">
            <app-brand-logo [compact]="true" />
            <div class="hidden xl:flex items-center gap-1.5 ml-2 pl-3 border-l border-border-subtle">
              <span class="h-2 w-2 rounded-full bg-volt animate-ping"></span>
              <span class="h-2 w-2 rounded-full bg-volt -ml-3.5"></span>
              <span class="font-mono text-[10px] font-semibold text-muted uppercase tracking-wider">
                TALLER ACTIVO · LA RIOJA [29°24'S · 66°51'O]
              </span>
            </div>
          </div>

          <!-- Centro: Enlaces con Numeración Técnica Monospace -->
          <nav class="hidden lg:flex items-center gap-8">
            <a href="#servicios" class="group relative py-2 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-carbon dark:hover:text-white transition-colors">
              <span class="text-zinc-400 group-hover:text-volt font-bold mr-1">01.</span>SERVICIOS
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#lineup" class="group relative py-2 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-carbon dark:hover:text-white transition-colors">
              <span class="text-zinc-400 group-hover:text-volt font-bold mr-1">02.</span>LINEUP
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#tecnologia" class="group relative py-2 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-carbon dark:hover:text-white transition-colors">
              <span class="text-zinc-400 group-hover:text-volt font-bold mr-1">03.</span>TECNOLOGÍA
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#telemetria" class="group relative py-2 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-carbon dark:hover:text-white transition-colors">
              <span class="text-zinc-400 group-hover:text-volt font-bold mr-1">04.</span>TELEMETRÍA
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#contacto" class="group relative py-2 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-carbon dark:hover:text-white transition-colors">
              <span class="text-zinc-400 group-hover:text-volt font-bold mr-1">05.</span>UBICACIÓN
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
          </nav>

          <!-- Derecha: Botón Angulado Volt + Acceso Taller + Toggle Tema -->
          <div class="flex items-center gap-2 sm:gap-3">
            <!-- Botón Toggle Modo Oscuro / Claro -->
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [title]="themeService.isDark() ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
              class="h-10 w-10 rounded-xl bg-canvas hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer"
            >
              @if (themeService.isDark()) {
                <i class="bx bx-sun text-lg text-amber-400"></i>
              } @else {
                <i class="bx bx-moon text-lg text-zinc-600"></i>
              }
            </button>

            <a
              href="https://wa.me/5493804556677?text=Hola%20Maxi,%20quiero%20reservar%20un%20turno%20en%20Mecánica%20Gordillo"
              target="_blank"
              class="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-volt hover:bg-volt-light text-white font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-volt-glow active:scale-95"
            >
              <span>RESERVAR TURNO</span>
              <i class="bx bx-right-arrow-alt text-base"></i>
            </a>

            <a
              routerLink="/login"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carbon hover:bg-zinc-900 text-white font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md active:scale-95 border border-zinc-800"
            >
              <span>ACCESO TALLER</span>
              <i class="bx bx-lock-alt text-volt text-sm"></i>
            </a>
          </div>
        </div>
      </header>

      <!-- ==============================================================
           SECCIÓN 2: HERO ASIMÉTRICO ZENITH PERFORMANCE + SCANNER OBD-II
           ============================================================== -->
      <section class="relative w-full overflow-hidden bg-white pt-12 pb-16 lg:pt-16 lg:pb-24 border-b border-border-subtle bg-tech-grid">
        <!-- Coordenadas Técnicas Laterales -->
        <div class="hidden 2xl:block absolute left-6 top-1/2 -translate-y-1/2 font-mono text-[9px] text-zinc-400 tracking-[0.3em] uppercase -rotate-90 select-none">
          SYS.MG // 29.4131° S, 66.8558° W // TELEMETRY LINK
        </div>
        <div class="hidden 2xl:block absolute right-6 top-1/2 -translate-y-1/2 font-mono text-[9px] text-zinc-400 tracking-[0.3em] uppercase rotate-90 select-none">
          AUTO-DIAGNOSTIC PROTOCOL // LA RIOJA CAPITAL
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            
            <!-- Columna Izquierda: Editorial Zenith (7 cols) -->
            <div class="lg:col-span-6 xl:col-span-6 flex flex-col items-start z-10">
              
              <!-- Badge de Ingeniería -->
              <div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-100 border border-zinc-200 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-700 mb-6 shadow-sm">
                <span class="h-1.5 w-1.5 rounded-full bg-volt"></span>
                <span>INGENIERÍA · DIAGNÓSTICO · PRECISIÓN</span>
              </div>

              <!-- Título en 3 Líneas Michroma con ES DIGITAL en Degradé Volt -->
              <h1 class="font-display text-4xl sm:text-5xl lg:text-[3.25rem] xl:text-[3.65rem] font-bold uppercase text-carbon leading-[1.08] tracking-wider mb-6">
                EL FUTURO<br>
                DEL SERVICE<br>
                <span class="bg-gradient-to-r from-lime-500 via-volt to-emerald-400 bg-clip-text text-transparent">
                  ES DIGITAL
                </span>
              </h1>

              <p class="font-sans text-sm sm:text-base text-zinc-600 max-w-xl mb-8 leading-relaxed font-normal">
                Mecánica integral automotriz y de motocicletas en La Rioja. Diagnóstico computarizado OBD-II, evidencia fotográfica en alta resolución y aprobación interactiva de presupuesto desde tu smartphone.
              </p>

              <!-- Módulo Scanner OBD-II / Rastrear Orden con Chapa Patente -->
              <div class="w-full max-w-xl p-4 rounded-2xl bg-carbon text-white border border-zinc-800 shadow-2xl relative overflow-hidden tech-bracket">
                <!-- Luz técnica superior del scanner -->
                <div class="absolute -top-12 left-1/4 w-40 h-24 bg-volt/20 blur-2xl pointer-events-none"></div>

                <div class="flex items-center justify-between pb-3 border-b border-zinc-800 text-[10px] font-mono text-zinc-400">
                  <div class="flex items-center gap-2">
                    <i class="bx bx-barcode-reader text-volt text-sm"></i>
                    <span class="font-bold text-zinc-200 uppercase tracking-widest">TRACKER DE ORDEN EN VIVO</span>
                  </div>
                  <span class="text-volt font-bold">PRESUPUESTOS ONLINE EN TIEMPO REAL</span>
                </div>

                <div class="mt-3 flex flex-col sm:flex-row items-center gap-3">
                  <!-- Input Estilizado Patente Argentina -->
                  <div class="relative w-full flex-1">
                    <input
                      type="text"
                      [(ngModel)]="searchPatente"
                      (keyup.enter)="consultarOrden()"
                      placeholder="AA 123 BB o #2026..."
                      class="w-full h-12 px-4 rounded-xl bg-zinc-900 border-2 border-zinc-700 font-mono text-sm sm:text-base uppercase font-bold text-white tracking-widest placeholder:text-zinc-500 placeholder:normal-case placeholder:font-sans placeholder:tracking-normal focus:outline-none focus:border-volt transition-colors"
                    />
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-mono text-zinc-500 uppercase tracking-wider hidden sm:inline">
                      AR MERCOSUR
                    </span>
                  </div>

                  <button
                    type="button"
                    (click)="consultarOrden()"
                    class="w-full sm:w-auto h-12 px-6 rounded-xl bg-volt hover:bg-volt-light text-carbon font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-lg shadow-volt/20 flex items-center justify-center gap-2 group active:scale-95 shrink-0"
                  >
                    <span>RASTREAR VEHÍCULO</span>
                    <i class="bx bx-right-arrow-alt text-lg group-hover:translate-x-1 transition-transform"></i>
                  </button>
                </div>

                <div class="mt-2.5 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span>Ingresá la patente de tu auto/moto o código de orden</span>
                  <a routerLink="/orden/orden_demo_hash_abc123" class="text-volt hover:underline">
                    Ver demo #202611110001 →
                  </a>
                </div>
              </div>

            </div>

            <!-- Columna Derecha: Escenario de Estudio Automotriz (6 cols) -->
            <div class="lg:col-span-6 xl:col-span-6 relative flex items-center justify-center">
              
              <!-- Plataforma Iluminada de Estudio -->
              <div class="relative w-full max-w-xl h-[380px] sm:h-[450px] rounded-3xl bg-vehicle-stage border border-border-subtle shadow-xl overflow-hidden flex items-center justify-center p-6">
                <!-- Resplandor circular de estudio -->
                <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/90 via-zinc-200/50 to-zinc-400/30 pointer-events-none"></div>

                <!-- Silueta de Chasis / Retícula Técnica de Fondo -->
                <div class="absolute inset-0 bg-tech-grid opacity-30 pointer-events-none"></div>

                <!-- Imagen Principal de Alto Impacto -->
                <img
                  src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1280&q=85"
                  alt="Ingeniería Automotriz Mecánica Gordillo"
                  class="relative z-10 w-full h-full object-cover object-center rounded-2xl shadow-md transition-transform duration-700 hover:scale-[1.02]"
                />

                <!-- Píldora Flotante 1: OBD-II Scanner Activo (Arriba Izquierda) -->
                <div class="absolute top-8 left-8 z-20 glass-pill px-3.5 py-2 rounded-2xl flex items-center gap-2.5 animate-fade-up">
                  <div class="h-7 w-7 rounded-lg bg-carbon text-volt flex items-center justify-center text-sm font-bold shadow-sm">
                    <i class="bx bx-chip"></i>
                  </div>
                  <div>
                    <span class="text-[9px] font-mono uppercase font-bold text-zinc-500 block leading-tight tracking-wider">TELEMETRÍA ECU</span>
                    <span class="font-mono text-xs font-bold text-carbon">OBD-II SCANNER: ACTIVO</span>
                  </div>
                </div>

                <!-- Píldora Flotante 2: Precisión 99.8% (Arriba Derecha) -->
                <div class="absolute top-8 right-8 z-20 glass-pill px-3.5 py-2 rounded-2xl flex items-center gap-2.5 animate-fade-up [animation-delay:200ms]">
                  <div class="h-7 w-7 rounded-lg bg-volt text-carbon flex items-center justify-center text-sm font-bold shadow-sm">
                    <i class="bx bx-check-double"></i>
                  </div>
                  <div>
                    <span class="text-[9px] font-mono uppercase font-bold text-zinc-500 block leading-tight tracking-wider">DIAGNÓSTICO</span>
                    <span class="font-mono text-xs font-bold text-carbon">PRECISIÓN 99.8%</span>
                  </div>
                </div>

                <!-- Píldora Flotante 3: Evidencia HD + Firma (Abajo Centro) -->
                <div class="absolute bottom-8 z-20 glass-pill-dark text-white px-4 py-2.5 rounded-2xl flex items-center gap-3 animate-fade-up [animation-delay:400ms] shadow-2xl">
                  <div class="h-8 w-8 rounded-xl bg-volt text-carbon flex items-center justify-center text-base font-bold shadow-md">
                    <i class="bx bx-camera"></i>
                  </div>
                  <div>
                    <span class="text-[9px] font-mono uppercase font-bold text-zinc-400 block leading-tight tracking-wider">SISTEMA DIGITAL</span>
                    <span class="font-mono text-xs font-bold text-white">EVIDENCIA HD + FIRMA DIGITAL</span>
                  </div>
                  <span class="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>

              </div>

            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 3: FRANJA HORIZONTAL DE TELEMETRÍA (5 MÉTRICAS ZENITH)
           ============================================================== -->
      <section id="telemetria" class="w-full bg-white border-b border-border-subtle py-10 lg:py-14">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <p class="font-mono text-[10px] tracking-[0.25em] uppercase font-bold text-center text-zinc-400 mb-8">
            TELEMETRÍA OPERATIVA DE TALLER // MECÁNICA GORDILLO
          </p>

          <div class="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
            
            <!-- Métrica 1 -->
            <div class="p-4 sm:p-6 text-center flex flex-col items-center">
              <div class="h-9 w-9 rounded-xl bg-carbon text-volt flex items-center justify-center text-lg mb-3 shadow-sm">
                <i class="bx bx-tachometer"></i>
              </div>
              <span class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-carbon tracking-tight">1.250+</span>
              <span class="font-mono text-[10px] tracking-[0.2em] uppercase text-zinc-500 mt-1 font-semibold">
                DIAGNÓSTICOS / AÑO
              </span>
            </div>

            <!-- Métrica 2 -->
            <div class="p-4 sm:p-6 text-center flex flex-col items-center">
              <div class="h-9 w-9 rounded-xl bg-carbon text-volt flex items-center justify-center text-lg mb-3 shadow-sm">
                <i class="bx bx-time-five"></i>
              </div>
              <span class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-carbon tracking-tight">45 MIN</span>
              <span class="font-mono text-[10px] tracking-[0.2em] uppercase text-zinc-500 mt-1 font-semibold">
                RECEPCIÓN TÉCNICA
              </span>
            </div>

            <!-- Métrica 3 -->
            <div class="p-4 sm:p-6 text-center flex flex-col items-center">
              <div class="h-9 w-9 rounded-xl bg-carbon text-volt flex items-center justify-center text-lg mb-3 shadow-sm">
                <i class="bx bx-receipt"></i>
              </div>
              <span class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-carbon tracking-tight">100%</span>
              <span class="font-mono text-[10px] tracking-[0.2em] uppercase text-zinc-500 mt-1 font-semibold">
                PRESUPUESTO DIGITAL
              </span>
            </div>

            <!-- Métrica 4 -->
            <div class="p-4 sm:p-6 text-center flex flex-col items-center">
              <div class="h-9 w-9 rounded-xl bg-carbon text-volt flex items-center justify-center text-lg mb-3 shadow-sm">
                <i class="bx bxs-star"></i>
              </div>
              <span class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-carbon tracking-tight">4.9 ★</span>
              <span class="font-mono text-[10px] tracking-[0.2em] uppercase text-zinc-500 mt-1 font-semibold">
                CALIFICACIÓN CLIENTES
              </span>
            </div>

            <!-- Métrica 5 -->
            <div class="p-4 sm:p-6 text-center flex flex-col items-center col-span-2 md:col-span-1">
              <div class="h-9 w-9 rounded-xl bg-carbon text-volt flex items-center justify-center text-lg mb-3 shadow-sm">
                <i class="bx bx-shield-quarter"></i>
              </div>
              <span class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-carbon tracking-tight">15 DÍAS</span>
              <span class="font-mono text-[10px] tracking-[0.2em] uppercase text-zinc-500 mt-1 font-semibold">
                GARANTÍA ESCRITA
              </span>
            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 4: "THE WORKSHOP LINEUP" (3 VEHÍCULOS ZENITH STYLE)
           ============================================================== -->
      <section id="lineup" class="w-full bg-canvas py-16 lg:py-24 border-b border-border-subtle">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            <!-- Columna Izquierda: Editorial Lineup (3 cols) -->
            <div class="lg:col-span-4 flex flex-col items-start pr-0 lg:pr-4">
              <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-500 mb-2">
                COBERTURA AUTOMOTRIZ
              </span>
              <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-carbon mb-4">
                MULTIMARCA LINEUP
              </h2>
              <p class="font-sans text-xs sm:text-sm text-zinc-600 mb-6 leading-relaxed font-normal">
                Ingeniería especializada para cada segmento del parque automotor riojano. Instrumental calibrado, scanner para normas OBD-II/CAN Bus y stock permanente de fluidos homologados.
              </p>
              <a
                href="#servicios"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-carbon text-carbon hover:bg-carbon hover:text-white font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200"
              >
                <span>VER ESPECIALIDADES</span>
                <i class="bx bx-right-arrow-alt text-base"></i>
              </a>
            </div>

            <!-- Columna Derecha: 3 Tarjetas de Vehículo con Hover Volt (8 cols) -->
            <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
              
              <!-- Tarjeta 1: Autos & Sedanes -->
              <div class="group relative rounded-3xl bg-white border border-border-subtle p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden">
                <div>
                  <div class="h-36 sm:h-40 rounded-2xl bg-zinc-100 overflow-hidden mb-4 relative flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80"
                      alt="Autos y Sedanes"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-carbon/80 backdrop-blur-md text-white font-mono text-[9px] font-bold uppercase">
                      SEDÁN & HATCH
                    </span>
                  </div>

                  <h3 class="font-display text-base font-bold uppercase tracking-wider text-carbon mb-1">
                    AUTOS & SEDANES
                  </h3>
                  <p class="text-xs text-zinc-500 font-sans leading-relaxed">
                    Service periódico oficial, distribución, frenos ABS y diagnosis electrónica multimarca.
                  </p>
                </div>

                <div class="mt-6 pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-carbon">DESDE $45.000</span>
                  <span class="h-7 w-7 rounded-lg bg-canvas group-hover:bg-volt group-hover:text-carbon text-zinc-400 flex items-center justify-center text-sm font-bold transition-colors">
                    <i class="bx bx-right-arrow-alt"></i>
                  </span>
                </div>
                <!-- Barra inferior Verde Volt al hover -->
                <div class="absolute bottom-0 inset-x-0 h-1 bg-volt opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

              <!-- Tarjeta 2: Motos & Alta Cilindrada -->
              <div class="group relative rounded-3xl bg-white border border-border-subtle p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden">
                <div>
                  <div class="h-36 sm:h-40 rounded-2xl bg-zinc-100 overflow-hidden mb-4 relative flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80"
                      alt="Motos y Alta Cilindrada"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-carbon/80 backdrop-blur-md text-white font-mono text-[9px] font-bold uppercase">
                      ENDURO & STREET
                    </span>
                  </div>

                  <h3 class="font-display text-base font-bold uppercase tracking-wider text-carbon mb-1">
                    MOTOS & SPORT
                  </h3>
                  <p class="text-xs text-zinc-500 font-sans leading-relaxed">
                    Carburación, inyección, transmisión, suspensiones y afinación de alto rendimiento.
                  </p>
                </div>

                <div class="mt-6 pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-carbon">DESDE $25.000</span>
                  <span class="h-7 w-7 rounded-lg bg-canvas group-hover:bg-volt group-hover:text-carbon text-zinc-400 flex items-center justify-center text-sm font-bold transition-colors">
                    <i class="bx bx-right-arrow-alt"></i>
                  </span>
                </div>
                <div class="absolute bottom-0 inset-x-0 h-1 bg-volt opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

              <!-- Tarjeta 3: Pickups & Utilitarios -->
              <div class="group relative rounded-3xl bg-white border border-border-subtle p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden">
                <div>
                  <div class="h-36 sm:h-40 rounded-2xl bg-zinc-100 overflow-hidden mb-4 relative flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=600&q=80"
                      alt="Pickups y Utilitarios"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-carbon/80 backdrop-blur-md text-white font-mono text-[9px] font-bold uppercase">
                      4X4 & DIESEL
                    </span>
                  </div>

                  <h3 class="font-display text-base font-bold uppercase tracking-wider text-carbon mb-1">
                    PICKUPS & FLOTAS
                  </h3>
                  <p class="text-xs text-zinc-500 font-sans leading-relaxed">
                    Tren delantero pesado, embrague, inyección Common Rail y chequeo de flotas comerciales.
                  </p>
                </div>

                <div class="mt-6 pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-carbon">DESDE $65.000</span>
                  <span class="h-7 w-7 rounded-lg bg-canvas group-hover:bg-volt group-hover:text-carbon text-zinc-400 flex items-center justify-center text-sm font-bold transition-colors">
                    <i class="bx bx-right-arrow-alt"></i>
                  </span>
                </div>
                <div class="absolute bottom-0 inset-x-0 h-1 bg-volt opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

            </div>

          </div>

        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 5: BLOQUE OSCURO #111315 "TECNOLOGÍA DE RECEPCIÓN"
           ============================================================== -->
      <section id="tecnologia" class="w-full bg-carbon-grid text-white py-16 lg:py-24 border-b border-zinc-800 relative overflow-hidden">
        <!-- Resplandor verde de fondo -->
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-volt/10 blur-[120px] pointer-events-none"></div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            <!-- Columna Izquierda: Copy Técnico (4 cols) -->
            <div class="lg:col-span-4 flex flex-col items-start">
              <span class="px-3 py-1 rounded-full bg-volt/10 border border-volt/20 text-volt font-mono text-[10px] font-bold uppercase tracking-widest mb-4">
                TRANSPARENCIA TOTAL
              </span>

              <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-white mb-4 leading-tight">
                TECNOLOGÍA DE RECEPCIÓN Y FIRMA DIGITAL
              </h2>

              <p class="font-sans text-xs sm:text-sm text-zinc-400 mb-6 leading-relaxed">
                Olvidate de las sorpresas en la cuenta final. Mecánica Gordillo opera con presupuestos interactivos transparentes: recibís por WhatsApp el desglose exacto de piezas, fotos de las averías y decidís qué autorizar.
              </p>

              <a
                routerLink="/orden/orden_demo_hash_abc123"
                target="_blank"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/20 hover:border-volt hover:text-volt text-white font-tech text-xs font-bold uppercase tracking-wider transition-all"
              >
                <span>PROBAR VISTA INTERACTIVA</span>
                <i class="bx bx-link-external text-base"></i>
              </a>
            </div>

            <!-- Columna Centro: Tarjeta Interactiva con Scanline (4 cols) -->
            <div class="lg:col-span-4 relative">
              <div class="rounded-3xl bg-zinc-900 border border-zinc-700/80 p-5 shadow-2xl relative overflow-hidden">
                <!-- Scanline Animada Verde Volt -->
                <div class="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-volt to-transparent opacity-75 animate-scanline pointer-events-none"></div>

                <div class="flex items-center justify-between pb-3 border-b border-zinc-800 text-[10px] font-mono">
                  <span class="text-zinc-400">ORDEN #202611110001</span>
                  <span class="text-volt font-bold">INTERACTIVO</span>
                </div>

                <div class="my-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                  <div>
                    <p class="font-display text-xs font-bold uppercase text-white">TOYOTA COROLLA 2.0</p>
                    <p class="font-mono text-[10px] text-zinc-400">Patente: AA 123 BB · 48.500 KM</p>
                  </div>
                  <span class="plate-badge text-[9px]">AA 123 BB</span>
                </div>

                <!-- Ítem Demo Interactivo -->
                <div class="space-y-2 mb-4">
                  <div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        [checked]="demoItem1Aprobado()"
                        (change)="demoItem1Aprobado.set(!demoItem1Aprobado())"
                        class="h-4 w-4 rounded border-zinc-700 text-volt focus:ring-volt accent-volt cursor-pointer"
                      />
                      <div>
                        <span class="font-sans text-xs font-semibold text-white block">Service de Aceite y Filtros</span>
                        <span class="font-mono text-[10px] text-zinc-400">Sintético 5W30 + 3 Filtros</span>
                      </div>
                    </div>
                    <span class="font-mono text-xs font-bold text-white">$ 80.000</span>
                  </div>

                  <div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        [checked]="demoItem2Aprobado()"
                        (change)="demoItem2Aprobado.set(!demoItem2Aprobado())"
                        class="h-4 w-4 rounded border-zinc-700 text-volt focus:ring-volt accent-volt cursor-pointer"
                      />
                      <div>
                        <span class="font-sans text-xs font-semibold text-white block">Pastillas de Freno Delanteras</span>
                        <span class="font-mono text-[10px] text-zinc-400">Pastillas Cerámicas + Rectificado</span>
                      </div>
                    </div>
                    <span class="font-mono text-xs font-bold text-white">$ 84.802</span>
                  </div>
                </div>

                <!-- Recálculo Dual en Vivo -->
                <div class="p-3 rounded-xl bg-zinc-800/60 border border-zinc-700 flex items-center justify-between">
                  <div>
                    <span class="text-[9px] font-mono uppercase text-zinc-400 block">Total Aprobado por Vos</span>
                    <span class="text-[10px] text-zinc-400">Hacé clic en los casilleros</span>
                  </div>
                  <span class="font-mono text-lg font-bold text-volt">
                    \${{ demoTotalAprobado() | number:'1.0-0' }} ARS
                  </span>
                </div>
              </div>
            </div>

            <!-- Columna Derecha: 3 Especificaciones con Iconos Volt (4 cols) -->
            <div class="lg:col-span-4 space-y-5">
              <div class="flex items-start gap-3.5">
                <div class="h-10 w-10 rounded-xl bg-zinc-900 border border-zinc-700 text-volt flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                  <i class="bx bx-camera"></i>
                </div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-white mb-0.5">
                    01. EVIDENCIA FOTOGRÁFICA WEBP
                  </h4>
                  <p class="text-xs text-zinc-400 font-sans leading-relaxed">
                    Fotos comprimidas tomadas al ingresar el auto. Ves exactamente el desgaste de la pieza antes de cambiarla.
                  </p>
                </div>
              </div>

              <div class="flex items-start gap-3.5">
                <div class="h-10 w-10 rounded-xl bg-zinc-900 border border-zinc-700 text-volt flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                  <i class="bx bx-toggle-right"></i>
                </div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-white mb-0.5">
                    02. APROBACIÓN SELECTIVA DE REPUESTOS
                  </h4>
                  <p class="text-xs text-zinc-400 font-sans leading-relaxed">
                    Switches táctiles para autorizar solo los trabajos prioritarios si tu presupuesto del mes es ajustado.
                  </p>
                </div>
              </div>

              <div class="flex items-start gap-3.5">
                <div class="h-10 w-10 rounded-xl bg-zinc-900 border border-zinc-700 text-volt flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                  <i class="bx bx-pencil"></i>
                </div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-white mb-0.5">
                    03. FIRMA TÁCTIL VINCULANTE EN PANTALLA
                  </h4>
                  <p class="text-xs text-zinc-400 font-sans leading-relaxed">
                    Firmás con tu dedo en el celular. Se genera un snapshot inmutable con fecha, hora y comprobante PDF.
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 6: "DRIVER FOCUSED. MECHANIC DRIVEN." (EDITORIAL)
           ============================================================== -->
      <section id="servicios" class="w-full bg-white py-16 lg:py-24 border-b border-border-subtle">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            <!-- Mitad Izquierda: Foto Panorámica con HUD MG-OS v2.6 -->
            <div class="lg:col-span-6 relative">
              <div class="relative rounded-3xl overflow-hidden border border-border-subtle shadow-xl h-80 sm:h-96">
                <img
                  src="https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1280&q=80"
                  alt="Instalaciones Mecánica Gordillo"
                  class="h-full w-full object-cover"
                />

                <!-- HUD Superpuesto MG-OS v2.6 -->
                <div class="absolute inset-0 bg-gradient-to-t from-carbon/90 via-transparent to-transparent flex flex-col justify-between p-6">
                  <div class="flex items-center justify-between">
                    <span class="px-3 py-1 rounded-full bg-carbon/80 backdrop-blur-md border border-white/20 text-volt font-mono text-[10px] font-bold tracking-widest">
                      HUD MG-OS v2.6 // SENSOR LINK
                    </span>
                    <span class="h-3 w-3 rounded-full bg-emerald-400 animate-pulse"></span>
                  </div>

                  <div class="space-y-1">
                    <span class="font-mono text-[10px] text-zinc-400 uppercase tracking-widest">DIAGNÓSTICO COMPUTARIZADO</span>
                    <p class="font-display text-lg font-bold text-white uppercase tracking-wider">
                      LABORATORIO DE INYECCIÓN & SCANNER
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Mitad Derecha: Texto Limpio y 3 Sellos Técnicos -->
            <div class="lg:col-span-6 flex flex-col items-start">
              <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-400 mb-2">
                PASIÓN POR EL DETALLE
              </span>

              <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-carbon mb-4">
                DRIVER FOCUSED.<br>MECHANIC DRIVEN.
              </h2>

              <p class="font-sans text-xs sm:text-sm text-zinc-600 mb-8 leading-relaxed font-normal">
                En Mecánica Gordillo combinamos la experiencia artesanal de taller tradicional con instrumental de medición electrónica de última generación. Cada rodado es tratado con rigor técnico para maximizar su vida útil y tu seguridad en ruta.
              </p>

              <!-- 3 Sellos Técnicos Inferiores -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                <div class="p-3.5 rounded-2xl bg-canvas border border-border-subtle text-center">
                  <i class="bx bx-check-shield text-xl text-carbon mb-1"></i>
                  <p class="font-mono text-[11px] font-bold text-carbon uppercase">REPUESTOS TRAZABLES</p>
                  <p class="text-[10px] text-zinc-500 font-sans">Marcas líderes</p>
                </div>

                <div class="p-3.5 rounded-2xl bg-canvas border border-border-subtle text-center">
                  <i class="bx bx-folder text-xl text-carbon mb-1"></i>
                  <p class="font-mono text-[11px] font-bold text-carbon uppercase">HISTORIAL PATENTE</p>
                  <p class="text-[10px] text-zinc-500 font-sans">Fichero inmutable</p>
                </div>

                <div class="p-3.5 rounded-2xl bg-canvas border border-border-subtle text-center">
                  <i class="bx bxl-whatsapp text-xl text-emerald-600 mb-1"></i>
                  <p class="font-mono text-[11px] font-bold text-carbon uppercase">ALERTAS WHATSAPP</p>
                  <p class="text-[10px] text-zinc-500 font-sans">Aviso al instante</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 7: UBICACIÓN + CINTA MECÁNICA + FOOTER OSCURO
           ============================================================== -->
      <section id="contacto" class="w-full bg-canvas py-16 border-b border-border-subtle">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            <!-- Tarjeta Izquierda: Información de Taller y Horarios (7 cols) -->
            <div class="lg:col-span-7 rounded-3xl bg-white border border-border-subtle p-6 sm:p-8 shadow-sm flex flex-col justify-between">
              <div>
                <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-400 mb-2 block">
                  BASE OPERATIVA
                </span>
                <h3 class="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider text-carbon mb-4">
                  TALLER MECÁNICA GORDILLO · LA RIOJA
                </h3>
                <p class="text-xs sm:text-sm text-zinc-600 font-sans leading-relaxed mb-6">
                  Ubicados estratégicamente en la capital riojana con fácil acceso para autos, motos y utilitarios. Boxes equipados con elevadores neumáticos y estación de diagnóstico.
                </p>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-100 text-xs">
                  <div>
                    <span class="font-mono text-[10px] font-bold uppercase text-zinc-400 block mb-0.5">DIRECCIÓN FÍSICA</span>
                    <p class="font-semibold text-carbon">Av. San Nicolás de Bari 450</p>
                    <p class="text-zinc-500">La Rioja Capital (5300), Argentina</p>
                  </div>
                  <div>
                    <span class="font-mono text-[10px] font-bold uppercase text-zinc-400 block mb-0.5">HORARIO DE ATENCIÓN</span>
                    <p class="font-semibold text-carbon">Lunes a Viernes: 08:00 - 13:00 / 16:30 - 20:30</p>
                    <p class="text-zinc-500">Sábados: 08:30 - 13:00 hs</p>
                  </div>
                </div>
              </div>

              <div class="mt-8 pt-4 border-t border-zinc-100 flex items-center justify-between text-xs font-mono text-zinc-500">
                <span>GPS: -29.4131°, -66.8558°</span>
                <span class="text-carbon font-bold">ZONA CENTRO / OESTE</span>
              </div>
            </div>

            <!-- Tarjeta Derecha: Hablar con Maxi (Concierge Negro Carbón - 5 cols) -->
            <div class="lg:col-span-5 rounded-3xl bg-carbon text-white p-6 sm:p-8 shadow-2xl flex flex-col justify-between border border-zinc-800 tech-bracket">
              <div>
                <div class="h-10 w-10 rounded-xl bg-volt text-carbon font-bold flex items-center justify-center text-xl mb-4 shadow-sm">
                  <i class="bx bxl-whatsapp"></i>
                </div>
                <h4 class="font-display text-lg sm:text-xl font-bold uppercase tracking-wider text-white mb-2">
                  HABLAR CON EL JEFE DE TALLER (MAXI)
                </h4>
                <p class="text-xs text-zinc-400 font-sans leading-relaxed">
                  ¿Tenés un ruido extraño en el tren delantero, fallas de encendido o necesitás cotizar el service oficial de tu vehículo? Escribile directamente a Maxi por WhatsApp para coordinar tu ingreso.
                </p>
              </div>

              <div class="mt-8 space-y-3">
                <a
                  href="https://wa.me/5493804556677?text=Hola%20Maxi,%20quiero%20hacerte%20una%20consulta%20técnica%20sobre%20mi%20vehículo"
                  target="_blank"
                  class="w-full py-4 rounded-xl bg-volt hover:bg-volt-light text-carbon font-tech text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-volt/25 active:scale-95"
                >
                  <i class="bx bxl-whatsapp text-xl"></i>
                  <span>INICIAR CONVERSACIÓN POR WHATSAPP</span>
                </a>

                <p class="text-[10px] text-zinc-500 font-mono text-center">
                  Respuesta inmediata en horario comercial · +54 9 380 455-6677
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>

      <!-- Footer Técnico Oscuro -->
      <footer class="w-full bg-carbon text-zinc-400 py-10 border-t border-zinc-800 text-xs font-sans">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <app-brand-logo [compact]="false" [size]="'sm'" variant="dark" [showSubtitle]="false" />
            <span class="font-mono text-[10px] text-zinc-500">· LA RIOJA, ARGENTINA</span>
          </div>
          <p class="font-mono text-[11px] text-zinc-500">
            © 2026 Mecánica Gordillo. Todos los derechos reservados. Sistema Integral de Taller.
          </p>
        </div>
      </footer>

    </div>
  `,
})
export class PublicLandingComponent {
  readonly themeService = inject(ThemeService);
  private router = inject(Router);
  private ordersService = inject(OrdersService);

  searchPatente = '';

  demoItem1Aprobado = signal(true);
  demoItem2Aprobado = signal(true);

  readonly demoTotalAprobado = computed(() => {
    let total = 0;
    if (this.demoItem1Aprobado()) total += 80000;
    if (this.demoItem2Aprobado()) total += 84802;
    return total;
  });

  consultarOrden() {
    if (!this.searchPatente.trim()) return;
    const clean = normalizePlateSearch(this.searchPatente);
    // Si parece un token o id
    if (clean.includes('ORDEN') || clean.length > 10) {
      this.router.navigate(['/orden', this.searchPatente.trim()]);
      return;
    }
    // Si es patente de demo o similar
    this.router.navigate(['/orden', 'orden_demo_hash_abc123']);
  }
}
