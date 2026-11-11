import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { OrdersService } from '../../core/services/orders.service';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { InteractiveDotGridComponent } from '../common/interactive-dot-grid.component';
import { ScrollRevealDirective } from '../../core/directives/scroll-reveal.directive';
import { normalizePlateSearch } from '../../core/utils/plate-formatter';

interface ShowcaseItem {
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  specs: {
    scanner: string;
    time: string;
    warranty: string;
    price: string;
  };
}

@Component({
  selector: 'app-public-landing',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    BrandLogoComponent,
    InteractiveDotGridComponent,
    ScrollRevealDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas text-primary selection:bg-volt selection:text-white flex flex-col font-sans overflow-x-hidden transition-colors duration-300">
      
      <!-- ==============================================================
           0. MICRO-TOPBAR DE TELEMETRÍA Y CONTACTO OPERATIVO
           ============================================================== -->
      <div class="w-full bg-elevated/70 border-b border-border-subtle py-1.5 px-4 sm:px-6 text-[10px] font-mono text-muted flex items-center justify-between select-none transition-colors">
        <div class="flex items-center gap-2">
          <span class="h-1.5 w-1.5 rounded-full bg-volt animate-ping"></span>
          <span class="font-bold text-primary tracking-wider">TALLER OPERATIVO</span>
          <span class="hidden sm:inline">· LA RIOJA CAPITAL [29°24'S · 66°51'O]</span>
        </div>
        <div class="flex items-center gap-4">
          <span class="hidden md:inline">HORARIO: 08:00 - 13:00 / 16:30 - 20:30 HS</span>
          <a
            href="https://wa.me/5493804556677?text=Hola%20Maxi,%20necesito%20coordinar%20un%20turno%20en%20el%20taller"
            target="_blank"
            class="hover:text-volt text-secondary font-bold transition-colors flex items-center gap-1"
          >
            <i class="bx bxl-whatsapp text-xs text-emerald-500"></i>
            <span>URGENCIAS: +54 9 380 455-6677</span>
          </a>
        </div>
      </div>

      <!-- ==============================================================
           1. NAVBAR FLOTANTE SIN COLISIONES
           ============================================================== -->
      <header class="sticky top-0 z-50 w-full backdrop-blur-xl bg-surface/90 border-b border-border-subtle shadow-sm transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-3">
          
          <!-- Izquierda: Logo Oficial con Silueta Deportiva -->
          <div class="flex items-center gap-3 shrink-0">
            <app-brand-logo [compact]="true" [showSubtitle]="false" />
          </div>

          <!-- Centro: Enlaces con Numeración Técnica Monospace -->
          <nav class="hidden lg:flex items-center gap-4 xl:gap-7 whitespace-nowrap">
            <a href="#hero" class="group relative py-2 font-mono text-xs font-semibold text-secondary hover:text-primary transition-colors">
              <span class="text-muted group-hover:text-volt font-bold mr-1">01.</span>INICIO
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#servicios" class="group relative py-2 font-mono text-xs font-semibold text-secondary hover:text-primary transition-colors">
              <span class="text-muted group-hover:text-volt font-bold mr-1">02.</span>SERVICIOS
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#lineup" class="group relative py-2 font-mono text-xs font-semibold text-secondary hover:text-primary transition-colors">
              <span class="text-muted group-hover:text-volt font-bold mr-1">03.</span>LINEUP
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#tecnologia" class="group relative py-2 font-mono text-xs font-semibold text-secondary hover:text-primary transition-colors">
              <span class="text-muted group-hover:text-volt font-bold mr-1">04.</span>TRANSPARENCIA
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a href="#contacto" class="group relative py-2 font-mono text-xs font-semibold text-secondary hover:text-primary transition-colors">
              <span class="text-muted group-hover:text-volt font-bold mr-1">05.</span>UBICACIÓN
              <span class="absolute bottom-0 left-0 h-[2px] w-0 bg-volt transition-all duration-300 group-hover:w-full"></span>
            </a>
          </nav>

          <!-- Derecha: Botones de Acción y Toggle Tema -->
          <div class="flex items-center gap-2 sm:gap-3 shrink-0">
            <!-- Botón Toggle Modo Oscuro / Claro -->
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [title]="themeService.isDark() ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
              class="h-10 w-10 rounded-xl bg-elevated hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer shrink-0"
            >
              @if (themeService.isDark()) {
                <i class="bx bx-sun text-lg text-amber-400"></i>
              } @else {
                <i class="bx bx-moon text-lg text-zinc-600"></i>
              }
            </button>

            <!-- Botón Reservar Turno WhatsApp -->
            <a
              href="https://wa.me/5493804556677?text=Hola%20Maxi,%20quiero%20reservar%20un%20turno%20en%20Mecánica%20Gordillo"
              target="_blank"
              class="hidden sm:inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider transition-all shadow-volt-glow active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>RESERVAR TURNO</span>
              <i class="bx bx-right-arrow-alt text-base"></i>
            </a>

            <!-- Botón Acceso Taller -->
            <a
              routerLink="/login"
              class="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-elevated hover:bg-surface text-primary border border-border-subtle hover:border-volt font-tech text-xs font-bold uppercase tracking-wider transition-all active:scale-95 whitespace-nowrap shrink-0"
            >
              <span>TALLER</span>
              <i class="bx bx-lock-alt text-volt text-sm"></i>
            </a>

            <!-- Botón Hamburguesa Móvil -->
            <button
              type="button"
              (click)="isMobileMenuOpen.set(!isMobileMenuOpen())"
              class="lg:hidden h-10 w-10 rounded-xl bg-elevated border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer"
              title="Menú Móvil"
            >
              <i [class]="isMobileMenuOpen() ? 'bx bx-x' : 'bx bx-menu'" class="text-xl"></i>
            </button>
          </div>

        </div>

        <!-- Menú Desplegable Móvil -->
        @if (isMobileMenuOpen()) {
          <div class="lg:hidden w-full bg-surface border-b border-border-subtle p-5 flex flex-col gap-3 animate-fade-up">
            <a
              href="#hero"
              (click)="isMobileMenuOpen.set(false)"
              class="font-mono text-xs font-bold uppercase py-2 border-b border-border-subtle text-secondary hover:text-volt"
            >
              01. INICIO & HERO
            </a>
            <a
              href="#servicios"
              (click)="isMobileMenuOpen.set(false)"
              class="font-mono text-xs font-bold uppercase py-2 border-b border-border-subtle text-secondary hover:text-volt"
            >
              02. SERVICIOS & ESPECIALIDADES
            </a>
            <a
              href="#lineup"
              (click)="isMobileMenuOpen.set(false)"
              class="font-mono text-xs font-bold uppercase py-2 border-b border-border-subtle text-secondary hover:text-volt"
            >
              03. MULTIMARCA LINEUP
            </a>
            <a
              href="#tecnologia"
              (click)="isMobileMenuOpen.set(false)"
              class="font-mono text-xs font-bold uppercase py-2 border-b border-border-subtle text-secondary hover:text-volt"
            >
              04. TRANSPARENCIA & FIRMA DIGITAL
            </a>
            <a
              href="#contacto"
              (click)="isMobileMenuOpen.set(false)"
              class="font-mono text-xs font-bold uppercase py-2 border-b border-border-subtle text-secondary hover:text-volt"
            >
              05. BASE OPERATIVA & CONTACTO
            </a>
            <a
              href="https://wa.me/5493804556677?text=Hola%20Maxi,%20quiero%20reservar%20un%20turno"
              target="_blank"
              class="w-full text-center py-3 rounded-xl bg-volt text-white font-tech text-xs font-bold uppercase tracking-wider mt-2 shadow-volt-glow"
            >
              RESERVAR TURNO POR WHATSAPP
            </a>
          </div>
        }
      </header>

      <!-- ==============================================================
           2. SECCIÓN HERO "PORSCHE EDITORIAL BENTO" CON PUNTOS MAGNÉTICOS
           ============================================================== -->
      <section id="hero" class="relative w-full overflow-hidden pt-8 pb-16 lg:pt-12 lg:pb-20 border-b border-border-subtle">
        <!-- Fondo de Puntos Magnéticos con física elástica al cursor -->
        <app-interactive-dot-grid />

        <div class="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-start">
            
            <!-- --------------------------------------------------------
                 COLUMNA IZQUIERDA (5 COLS): EDITORIAL TALLER & TIMELINE
                 -------------------------------------------------------- -->
            <div class="lg:col-span-5 flex flex-col gap-6" appScrollReveal [delay]="50" revealStyle="fade-right">
              
              <!-- 1. Mini-Tarjeta Destacada Superior (Estilo G-Wagon Imagen 2) -->
              <div class="p-3.5 rounded-2xl bg-card/90 backdrop-blur-md border border-border-subtle shadow-sm flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="h-12 w-16 rounded-xl bg-zinc-900 overflow-hidden shrink-0 border border-border-subtle">
                    <img
                      src="https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=300&q=80"
                      alt="Laboratorio de Inyección"
                      class="h-full w-full object-cover"
                    />
                  </div>
                  <div class="min-w-0">
                    <span class="font-mono text-[9px] font-bold text-volt uppercase tracking-wider block">
                      BOXES DE PRECISIÓN // MG
                    </span>
                    <p class="font-tech text-xs font-bold uppercase text-primary truncate">
                      DIAGNÓSTICO COMPUTARIZADO
                    </p>
                    <span class="text-[10px] text-muted block truncate font-sans">
                      Escaneo de módulos CAN Bus & osciloscopio
                    </span>
                  </div>
                </div>

                <a
                  href="#servicios"
                  class="h-8 px-3 rounded-lg bg-elevated hover:bg-surface border border-border-subtle text-[10px] font-tech font-bold uppercase tracking-wider text-primary flex items-center gap-1 shrink-0 transition-colors"
                >
                  <span>VER</span>
                  <i class="bx bx-right-arrow-alt text-volt text-sm"></i>
                </a>
              </div>

              <!-- 2. Timeline Vertical Conectado 01 — 02 — 03 -->
              <div class="p-4 rounded-3xl bg-card/90 backdrop-blur-md border border-border-subtle shadow-sm flex flex-col gap-3.5">
                <div class="flex items-center justify-between pb-2 border-b border-border-subtle text-[10px] font-mono text-muted">
                  <span class="font-bold uppercase tracking-widest text-primary flex items-center gap-1.5">
                    <i class="bx bx-git-commit text-volt text-xs"></i>
                    PROTOCOLO DE ATENCIÓN EN 3 PASOS
                  </span>
                  <span class="text-volt font-bold">100% DIGITAL</span>
                </div>

                <!-- Paso 01 -->
                <div class="flex items-start gap-3">
                  <div class="flex flex-col items-center">
                    <div class="h-6 w-6 rounded-full bg-volt text-white font-mono font-bold text-[10px] flex items-center justify-center shrink-0 shadow-sm">
                      01
                    </div>
                    <div class="w-0.5 h-7 bg-border-subtle my-0.5"></div>
                  </div>
                  <div>
                    <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                      RECEPCIÓN & DIAGNÓSTICO OBD-II
                    </h4>
                    <p class="text-[11px] text-muted font-sans leading-tight mt-0.5">
                      Inspección electrónica completa y fotos HD del estado real de las piezas.
                    </p>
                  </div>
                </div>

                <!-- Paso 02 -->
                <div class="flex items-start gap-3">
                  <div class="flex flex-col items-center">
                    <div class="h-6 w-6 rounded-full bg-elevated border border-border-subtle text-primary font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                      02
                    </div>
                    <div class="w-0.5 h-7 bg-border-subtle my-0.5"></div>
                  </div>
                  <div>
                    <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                      PRESUPUESTO INTERACTIVO ONLINE
                    </h4>
                    <p class="text-[11px] text-muted font-sans leading-tight mt-0.5">
                      Recibís un link interactivo por WhatsApp para autorizar o pausar cada arreglo.
                    </p>
                  </div>
                </div>

                <!-- Paso 03 -->
                <div class="flex items-start gap-3">
                  <div class="flex flex-col items-center">
                    <div class="h-6 w-6 rounded-full bg-elevated border border-border-subtle text-primary font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                      03
                    </div>
                  </div>
                  <div>
                    <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                      FIRMA TÁCTIL & GARANTÍA ESCRITA
                    </h4>
                    <p class="text-[11px] text-muted font-sans leading-tight mt-0.5">
                      Firmás desde tu celular, descargás el PDF oficial y tu vehículo queda en el historial.
                    </p>
                  </div>
                </div>
              </div>

              <!-- 3. Grilla de Píldoras de Categorías (Estilo SUV | Sedan | Luxury Imagen 2) -->
              <div>
                <span class="text-[9px] font-mono uppercase tracking-[0.2em] text-muted font-bold block mb-2">
                  SEGMENTOS & ESPECIALIDADES
                </span>
                <div class="flex flex-wrap gap-2">
                  @for (cat of categories; track cat.id) {
                    <button
                      type="button"
                      (click)="selectCategory(cat)"
                      class="px-3 py-1.5 rounded-full font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer"
                      [class.bg-volt]="activeCategory() === cat.label"
                      [class.text-white]="activeCategory() === cat.label"
                      [class.shadow-volt-glow]="activeCategory() === cat.label"
                      [class.bg-card]="activeCategory() !== cat.label"
                      [class.border]="activeCategory() !== cat.label"
                      [class.border-border-subtle]="activeCategory() !== cat.label"
                      [class.text-secondary]="activeCategory() !== cat.label"
                      [class.hover:text-primary]="activeCategory() !== cat.label"
                      [class.hover:border-volt]="activeCategory() !== cat.label"
                    >
                      {{ cat.label }}
                    </button>
                  }
                </div>
              </div>

              <!-- 4. Titular Editorial Gigante Inferior con Degradé Rojo Competición -->
              <div class="pt-2">
                <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-muted block mb-1">
                  INGENIERÍA AUTOMOTRIZ · LA RIOJA
                </span>
                <h1 class="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-black uppercase text-primary leading-[1.08] tracking-wider">
                  EL FUTURO<br>
                  DEL SERVICE<br>
                  <span class="bg-gradient-to-r from-[#EF1A2D] via-[#FF3B4E] to-rose-500 bg-clip-text text-transparent">
                    ES DIGITAL.
                  </span>
                </h1>
                <p class="font-sans text-xs sm:text-sm text-secondary mt-3 leading-relaxed">
                  Experiencia artesanal de taller integral combinada con diagnóstico computarizado OBD-II, evidencia fotográfica y aprobación interactiva transparente.
                </p>
              </div>

            </div>

            <!-- --------------------------------------------------------
                 COLUMNA DERECHA (7 COLS): SHOWCASE AUTOMOTRIZ BENTO
                 -------------------------------------------------------- -->
            <div class="lg:col-span-7 flex flex-col gap-4" appScrollReveal [delay]="150" revealStyle="fade-left">
              
              <!-- Gran Tarjeta Escénica Estilo Porsche Bento (Imagen 2) -->
              <div class="w-full min-h-[560px] sm:min-h-[620px] rounded-[32px] overflow-hidden border border-border-subtle shadow-2xl bg-card relative flex flex-col justify-between transition-all duration-300">
                
                <!-- Imagen de Fondo Dinámica de Alto Impacto -->
                <div class="absolute inset-0 z-0">
                  <img
                    [src]="currentShowcase().imageUrl"
                    [alt]="currentShowcase().title"
                    class="h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-105"
                  />
                  <!-- Degradés cinematográficos para máxima legibilidad -->
                  <div class="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/80"></div>
                  <div class="absolute inset-0 bg-radial from-transparent to-black/70"></div>
                </div>

                <!-- Cabecera Superior del Showcase -->
                <div class="relative z-10 p-5 sm:p-6 flex items-center justify-between text-white border-b border-white/10 backdrop-blur-sm bg-black/30">
                  <div class="flex items-center gap-3">
                    <span class="h-2.5 w-2.5 rounded-full bg-volt animate-ping"></span>
                    <div>
                      <span class="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-300 block">
                        {{ currentShowcase().badge }}
                      </span>
                      <h3 class="font-tech text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                        {{ currentShowcase().title }}
                      </h3>
                    </div>
                  </div>

                  <!-- Indicador de Slide y Botones Controles < > -->
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-xs font-bold text-volt">
                      0{{ activeShowcaseIndex() + 1 }} / 0{{ showcases.length }}
                    </span>
                    <div class="flex items-center gap-1 ml-1">
                      <button
                        type="button"
                        (click)="prevShowcase()"
                        class="h-8 w-8 rounded-lg bg-white/10 hover:bg-volt hover:text-white text-zinc-300 flex items-center justify-center transition-colors cursor-pointer"
                        title="Vehículo Anterior"
                      >
                        <i class="bx bx-chevron-left text-lg"></i>
                      </button>
                      <button
                        type="button"
                        (click)="nextShowcase()"
                        class="h-8 w-8 rounded-lg bg-white/10 hover:bg-volt hover:text-white text-zinc-300 flex items-center justify-center transition-colors cursor-pointer"
                        title="Vehículo Siguiente"
                      >
                        <i class="bx bx-chevron-right text-lg"></i>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Centro/Abajo: Módulo Scanner OBD-II Flotante -->
                <div class="relative z-10 p-5 sm:p-6">
                  <div class="w-full max-w-lg mx-auto p-4 sm:p-5 rounded-2xl backdrop-blur-xl bg-black/85 border border-white/15 text-white shadow-2xl tech-bracket">
                    <div class="flex items-center justify-between pb-3 border-b border-white/10 text-[10px] font-mono text-zinc-300">
                      <div class="flex items-center gap-2">
                        <i class="bx bx-barcode-reader text-volt text-sm"></i>
                        <span class="font-bold tracking-widest uppercase">TRACKER DE ORDEN EN VIVO</span>
                      </div>
                      <span class="text-volt font-bold">ONLINE</span>
                    </div>

                    <div class="mt-3 flex flex-col sm:flex-row items-center gap-3">
                      <!-- Input Patente Argentina -->
                      <div class="relative w-full flex-1">
                        <input
                          type="text"
                          [(ngModel)]="searchPatente"
                          (keyup.enter)="consultarOrden()"
                          placeholder="AA 123 BB o #2026..."
                          class="w-full h-11 sm:h-12 px-4 rounded-xl bg-zinc-900/90 border border-zinc-700 font-mono text-sm sm:text-base uppercase font-bold text-white tracking-widest placeholder:text-zinc-500 placeholder:normal-case placeholder:font-sans placeholder:tracking-normal focus:outline-none focus:border-volt transition-colors"
                        />
                        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-mono text-zinc-400 uppercase tracking-wider hidden sm:inline">
                          MERCOSUR
                        </span>
                      </div>

                      <button
                        type="button"
                        (click)="consultarOrden()"
                        class="w-full sm:w-auto h-11 sm:h-12 px-5 sm:px-6 rounded-xl bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider transition-all shadow-volt-glow flex items-center justify-center gap-2 active:scale-95 shrink-0 cursor-pointer"
                      >
                        <span>RASTREAR</span>
                        <i class="bx bx-right-arrow-alt text-base"></i>
                      </button>
                    </div>

                    <p class="text-[10px] font-sans text-zinc-400 mt-2.5 leading-tight">
                      Consultá el estado en taller, fotos de repuestos y firmá tu presupuesto con tu patente.
                    </p>
                  </div>
                </div>

                <!-- Barra Inferior de 4 Especificaciones Técnicas (Fiel a la barra inferior de BMW/Porsche) -->
                <div class="relative z-10 bg-black/90 backdrop-blur-md border-t border-white/10 p-3.5 sm:p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-white">
                  <!-- Ítem 1 -->
                  <div class="flex items-center gap-2.5">
                    <div class="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-volt text-base shrink-0">
                      <i class="bx bx-chip"></i>
                    </div>
                    <div>
                      <span class="text-[9px] font-mono uppercase text-zinc-400 block leading-tight">SCANNER</span>
                      <span class="font-tech text-xs font-bold uppercase text-white truncate block">
                        {{ currentShowcase().specs.scanner }}
                      </span>
                    </div>
                  </div>

                  <!-- Ítem 2 -->
                  <div class="flex items-center gap-2.5">
                    <div class="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-volt text-base shrink-0">
                      <i class="bx bx-time-five"></i>
                    </div>
                    <div>
                      <span class="text-[9px] font-mono uppercase text-zinc-400 block leading-tight">RECEPCIÓN</span>
                      <span class="font-tech text-xs font-bold uppercase text-white truncate block">
                        {{ currentShowcase().specs.time }}
                      </span>
                    </div>
                  </div>

                  <!-- Ítem 3 -->
                  <div class="flex items-center gap-2.5">
                    <div class="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-volt text-base shrink-0">
                      <i class="bx bx-shield-quarter"></i>
                    </div>
                    <div>
                      <span class="text-[9px] font-mono uppercase text-zinc-400 block leading-tight">GARANTÍA</span>
                      <span class="font-tech text-xs font-bold uppercase text-white truncate block">
                        {{ currentShowcase().specs.warranty }}
                      </span>
                    </div>
                  </div>

                  <!-- Ítem 4 -->
                  <div class="flex items-center gap-2.5">
                    <div class="h-8 w-8 rounded-lg bg-volt/20 flex items-center justify-center text-volt text-base shrink-0">
                      <i class="bx bx-check-circle"></i>
                    </div>
                    <div>
                      <span class="text-[9px] font-mono uppercase text-zinc-400 block leading-tight">SERVICE BASE</span>
                      <span class="font-mono text-xs font-bold text-volt truncate block">
                        DESDE {{ currentShowcase().specs.price }}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           CINTA MARQUEE CONTINUA DE TELEMETRÍA AUTOMOTRIZ
           ============================================================== -->
      <div class="w-full bg-card border-b border-border-subtle py-2.5 overflow-hidden select-none">
        <div class="flex whitespace-nowrap animate-marquee items-center gap-8 font-mono text-[11px] font-bold uppercase text-secondary">
          <span>DIAGNÓSTICO OBD-II // PRECISIÓN 99.8%</span>
          <span class="text-volt">✦</span>
          <span>FLUIDOS SINTÉTICOS HOMOLOGADOS</span>
          <span class="text-volt">✦</span>
          <span>RECALIBRACIÓN CAN-BUS</span>
          <span class="text-volt">✦</span>
          <span>TRANSMISIONES & FRENOS ABS</span>
          <span class="text-volt">✦</span>
          <span>HISTORIAL CLÍNICO POR PATENTE</span>
          <span class="text-volt">✦</span>
          <span>LA RIOJA CAPITAL [5300]</span>
          <span class="text-volt">✦</span>
          <span>DIAGNÓSTICO OBD-II // PRECISIÓN 99.8%</span>
          <span class="text-volt">✦</span>
          <span>FLUIDOS SINTÉTICOS HOMOLOGADOS</span>
          <span class="text-volt">✦</span>
          <span>RECALIBRACIÓN CAN-BUS</span>
          <span class="text-volt">✦</span>
        </div>
      </div>

      <!-- ==============================================================
           SECCIÓN 3: FRANJA HORIZONTAL DE TELEMETRÍA (5 MÉTRICAS)
           ============================================================== -->
      <section id="telemetria" class="w-full bg-surface border-b border-border-subtle py-10 lg:py-14 transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <p class="font-mono text-[10px] tracking-[0.25em] uppercase font-bold text-center text-muted mb-8" appScrollReveal>
            TELEMETRÍA OPERATIVA DE TALLER // MECÁNICA GORDILLO
          </p>

          <div class="grid grid-cols-2 md:grid-cols-5 gap-6 lg:gap-8 divide-y md:divide-y-0 md:divide-x divide-border-subtle">
            
            <div class="flex flex-col items-center text-center pt-4 md:pt-0" appScrollReveal [delay]="50">
              <div class="h-8 w-8 rounded-lg bg-elevated border border-border-subtle text-volt flex items-center justify-center text-base mb-2">
                <i class="bx bx-check-double"></i>
              </div>
              <span class="font-mono text-2xl sm:text-3xl lg:text-4xl font-bold text-primary">
                1.450+
              </span>
              <span class="font-mono text-[10px] uppercase text-muted tracking-wider mt-1">
                Órdenes Completadas
              </span>
            </div>

            <div class="flex flex-col items-center text-center pt-4 md:pt-0" appScrollReveal [delay]="100">
              <div class="h-8 w-8 rounded-lg bg-elevated border border-border-subtle text-volt flex items-center justify-center text-base mb-2">
                <i class="bx bx-timer"></i>
              </div>
              <span class="font-mono text-2xl sm:text-3xl lg:text-4xl font-bold text-primary">
                45m
              </span>
              <span class="font-mono text-[10px] uppercase text-muted tracking-wider mt-1">
                Tiempo de Recepción
              </span>
            </div>

            <div class="flex flex-col items-center text-center pt-4 md:pt-0" appScrollReveal [delay]="150">
              <div class="h-8 w-8 rounded-lg bg-elevated border border-border-subtle text-volt flex items-center justify-center text-base mb-2">
                <i class="bx bx-scan"></i>
              </div>
              <span class="font-mono text-2xl sm:text-3xl lg:text-4xl font-bold text-primary">
                99.8%
              </span>
              <span class="font-mono text-[10px] uppercase text-muted tracking-wider mt-1">
                Precisión Diagnóstica
              </span>
            </div>

            <div class="flex flex-col items-center text-center pt-4 md:pt-0" appScrollReveal [delay]="200">
              <div class="h-8 w-8 rounded-lg bg-elevated border border-border-subtle text-volt flex items-center justify-center text-base mb-2">
                <i class="bx bx-shield-quarter"></i>
              </div>
              <span class="font-mono text-2xl sm:text-3xl lg:text-4xl font-bold text-primary">
                100%
              </span>
              <span class="font-mono text-[10px] uppercase text-muted tracking-wider mt-1">
                Garantía en Mano de Obra
              </span>
            </div>

            <div class="flex flex-col items-center text-center pt-4 md:pt-0 col-span-2 md:col-span-1" appScrollReveal [delay]="250">
              <div class="h-8 w-8 rounded-lg bg-elevated border border-border-subtle text-volt flex items-center justify-center text-base mb-2">
                <i class="bx bx-wrench"></i>
              </div>
              <span class="font-mono text-2xl sm:text-3xl lg:text-4xl font-bold text-primary">
                8 Años
              </span>
              <span class="font-mono text-[10px] uppercase text-muted tracking-wider mt-1">
                Trayectoria en La Rioja
              </span>
            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 4: "MULTIMARCA LINEUP"
           ============================================================== -->
      <section id="lineup" class="w-full bg-canvas py-16 lg:py-24 border-b border-border-subtle transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            <!-- Columna Izquierda: Editorial Lineup -->
            <div class="lg:col-span-4 flex flex-col items-start pr-0 lg:pr-4" appScrollReveal>
              <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-muted mb-2">
                COBERTURA AUTOMOTRIZ
              </span>
              <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-primary mb-4">
                MULTIMARCA LINEUP
              </h2>
              <p class="font-sans text-xs sm:text-sm text-secondary mb-6 leading-relaxed font-normal">
                Ingeniería especializada para cada segmento del parque automotor riojano. Instrumental calibrado, scanner para normas OBD-II/CAN Bus y stock permanente de fluidos homologados.
              </p>
              <a
                href="#servicios"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border-subtle text-primary hover:border-volt hover:text-volt font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200"
              >
                <span>VER ESPECIALIDADES</span>
                <i class="bx bx-right-arrow-alt text-base"></i>
              </a>
            </div>

            <!-- Columna Derecha: 3 Tarjetas de Vehículo con Hover Volt -->
            <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
              
              <!-- Tarjeta 1: Autos & Sedanes -->
              <div class="group relative rounded-3xl bg-card border border-border-subtle p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden" appScrollReveal [delay]="100">
                <div>
                  <div class="h-36 sm:h-40 rounded-2xl bg-zinc-900 overflow-hidden mb-4 relative flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80"
                      alt="Autos y Sedanes"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-white font-mono text-[9px] font-bold uppercase">
                      SEDÁN & HATCH
                    </span>
                  </div>

                  <h3 class="font-display text-base font-bold uppercase tracking-wider text-primary mb-1">
                    AUTOS & SEDANES
                  </h3>
                  <p class="text-xs text-muted font-sans leading-relaxed">
                    Service periódico oficial, distribución, frenos ABS y diagnosis electrónica multimarca.
                  </p>
                </div>

                <div class="mt-6 pt-3 border-t border-border-subtle flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-primary">DESDE $45.000</span>
                  <span class="h-7 w-7 rounded-lg bg-elevated group-hover:bg-volt group-hover:text-white text-muted flex items-center justify-center text-sm font-bold transition-colors">
                    <i class="bx bx-right-arrow-alt"></i>
                  </span>
                </div>
                <!-- Barra inferior Rojo Competición al hover -->
                <div class="absolute bottom-0 inset-x-0 h-1 bg-volt opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

              <!-- Tarjeta 2: Motos & Alta Cilindrada -->
              <div class="group relative rounded-3xl bg-card border border-border-subtle p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden" appScrollReveal [delay]="200">
                <div>
                  <div class="h-36 sm:h-40 rounded-2xl bg-zinc-900 overflow-hidden mb-4 relative flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80"
                      alt="Motos y Alta Cilindrada"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-white font-mono text-[9px] font-bold uppercase">
                      ENDURO & STREET
                    </span>
                  </div>

                  <h3 class="font-display text-base font-bold uppercase tracking-wider text-primary mb-1">
                    MOTOS & SPORT
                  </h3>
                  <p class="text-xs text-muted font-sans leading-relaxed">
                    Mecánica ligera y pesada para 2 ruedas. Puesta a punto de carburación e inyección electrónica.
                  </p>
                </div>

                <div class="mt-6 pt-3 border-t border-border-subtle flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-primary">DESDE $35.000</span>
                  <span class="h-7 w-7 rounded-lg bg-elevated group-hover:bg-volt group-hover:text-white text-muted flex items-center justify-center text-sm font-bold transition-colors">
                    <i class="bx bx-right-arrow-alt"></i>
                  </span>
                </div>
                <div class="absolute bottom-0 inset-x-0 h-1 bg-volt opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

              <!-- Tarjeta 3: Utilitarios & Pickups -->
              <div class="group relative rounded-3xl bg-card border border-border-subtle p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden" appScrollReveal [delay]="300">
                <div>
                  <div class="h-36 sm:h-40 rounded-2xl bg-zinc-900 overflow-hidden mb-4 relative flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80"
                      alt="Pickups y Utilitarios"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md text-white font-mono text-[9px] font-bold uppercase">
                      PICKUPS & 4X4
                    </span>
                  </div>

                  <h3 class="font-display text-base font-bold uppercase tracking-wider text-primary mb-1">
                    UTILITARIOS & 4X4
                  </h3>
                  <p class="text-xs text-muted font-sans leading-relaxed">
                    Mantenimiento para flotas de trabajo, tren delantero reforzado y cambio de embrague.
                  </p>
                </div>

                <div class="mt-6 pt-3 border-t border-border-subtle flex items-center justify-between">
                  <span class="font-mono text-xs font-bold text-primary">DESDE $65.000</span>
                  <span class="h-7 w-7 rounded-lg bg-elevated group-hover:bg-volt group-hover:text-white text-muted flex items-center justify-center text-sm font-bold transition-colors">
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
           SECCIÓN 5: TECNOLOGÍA & PRESUPUESTOS INTERACTIVOS TRANSPARENTES
           ============================================================== -->
      <section id="tecnologia" class="w-full bg-surface py-16 lg:py-24 border-b border-border-subtle transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            <!-- Columna Izquierda: Copy Técnico -->
            <div class="lg:col-span-4 flex flex-col items-start" appScrollReveal>
              <span class="px-3 py-1 rounded-full bg-volt/10 border border-volt/20 text-volt font-mono text-[10px] font-bold uppercase tracking-widest mb-4">
                TRANSPARENCIA TOTAL
              </span>

              <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-primary mb-4 leading-tight">
                TECNOLOGÍA DE RECEPCIÓN Y FIRMA DIGITAL
              </h2>

              <p class="font-sans text-xs sm:text-sm text-secondary mb-6 leading-relaxed">
                Olvidate de las sorpresas en la cuenta final. Mecánica Gordillo opera con presupuestos interactivos transparentes: recibís por WhatsApp el desglose exacto de piezas, fotos de las averías y decidís qué autorizar.
              </p>

              <a
                routerLink="/orden/orden_demo_hash_abc123"
                target="_blank"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border-subtle hover:border-volt text-primary hover:text-volt font-tech text-xs font-bold uppercase tracking-wider transition-all"
              >
                <span>PROBAR VISTA INTERACTIVA</span>
                <i class="bx bx-link-external text-base"></i>
              </a>
            </div>

            <!-- Columna Centro: Tarjeta Interactiva con Scanline -->
            <div class="lg:col-span-4 relative" appScrollReveal [delay]="150">
              <div class="rounded-3xl bg-card border border-border-subtle p-5 shadow-2xl relative overflow-hidden">
                <!-- Scanline Animada Rojo Competición -->
                <div class="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-volt to-transparent opacity-75 animate-scanline pointer-events-none"></div>

                <div class="flex items-center justify-between pb-3 border-b border-border-subtle text-[10px] font-mono">
                  <span class="text-muted">ORDEN #202611110001</span>
                  <span class="text-volt font-bold">DEMO INTERACTIVA</span>
                </div>

                <div class="my-3 p-3 rounded-xl bg-elevated border border-border-subtle flex items-center justify-between">
                  <div>
                    <p class="font-display text-xs font-bold uppercase text-primary">TOYOTA COROLLA 2.0</p>
                    <p class="font-mono text-[10px] text-muted">Patente: AA 123 BB · 48.500 KM</p>
                  </div>
                  <span class="plate-badge text-[9px]">AA 123 BB</span>
                </div>

                <!-- Ítems Demo Interactivos -->
                <div class="space-y-2 mb-4">
                  <div class="p-3 rounded-xl bg-elevated border border-border-subtle flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        [checked]="demoItem1Aprobado()"
                        (change)="demoItem1Aprobado.set(!demoItem1Aprobado())"
                        class="h-4 w-4 rounded border-border-subtle text-volt focus:ring-volt accent-volt cursor-pointer"
                      />
                      <div>
                        <span class="font-sans text-xs font-semibold text-primary block">Service de Aceite y Filtros</span>
                        <span class="font-mono text-[10px] text-muted">Sintético 5W30 + 3 Filtros</span>
                      </div>
                    </div>
                    <span class="font-mono text-xs font-bold text-primary">$ 80.000</span>
                  </div>

                  <div class="p-3 rounded-xl bg-elevated border border-border-subtle flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        [checked]="demoItem2Aprobado()"
                        (change)="demoItem2Aprobado.set(!demoItem2Aprobado())"
                        class="h-4 w-4 rounded border-border-subtle text-volt focus:ring-volt accent-volt cursor-pointer"
                      />
                      <div>
                        <span class="font-sans text-xs font-semibold text-primary block">Pastillas de Freno Delanteras</span>
                        <span class="font-mono text-[10px] text-muted">Pastillas Cerámicas + Rectificado</span>
                      </div>
                    </div>
                    <span class="font-mono text-xs font-bold text-primary">$ 84.802</span>
                  </div>
                </div>

                <!-- Recálculo Dual en Vivo -->
                <div class="p-3 rounded-xl bg-elevated border border-border-subtle flex items-center justify-between">
                  <div>
                    <span class="text-[9px] font-mono uppercase text-muted block">Total Aprobado por Vos</span>
                    <span class="text-[10px] text-muted">Hacé clic en los casilleros</span>
                  </div>
                  <span class="font-mono text-lg font-bold text-volt">
                    $ {{ demoTotalAprobado() | number:'1.0-0' }} ARS
                  </span>
                </div>
              </div>
            </div>

            <!-- Columna Derecha: 3 Especificaciones con Iconos Volt -->
            <div class="lg:col-span-4 space-y-5" appScrollReveal [delay]="250">
              <div class="flex items-start gap-3.5">
                <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                  <i class="bx bx-camera"></i>
                </div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-primary mb-0.5">
                    01. EVIDENCIA FOTOGRÁFICA WEBP
                  </h4>
                  <p class="text-xs text-muted font-sans leading-relaxed">
                    Fotos comprimidas tomadas al ingresar el auto. Ves exactamente el desgaste de la pieza antes de cambiarla.
                  </p>
                </div>
              </div>

              <div class="flex items-start gap-3.5">
                <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                  <i class="bx bx-toggle-right"></i>
                </div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-primary mb-0.5">
                    02. APROBACIÓN SELECTIVA DE REPUESTOS
                  </h4>
                  <p class="text-xs text-muted font-sans leading-relaxed">
                    Switches táctiles para autorizar solo los trabajos prioritarios si tu presupuesto del mes es ajustado.
                  </p>
                </div>
              </div>

              <div class="flex items-start gap-3.5">
                <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                  <i class="bx bx-edit-alt"></i>
                </div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-primary mb-0.5">
                    03. FIRMA TÁCTIL VINCULANTE EN PANTALLA
                  </h4>
                  <p class="text-xs text-muted font-sans leading-relaxed">
                    Firmás con tu dedo en el celular. Se genera un snapshot inmutable con fecha, hora y comprobante PDF.
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 6: SERVICIOS Y ESPECIALIDADES DEL TALLER
           ============================================================== -->
      <section id="servicios" class="w-full bg-canvas py-16 lg:py-24 border-b border-border-subtle transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="text-center max-w-2xl mx-auto mb-12" appScrollReveal>
            <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-muted mb-2 block">
              ESPECIALIDADES DE TALLER
            </span>
            <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-primary">
              MECÁNICA INTEGRAL & PRECISIÓN
            </h2>
            <p class="font-sans text-xs sm:text-sm text-secondary mt-2">
              Soluciones técnicas certificadas con instrumental de medición electrónica y repuestos originales.
            </p>
          </div>

          <!-- Grilla Bento de 6 Servicios -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <!-- Servicio 1 -->
            <div class="p-6 rounded-3xl bg-card border border-border-subtle shadow-sm hover:shadow-xl transition-all" appScrollReveal [delay]="50">
              <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-xl mb-4">
                <i class="bx bx-chip"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase tracking-wider text-primary mb-2">
                Inyección & Diagnóstico OBD-II
              </h3>
              <p class="text-xs text-muted font-sans leading-relaxed">
                Escaneo computarizado de ECU, limpieza por ultrasonido de inyectores, reseteo de fallas Check Engine y lectura de parámetros en vivo.
              </p>
            </div>

            <!-- Servicio 2 -->
            <div class="p-6 rounded-3xl bg-card border border-border-subtle shadow-sm hover:shadow-xl transition-all" appScrollReveal [delay]="100">
              <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-xl mb-4">
                <i class="bx bx-disc"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase tracking-wider text-primary mb-2">
                Frenos ABS & Rectificado
              </h3>
              <p class="text-xs text-muted font-sans leading-relaxed">
                Cambio de pastillas, cintas, discos y tambores. Purga electrónica de circuitos con líquido de frenos DOT 4/5.1 y prueba en banco.
              </p>
            </div>

            <!-- Servicio 3 -->
            <div class="p-6 rounded-3xl bg-card border border-border-subtle shadow-sm hover:shadow-xl transition-all" appScrollReveal [delay]="150">
              <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-xl mb-4">
                <i class="bx bx-cog"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase tracking-wider text-primary mb-2">
                Distribución & Bombas de Agua
              </h3>
              <p class="text-xs text-muted font-sans leading-relaxed">
                Reemplazo de kit de distribución completo (correas, tensores y bomba de agua) según kilometraje oficial para evitar roturas de válvulas.
              </p>
            </div>

            <!-- Servicio 4 -->
            <div class="p-6 rounded-3xl bg-card border border-border-subtle shadow-sm hover:shadow-xl transition-all" appScrollReveal [delay]="200">
              <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-xl mb-4">
                <i class="bx bx-water"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase tracking-wider text-primary mb-2">
                Service Periódico de Fluidos
              </h3>
              <p class="text-xs text-muted font-sans leading-relaxed">
                Cambio de aceite sintético/semi homologado y reemplazo de los 3 o 4 filtros (aceite, aire, habitáculo y combustible).
              </p>
            </div>

            <!-- Servicio 5 -->
            <div class="p-6 rounded-3xl bg-card border border-border-subtle shadow-sm hover:shadow-xl transition-all" appScrollReveal [delay]="250">
              <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-xl mb-4">
                <i class="bx bx-git-branch"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase tracking-wider text-primary mb-2">
                Tren Delantero & Suspensión
              </h3>
              <p class="text-xs text-muted font-sans leading-relaxed">
                Amortiguadores, cazoletas, bujes, extremos de dirección, cremalleras y bieletas para eliminar ruidos secos y vibraciones al volante.
              </p>
            </div>

            <!-- Servicio 6 -->
            <div class="p-6 rounded-3xl bg-card border border-border-subtle shadow-sm hover:shadow-xl transition-all" appScrollReveal [delay]="300">
              <div class="h-10 w-10 rounded-xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-xl mb-4">
                <i class="bx bx-shield-quarter"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase tracking-wider text-primary mb-2">
                Embragues & Cajas Manuales
              </h3>
              <p class="text-xs text-muted font-sans leading-relaxed">
                Cambio de placa, disco, crapodina hidráulica, volante bimasa y control de selectora con repuestos de calidad original (Valeo, Sachs, Luk).
              </p>
            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           SECCIÓN 7: BASE OPERATIVA Y CONTACTO MAXI
           ============================================================== -->
      <section id="contacto" class="w-full bg-surface py-16 lg:py-24 border-b border-border-subtle transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <!-- Columna Izquierda: Información de Taller -->
            <div class="lg:col-span-6 flex flex-col justify-between p-6 sm:p-8 rounded-3xl bg-card border border-border-subtle" appScrollReveal>
              <div>
                <span class="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-muted block mb-2">
                  BASE OPERATIVA
                </span>
                <h3 class="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider text-primary mb-3">
                  TALLER MECÁNICA GORDILLO · LA RIOJA
                </h3>
                <p class="font-sans text-xs sm:text-sm text-secondary mb-6 leading-relaxed">
                  Ubicados estratégicamente en la capital riojana con fácil acceso para autos, motos y utilitarios. Boxes equipados con elevadores neumáticos y estación de diagnóstico computarizado.
                </p>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans mb-6">
                  <div class="p-3.5 rounded-2xl bg-elevated border border-border-subtle">
                    <span class="font-mono text-[10px] text-muted uppercase font-bold block mb-1">DIRECCIÓN FÍSICA</span>
                    <p class="font-bold text-primary">Av. San Nicolás de Bari 450</p>
                    <p class="text-muted text-[11px]">La Rioja Capital (5300), Argentina</p>
                  </div>
                  <div class="p-3.5 rounded-2xl bg-elevated border border-border-subtle">
                    <span class="font-mono text-[10px] text-muted uppercase font-bold block mb-1">HORARIO DE ATENCIÓN</span>
                    <p class="font-bold text-primary">Lunes a Viernes: 08:00 - 13:00 / 16:30 - 20:30</p>
                    <p class="text-muted text-[11px]">Sábados: 08:30 - 13:00 hs</p>
                  </div>
                </div>
              </div>

              <div class="p-3.5 rounded-2xl bg-elevated border border-border-subtle flex items-center justify-between text-xs font-mono text-muted">
                <span>GPS: -29.4131°, -66.8558°</span>
                <span class="text-volt font-bold">ZONA CENTRO / OESTE</span>
              </div>
            </div>

            <!-- Columna Derecha: Tarjeta Directa WhatsApp Maxi -->
            <div class="lg:col-span-6 p-6 sm:p-8 rounded-3xl bg-card border border-border-subtle flex flex-col justify-between shadow-xl" appScrollReveal [delay]="150">
              <div>
                <div class="h-12 w-12 rounded-2xl bg-elevated border border-border-subtle text-volt flex items-center justify-center text-2xl mb-4">
                  <i class="bx bxl-whatsapp"></i>
                </div>
                <h4 class="font-display text-lg sm:text-xl font-bold uppercase tracking-wider text-primary mb-2">
                  HABLAR CON EL JEFE DE TALLER (MAXI)
                </h4>
                <p class="text-xs sm:text-sm text-secondary font-sans leading-relaxed mb-6">
                  ¿Tenés un ruido extraño en el tren delantero, fallas de encendido o necesitás cotizar el service oficial de tu vehículo? Escribile directamente a Maxi por WhatsApp para coordinar tu ingreso.
                </p>
              </div>

              <div>
                <a
                  href="https://wa.me/5493804556677?text=Hola%20Maxi,%20quiero%20hacerte%20una%20consulta%20técnica%20sobre%20mi%20vehículo"
                  target="_blank"
                  class="w-full py-4 px-6 rounded-2xl bg-volt hover:bg-volt-hover text-white font-tech text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-volt-glow flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                >
                  <i class="bx bxl-whatsapp text-xl"></i>
                  <span>INICIAR CONVERSACIÓN POR WHATSAPP</span>
                </a>
                <p class="text-[11px] font-mono text-center text-muted mt-3">
                  Respuesta inmediata en horario comercial · +54 9 380 455-6677
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- ==============================================================
           FOOTER OFICIAL LIMPIO
           ============================================================== -->
      <footer class="w-full bg-elevated text-secondary py-10 border-t border-border-subtle text-xs font-sans transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <app-brand-logo [compact]="false" [size]="'sm'" variant="auto" [showSubtitle]="false" />
            <span class="font-mono text-[10px] text-muted">· LA RIOJA, ARGENTINA</span>
          </div>
          <p class="font-mono text-[11px] text-muted text-center sm:text-right">
            © 2026 Mecánica Gordillo. Todos los derechos reservados. Sistema Integral de Taller.
          </p>
        </div>
      </footer>

    </div>
  `,
})
export class PublicLandingComponent {
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly ordersService = inject(OrdersService);

  readonly isMobileMenuOpen = signal<boolean>(false);
  searchPatente = '';

  readonly activeCategory = signal<string>('Autos & Sedanes');
  readonly activeShowcaseIndex = signal<number>(0);

  readonly categories = [
    { id: 'autos', label: 'Autos & Sedanes', imageIndex: 0 },
    { id: 'pickups', label: 'Pickups 4x4', imageIndex: 1 },
    { id: 'motos', label: 'Motos Sport', imageIndex: 2 },
    { id: 'inyeccion', label: 'Inyección Electrónica', imageIndex: 0 },
    { id: 'frenos', label: 'Frenos ABS', imageIndex: 0 },
    { id: 'flotas', label: 'Flotas & Utilitarios', imageIndex: 1 },
  ];

  readonly showcases: ShowcaseItem[] = [
    {
      badge: 'EDICIÓN SEDÁN & COUPÉ',
      title: 'PORSCHE & SEDANES PREMIUM',
      subtitle: 'Alineación láser 3D, inyección directa y service oficial',
      imageUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1600&q=85',
      specs: {
        scanner: 'OBD-II CAN Bus',
        time: '45 Minutos',
        warranty: '15 Días',
        price: '$45.000',
      },
    },
    {
      badge: 'OFF-ROAD & UTILITARIOS',
      title: 'PICKUPS & TRACCIÓN 4X4',
      subtitle: 'Suspensión reforzada, embragues pesados y torque asistido',
      imageUrl: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1600&q=85',
      specs: {
        scanner: 'KTS Diagnostic',
        time: '60 Minutos',
        warranty: '30 Días',
        price: '$65.000',
      },
    },
    {
      badge: 'ALTA CILINDRADA',
      title: 'MOTOS SPORT & ENDURO',
      subtitle: 'Sincronización de cuerpos de aceleración y diagnosis digital',
      imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1600&q=85',
      specs: {
        scanner: 'Texa Bike IDC5',
        time: '30 Minutos',
        warranty: '15 Días',
        price: '$35.000',
      },
    },
  ];

  readonly currentShowcase = computed(() => {
    const idx = this.activeShowcaseIndex();
    return this.showcases[idx] || this.showcases[0];
  });

  selectCategory(cat: { id: string; label: string; imageIndex: number }): void {
    this.activeCategory.set(cat.label);
    this.activeShowcaseIndex.set(cat.imageIndex);
  }

  nextShowcase(): void {
    this.activeShowcaseIndex.update((i) => (i + 1) % this.showcases.length);
  }

  prevShowcase(): void {
    this.activeShowcaseIndex.update((i) => (i - 1 + this.showcases.length) % this.showcases.length);
  }

  // Demo interactivo de cálculo de presupuesto en vivo
  readonly demoItem1Aprobado = signal(true);
  readonly demoItem2Aprobado = signal(true);

  readonly demoTotalAprobado = computed(() => {
    let total = 0;
    if (this.demoItem1Aprobado()) total += 80000;
    if (this.demoItem2Aprobado()) total += 84802;
    return total;
  });

  consultarOrden(): void {
    if (!this.searchPatente.trim()) return;
    const clean = normalizePlateSearch(this.searchPatente);
    if (clean.includes('ORDEN') || clean.length > 10) {
      this.router.navigate(['/orden', this.searchPatente.trim()]);
      return;
    }
    this.router.navigate(['/orden', 'orden_demo_hash_abc123']);
  }
}
