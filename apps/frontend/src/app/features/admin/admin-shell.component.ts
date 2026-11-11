import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { FicheroService } from '../../core/services/fichero.service';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { NewOrderModalComponent } from './new-order-modal.component';
import { OrderPdfModalComponent } from '../common/order-pdf-modal.component';

export type AdminTab = 'ordenes' | 'fichero' | 'metricas';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent, NewOrderModalComponent, OrderPdfModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas text-primary selection:bg-volt selection:text-carbon flex flex-col font-sans pb-24 lg:pb-8">
      
      <!-- ==============================================================
           1. CABECERA SUPERIOR COCKPIT (BMW BENTO STYLE)
           ============================================================== -->
      <header class="w-full bg-surface border-b border-border-subtle py-3 px-4 sm:px-6 shadow-sm sticky top-0 z-30 transition-colors">
        <div class="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
          
          <!-- Logo Taller y Branding Oficial -->
          <div class="flex items-center gap-3">
            <app-brand-logo [compact]="true" />
            <span class="hidden sm:inline-block px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[9px] text-zinc-600 dark:text-zinc-300 font-bold border border-border-subtle">
              PANEL TALLER
            </span>
          </div>

          <!-- Selector Central en Cápsula (Estilo Bento BMW Imagen 2) -->
          <nav class="hidden md:inline-flex p-1 rounded-full bg-card border border-border-subtle shadow-inner">
            <button
              type="button"
              (click)="activeTab.set('ordenes')"
              class="px-6 py-2 rounded-full font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200"
              [class.bg-volt]="activeTab() === 'ordenes'"
              [class.text-white]="activeTab() === 'ordenes'"
              [class.shadow-volt-glow]="activeTab() === 'ordenes'"
              [class.text-muted]="activeTab() !== 'ordenes'"
              [class.hover:text-primary]="activeTab() !== 'ordenes'"
            >
              Órdenes
            </button>
            <button
              type="button"
              (click)="activeTab.set('fichero')"
              class="px-6 py-2 rounded-full font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200"
              [class.bg-volt]="activeTab() === 'fichero'"
              [class.text-white]="activeTab() === 'fichero'"
              [class.shadow-volt-glow]="activeTab() === 'fichero'"
              [class.text-muted]="activeTab() !== 'fichero'"
              [class.hover:text-primary]="activeTab() !== 'fichero'"
            >
              Fichero
            </button>
            <button
              type="button"
              (click)="activeTab.set('metricas')"
              class="px-6 py-2 rounded-full font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200"
              [class.bg-volt]="activeTab() === 'metricas'"
              [class.text-white]="activeTab() === 'metricas'"
              [class.shadow-volt-glow]="activeTab() === 'metricas'"
              [class.text-muted]="activeTab() !== 'metricas'"
              [class.hover:text-primary]="activeTab() !== 'metricas'"
            >
              Métricas
            </button>
          </nav>

          <!-- Píldora Superior Derecha de Contexto & Usuario -->
          <div class="flex items-center gap-2 sm:gap-3">
            <div class="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-canvas border border-border-subtle font-mono text-xs font-semibold text-primary">
              <span class="h-2 w-2 rounded-full bg-volt telemetry-beacon"></span>
              <span>📍 La Rioja, AR</span>
            </div>

            <!-- Botón Toggle Modo Oscuro / Claro -->
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [title]="themeService.isDark() ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'"
              class="h-9 w-9 rounded-xl bg-canvas hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-primary transition-colors cursor-pointer"
            >
              @if (themeService.isDark()) {
                <i class="bx bx-sun text-base text-amber-400"></i>
              } @else {
                <i class="bx bx-moon text-base text-zinc-600"></i>
              }
            </button>

            <!-- Campana de Notificación -->
            <button
              type="button"
              title="Notificaciones de Taller"
              class="h-9 w-9 rounded-xl bg-canvas hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-primary transition-colors relative"
            >
              <i class="bx bx-bell text-lg"></i>
              <span class="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-volt"></span>
            </button>

            <!-- Perfil Maxi / Cerrar Sesión -->
            <div class="flex items-center gap-2 pl-1 border-l border-border-subtle">
              <div class="h-9 w-9 rounded-xl bg-carbon text-volt font-tech font-bold text-xs flex items-center justify-center shadow-sm border border-zinc-800">
                MX
              </div>
              <div class="hidden xl:block text-left">
                <span class="font-tech text-xs font-bold text-primary block leading-none">
                  {{ authService.currentUser()?.nombre || 'Maximiliano G.' }}
                </span>
                <span class="font-mono text-[9px] text-muted">Jefe de Taller</span>
              </div>
              <button
                type="button"
                (click)="authService.logout()"
                title="Cerrar Sesión"
                class="h-9 w-9 rounded-xl bg-canvas hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-border-subtle flex items-center justify-center text-muted hover:text-primary transition-colors ml-1"
              >
                <i class="bx bx-log-out text-base"></i>
              </button>
            </div>
          </div>

        </div>
      </header>

      <!-- ==============================================================
           2. CONTENEDOR PRINCIPAL CON RAIL LATERAL DESKTOP (>= 1024px)
           ============================================================== -->
      <div class="max-w-[1600px] mx-auto w-full px-4 sm:px-6 pt-6 flex-1 flex gap-6">
        
        <!-- Rail Lateral Izquierdo de Iconos Flotantes (Calcado de la Imagen 2) -->
        <aside class="hidden lg:flex flex-col justify-between items-center w-14 py-6 rounded-full bg-surface border border-border-subtle shadow-sm shrink-0 self-start sticky top-24 h-[calc(100vh-8rem)]">
          <!-- Bloque Superior de Acciones -->
          <div class="flex flex-col items-center gap-4">
            <!-- Icono 1: Cockpit / Órdenes -->
            <button
              type="button"
              (click)="activeTab.set('ordenes')"
              [title]="'Órdenes de Trabajo'"
              class="h-10 w-10 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95"
              [class.bg-volt]="activeTab() === 'ordenes'"
              [class.text-white]="activeTab() === 'ordenes'"
              [class.shadow-volt-glow]="activeTab() === 'ordenes'"
              [class.text-muted]="activeTab() !== 'ordenes'"
              [class.hover:text-primary]="activeTab() !== 'ordenes'"
            >
              <i class="bx bx-car text-xl"></i>
            </button>

            <!-- Icono 2: + Nuevo Ingreso (Volt Rayo) -->
            <button
              type="button"
              (click)="openNewOrderModal()"
              title="Nuevo Ingreso a Taller"
              class="h-10 w-10 rounded-full bg-volt text-white hover:bg-volt-hover flex items-center justify-center font-bold text-xl shadow-volt-glow transition-transform active:scale-90"
            >
              <i class="bx bx-plus"></i>
            </button>

            <!-- Icono 3: Fichero de Patentes -->
            <button
              type="button"
              (click)="activeTab.set('fichero')"
              title="Fichero Histórico de Patentes"
              class="h-10 w-10 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95"
              [class.bg-volt]="activeTab() === 'fichero'"
              [class.text-white]="activeTab() === 'fichero'"
              [class.shadow-volt-glow]="activeTab() === 'fichero'"
              [class.text-muted]="activeTab() !== 'fichero'"
              [class.hover:text-primary]="activeTab() !== 'fichero'"
            >
              <i class="bx bx-folder text-xl"></i>
            </button>

            <!-- Icono 4: Métricas Mensuales -->
            <button
              type="button"
              (click)="activeTab.set('metricas')"
              title="Telemetría y Métricas"
              class="h-10 w-10 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95"
              [class.bg-volt]="activeTab() === 'metricas'"
              [class.text-white]="activeTab() === 'metricas'"
              [class.shadow-volt-glow]="activeTab() === 'metricas'"
              [class.text-muted]="activeTab() !== 'metricas'"
              [class.hover:text-primary]="activeTab() !== 'metricas'"
            >
              <i class="bx bx-line-chart text-xl"></i>
            </button>

            <!-- Icono 5: WhatsApp Directo -->
            <a
              [href]="quickWhatsappUrl()"
              target="_blank"
              title="WhatsApp de Taller"
              class="h-10 w-10 rounded-full text-muted hover:text-emerald-500 flex items-center justify-center transition-colors"
            >
              <i class="bx bxl-whatsapp text-2xl"></i>
            </a>
          </div>

          <!-- Bloque Inferior: Web Pública / Ayuda -->
          <div class="flex flex-col items-center gap-3">
            <a
              routerLink="/"
              target="_blank"
              title="Ver Portada Comercial"
              class="h-10 w-10 rounded-full text-muted hover:text-primary flex items-center justify-center transition-colors"
            >
              <i class="bx bx-globe text-xl"></i>
            </a>
            <button
              type="button"
              (click)="authService.logout()"
              title="Cerrar Sesión"
              class="h-10 w-10 rounded-full text-muted hover:text-rose-500 flex items-center justify-center transition-colors"
            >
              <i class="bx bx-log-out text-lg"></i>
            </button>
          </div>
        </aside>

        <!-- Área de Contenido Central Bento -->
        <main class="flex-1 w-full min-w-0">
          
          <!-- ==========================================================
               PESTAÑA 1: COCKPIT BENTO COMPLETO (BMW 4 STYLE)
               ========================================================== -->
          @if (activeTab() === 'ordenes') {
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              <!-- COLUMNA IZQUIERDA (8 COLS): TARJETA HERO DEL VEHÍCULO -->
              <div class="lg:col-span-8 flex flex-col gap-6">
                
                <!-- Tarjeta Hero del Auto Seleccionado (Fiel a la tarjeta "BMW 4" de la Imagen 2) -->
                <div class="relative w-full min-h-[420px] rounded-[32px] bg-vehicle-stage border border-border-subtle shadow-cockpit-depth overflow-hidden flex flex-col justify-between p-6 sm:p-8">
                  
                  <!-- Cabecera Superior Interna: Estado, Edición y Título Grande -->
                  <div class="z-20 flex flex-col items-start gap-3">
                    <div class="flex items-center gap-3">
                      <span
                        class="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider font-tech shadow-sm border backdrop-blur-md"
                        [class.bg-emerald-500/15]="isOrderFullyApproved(currentOrder())"
                        [class.text-emerald-400]="isOrderFullyApproved(currentOrder())"
                        [class.border-emerald-500/30]="isOrderFullyApproved(currentOrder())"
                        [class.bg-amber-500/15]="isOrderPartiallyApproved(currentOrder())"
                        [class.text-amber-400]="isOrderPartiallyApproved(currentOrder())"
                        [class.border-amber-500/30]="isOrderPartiallyApproved(currentOrder())"
                        [class.bg-surface/90]="!isOrderApproved(currentOrder())"
                        [class.text-primary]="!isOrderApproved(currentOrder())"
                        [class.border-border-subtle]="!isOrderApproved(currentOrder())"
                      >
                        {{ getOrderStatusLabel(currentOrder()) }}
                      </span>
                      <span class="font-mono text-xs font-semibold text-zinc-300">
                        Edición {{ currentOrder()?.vehiculo?.anio || '2021' }} · {{ formatOrderCode(currentOrder()?.codigoOrden || '202611110001') }}
                      </span>
                    </div>

                    <!-- Nombre de Modelo Gigante en Michroma -->
                    <div>
                      <h2 class="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-white drop-shadow-md leading-none">
                        {{ currentOrder()?.vehiculo?.marca || 'TOYOTA' }} {{ currentOrder()?.vehiculo?.modelo || 'COROLLA 2.0 SEG' }}
                      </h2>
                      <p class="font-mono text-xs text-zinc-300 mt-1 flex items-center gap-2">
                        <span>Patente: <strong class="text-white uppercase font-bold">{{ currentOrder()?.vehiculo?.patente || 'AA 123 BB' }}</strong></span>
                        <span>·</span>
                        <span>Titular: {{ currentOrder()?.cliente?.nombre || 'Roberto Fernández' }}</span>
                      </p>
                    </div>
                  </div>

                  <!-- Imagen de Estudio en Escenario (Centrada en el Canvas con Overlay Oscuro Fijo) -->
                  <div class="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                    <img
                      [src]="vehiclePhotoUrl()"
                      alt="Vehículo Seleccionado"
                      class="w-full h-full object-cover object-center scale-105 pointer-events-auto"
                    />
                    <!-- Gradiente contrastado para máxima legibilidad de tipografía Michroma -->
                    <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/70"></div>
                  </div>

                  <!-- 2 Píldoras Glassmorphism Apiladas a la Izquierda (0-60 mph / 300 Miles style) -->
                  <div class="z-20 relative flex flex-col gap-3 max-w-xs mt-6 mb-6">
                    <!-- Píldora 1: Kilometraje con Cuadrado Volt -->
                    <div class="glass-pill px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-sm">
                      <div class="h-9 w-9 rounded-xl bg-volt text-white font-bold flex items-center justify-center text-lg shadow-volt-glow shrink-0">
                        <i class="bx bx-tachometer"></i>
                      </div>
                      <div>
                        <span class="font-tech text-[10px] uppercase font-bold text-muted block leading-tight tracking-wider">
                          Kilometraje
                        </span>
                        <span class="font-mono text-sm font-bold text-primary">
                          {{ (currentOrder()?.kilometrajeIngreso || 48500) | number }} KM
                        </span>
                      </div>
                    </div>

                    <!-- Píldora 2: Presupuesto Aprobado con Cuadrado Translúcido -->
                    <div class="glass-pill px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-sm">
                      <div class="h-9 w-9 rounded-xl bg-card text-primary font-bold flex items-center justify-center text-lg shadow-sm border border-border-subtle shrink-0">
                        <i class="bx bx-shield-check text-volt"></i>
                      </div>
                      <div>
                        <span class="font-tech text-[10px] uppercase font-bold text-muted block leading-tight tracking-wider">
                          Presupuesto Aprobado
                        </span>
                        <span class="font-mono text-sm font-bold" [class.text-emerald-500]="currentOrder()?.totalAprobado > 0" [class.text-primary]="!currentOrder()?.totalAprobado">
                          $ {{ (currentOrder()?.totalAprobado || 164802) | number:'1.0-0' }} ARS
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Barra Flotante Horizontal Inferior de la Tarjeta (Fiel a la barra inferior de BMW) -->
                  <div class="z-20 glass-pill p-3.5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
                    <!-- Indicadores Técnicos Circulares -->
                    <div class="flex items-center gap-3">
                      <div class="flex -space-x-1.5">
                        <span class="h-6 w-6 rounded-full bg-elevated text-volt text-[10px] font-mono font-bold flex items-center justify-center border-2 border-border-subtle">
                          M1
                        </span>
                        <span class="h-6 w-6 rounded-full bg-card text-primary text-[10px] font-mono font-bold flex items-center justify-center border-2 border-border-subtle">
                          M2
                        </span>
                        <span class="h-6 w-6 rounded-full bg-volt text-white text-[10px] font-mono font-bold flex items-center justify-center border-2 border-border-subtle shadow-volt-glow">
                          OK
                        </span>
                      </div>
                      <span class="text-xs font-sans font-semibold text-primary">
                        {{ currentOrder()?.motivos?.length || 2 }} Trabajos Registrados · Combustible {{ currentOrder()?.nivelCombustible || '1/2' }}
                      </span>
                    </div>

                    <!-- Botones de Acción: PDF + Abrir Orden Cliente -->
                    <div class="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        (click)="showPdfModal.set(true)"
                        class="px-4 py-2 rounded-full bg-surface hover:bg-elevated text-primary font-tech text-xs font-bold uppercase tracking-wider transition-colors border border-border-subtle flex items-center gap-1.5"
                      >
                        <i class="bx bx-printer text-base"></i>
                        <span>PDF</span>
                      </button>

                      <a
                        [routerLink]="'/orden/' + (currentOrder()?.hashToken || 'orden_demo_hash_abc123')"
                        target="_blank"
                        class="px-5 py-2 rounded-full bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider transition-all shadow-volt-glow active:scale-95 flex items-center gap-1.5"
                      >
                        <span>Abrir Orden Cliente</span>
                        <i class="bx bx-up-arrow-alt rotate-45 text-white text-base"></i>
                      </a>
                    </div>
                  </div>

                </div>

                <!-- FILA INFERIOR DE 3 TARJETAS BENTO (Debajo del vehículo) -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
                  
                  <!-- Tarjeta 1: Titular & Mini Mapa Estilizado (Fiel a Embarcadero Center de Imagen 2) -->
                  <div class="p-5 rounded-[28px] bg-card border border-border-subtle shadow-sm flex flex-col justify-between overflow-hidden">
                    <div class="flex items-center justify-between mb-2">
                      <div>
                        <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary truncate">
                          {{ currentOrder()?.cliente?.nombre || 'Roberto Fernández' }}
                        </h4>
                        <p class="font-mono text-[11px] text-muted">
                          {{ currentOrder()?.cliente?.telefono || '+54 9 380 455-6677' }}
                        </p>
                      </div>
                      <span class="h-7 w-7 rounded-full bg-elevated text-primary flex items-center justify-center text-sm font-bold">
                        <i class="bx bx-up-arrow-alt rotate-45"></i>
                      </span>
                    </div>

                    <!-- Mini Mapa Estilizado en Vectores con Pin Volt Pulsante -->
                    <div class="relative h-24 w-full rounded-2xl bg-canvas border border-border-subtle overflow-hidden flex items-center justify-center my-1">
                      <!-- Trazos de calles vectoriales -->
                      <svg class="absolute inset-0 w-full h-full text-muted/30" viewBox="0 0 200 100" fill="none" stroke="currentColor" stroke-width="3">
                        <path d="M0,40 Q80,20 140,55 T200,50" />
                        <path d="M30,100 Q60,60 120,40 T180,0" stroke-width="2" />
                        <path d="M70,0 L70,100" stroke-dasharray="3,3" stroke-width="1.5" />
                        <path d="M150,0 L150,100" stroke-dasharray="3,3" stroke-width="1.5" />
                      </svg>
                      <!-- Pin Circular Rojo Competición Pulsante -->
                      <div class="relative z-10 flex items-center justify-center">
                        <span class="absolute h-8 w-8 rounded-full bg-volt/30 animate-ping"></span>
                        <div class="h-6 w-6 rounded-full bg-volt text-white font-bold flex items-center justify-center shadow-volt-glow border-2 border-surface">
                          <i class="bx bx-map-pin text-xs"></i>
                        </div>
                      </div>
                      <span class="absolute bottom-1.5 left-2.5 font-mono text-[8px] text-muted uppercase font-bold">
                        LA RIOJA · AV. BARI
                      </span>
                    </div>

                    <span class="text-[10px] text-muted font-sans mt-2">
                      Recepción técnica autorizada en taller
                    </span>
                  </div>

                  <!-- Tarjeta 2: Agenda y Selector de Vehículo Activo (Fiel a Saturday Drive de Imagen 2) -->
                  <div class="p-5 rounded-[28px] bg-card border border-border-subtle shadow-sm flex flex-col justify-between">
                    <div class="flex items-center justify-between mb-2">
                      <div>
                        <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                          Orden {{ formatOrderCode(currentOrder()?.codigoOrden || '202611110001') }}
                        </h4>
                        <p class="font-mono text-[11px] text-muted">
                          Turno Mañana · 08:30 hs
                        </p>
                      </div>
                      <span class="h-7 w-7 rounded-full bg-elevated text-primary flex items-center justify-center text-sm font-bold">
                        <i class="bx bx-up-arrow-alt rotate-45"></i>
                      </span>
                    </div>

                    <!-- Caja con Cuadrado Calendario Rojo Competición -->
                    <div class="p-3 rounded-2xl bg-canvas border border-border-subtle flex items-center gap-3 my-1">
                      <div class="h-11 w-11 rounded-xl bg-volt text-white font-mono font-bold flex flex-col items-center justify-center text-xs leading-none shadow-volt-glow shrink-0">
                        <span class="text-[8px] font-sans uppercase">NOV</span>
                        <span class="text-sm font-bold">{{ currentOrderDateDay() }}</span>
                      </div>
                      <div class="min-w-0">
                        <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary truncate">
                          {{ currentOrder()?.vehiculo?.marca }} {{ currentOrder()?.vehiculo?.modelo }}
                        </p>
                        <p class="text-[10px] text-muted truncate">
                          {{ currentOrder()?.motivos?.[0]?.titulo || 'Service preventivo programado' }}
                        </p>
                      </div>
                    </div>

                    <!-- Selector Rápido de Órdenes -->
                    <div class="mt-2 flex items-center justify-between text-[10px] font-mono">
                      <span class="text-emerald-500 font-bold uppercase">● Activo en elevador</span>
                      <button (click)="activeTab.set('ordenes')" class="text-primary font-bold hover:underline">
                        Cambiar ({{ ordersList().length }})
                      </button>
                    </div>
                  </div>

                  <!-- Tarjeta 3: Rendimiento Mensual -->
                  <div class="p-5 rounded-[28px] bg-card text-primary border border-border-subtle shadow-sm flex flex-col justify-between">
                    <div class="flex items-center justify-between mb-2">
                      <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-muted">
                        Rendimiento Mensual
                      </h4>
                      <button
                        type="button"
                        (click)="activeTab.set('metricas')"
                        class="h-7 w-7 rounded-full bg-elevated text-muted hover:text-white hover:bg-volt flex items-center justify-center text-sm font-bold transition-colors"
                      >
                        <i class="bx bx-up-arrow-alt rotate-45"></i>
                      </button>
                    </div>

                    <!-- Sub-tarjeta con Cuadrado Volt -->
                    <div class="p-3.5 rounded-2xl bg-elevated border border-border-subtle flex items-center justify-between my-1">
                      <div class="flex items-center gap-3">
                        <div class="h-9 w-9 rounded-xl bg-volt text-white font-bold flex items-center justify-center text-base shadow-volt-glow">
                          <i class="bx bx-bar-chart-alt-2"></i>
                        </div>
                        <div>
                          <p class="font-tech text-[10px] font-bold uppercase text-muted tracking-wider">
                            Autos Ingresados
                          </p>
                          <p class="font-display text-lg font-bold text-primary leading-none mt-0.5">
                            {{ monthlyStats()?.resumen?.totalIngresados || 1 }} Vehículos
                          </p>
                        </div>
                      </div>
                    </div>

                    <div class="mt-2 flex items-center justify-between text-[11px] font-mono">
                      <span class="text-muted">Total Cotizado:</span>
                      <span class="text-volt font-bold">
                        $ {{ (monthlyStats()?.resumen?.montoCotizadoTotal || 164802) | number:'1.0-0' }} ARS
                      </span>
                    </div>
                  </div>

                </div>

              </div>

              <!-- COLUMNA DERECHA (4 COLS): MÓDULO "TALLER CONCIERGE" -->
              <div class="lg:col-span-4 flex flex-col gap-5">
                
                <div class="p-6 rounded-[32px] bg-card border border-border-subtle shadow-sm flex flex-col justify-between">
                  
                  <!-- Cabecera Concierge -->
                  <div class="flex items-center gap-3 mb-5">
                    <div class="h-9 w-9 rounded-xl bg-canvas text-primary border border-border-subtle flex items-center justify-center text-lg shadow-sm">
                      <i class="bx bx-sparkles text-volt"></i>
                    </div>
                    <div>
                      <h3 class="font-tech text-sm font-bold uppercase tracking-wider text-primary leading-tight">
                        Control Operativo
                      </h3>
                      <p class="text-[11px] text-muted font-sans">Gestión rápida de orden activa</p>
                    </div>
                  </div>

                  <!-- Grilla 2x2 de Tarjetas Cuadradas (Bento Imagen 2) -->
                  <div class="grid grid-cols-2 gap-3 mb-5">
                    
                    <!-- 1ra Tarjeta: Rojo Competición (+ Nuevo Ingreso) -->
                    <button
                      type="button"
                      (click)="openNewOrderModal()"
                      class="hypercar-press h-28 rounded-3xl bg-volt hover:bg-volt-hover text-white p-4 flex flex-col justify-between text-left transition-all shadow-volt-glow"
                    >
                      <div class="h-8 w-8 rounded-xl bg-white/20 text-white font-bold flex items-center justify-center text-lg">
                        <i class="bx bx-plus"></i>
                      </div>
                      <div>
                        <p class="font-tech text-xs font-bold uppercase tracking-wider text-white">Nuevo Ingreso</p>
                        <p class="text-[10px] text-white/80 font-sans">Recepción en 60s</p>
                      </div>
                    </button>

                    <!-- 2da Tarjeta: WhatsApp Directo -->
                    <a
                      [href]="quickWhatsappUrl()"
                      target="_blank"
                      class="hypercar-press h-28 rounded-3xl bg-elevated hover:bg-canvas border border-border-subtle p-4 flex flex-col justify-between text-left transition-all"
                    >
                      <div class="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-500 font-bold flex items-center justify-center text-lg">
                        <i class="bx bxl-whatsapp"></i>
                      </div>
                      <div>
                        <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary">Enviar Presupuesto</p>
                        <p class="text-[10px] text-muted font-sans">Link al cliente</p>
                      </div>
                    </a>

                    <!-- 3ra Tarjeta: Fichero Patente -->
                    <button
                      type="button"
                      (click)="activeTab.set('fichero')"
                      class="hypercar-press h-28 rounded-3xl bg-elevated hover:bg-canvas border border-border-subtle p-4 flex flex-col justify-between text-left transition-all"
                    >
                      <div class="h-8 w-8 rounded-xl bg-card text-primary font-bold flex items-center justify-center text-lg border border-border-subtle">
                        <i class="bx bx-folder"></i>
                      </div>
                      <div>
                        <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary">Fichero Patente</p>
                        <p class="text-[10px] text-muted font-sans">Historial clínico</p>
                      </div>
                    </button>

                    <!-- 4ta Tarjeta: Comprobante PDF -->
                    <button
                      type="button"
                      (click)="showPdfModal.set(true)"
                      class="hypercar-press h-28 rounded-3xl bg-elevated hover:bg-canvas border border-border-subtle p-4 flex flex-col justify-between text-left transition-all"
                    >
                      <div class="h-8 w-8 rounded-xl bg-card text-primary font-bold flex items-center justify-center text-lg border border-border-subtle">
                        <i class="bx bx-printer"></i>
                      </div>
                      <div>
                        <p class="font-tech text-xs font-bold uppercase tracking-wider text-primary">Comprobante PDF</p>
                        <p class="text-[10px] text-muted font-sans">Hoja A4 oficial</p>
                      </div>
                    </button>

                  </div>

                  <!-- Caja Inferior de Búsqueda Rápida (Fiel a la caja inferior derecha con botón "Buscar →") -->
                  <div class="rounded-2xl bg-elevated border border-border-subtle p-4 flex flex-col justify-between">
                    <p class="text-[11px] text-muted font-sans italic mb-3">
                      "Buscá por patente Mercosur, tradicional o apellido del cliente"
                    </p>

                    <div class="relative flex items-center">
                      <input
                        type="text"
                        [(ngModel)]="quickSearchQuery"
                        (keyup.enter)="onQuickSearch()"
                        placeholder="Patente o nombre..."
                        class="w-full h-11 pl-3 pr-24 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-primary uppercase focus:outline-none focus:border-volt"
                      />
                      
                      <!-- Botón Píldora Rojo Competición "Buscar →" -->
                      <button
                        type="button"
                        (click)="onQuickSearch()"
                        class="absolute right-1.5 h-8 px-3.5 rounded-lg bg-volt hover:bg-volt-hover text-white font-tech text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-volt-glow active:scale-95 transition-all"
                      >
                        <span>Buscar</span>
                        <i class="bx bx-right-arrow-alt text-base"></i>
                      </button>
                    </div>
                  </div>

                </div>

                <!-- Lista de Órdenes Recientes del Taller -->
                <div class="p-6 rounded-[32px] bg-card border border-border-subtle shadow-sm flex-1">
                  <div class="flex items-center justify-between mb-3">
                    <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary">
                      Vehículos en Taller ({{ ordersList().length }})
                    </h4>
                    <button
                      type="button"
                      (click)="loadOrders()"
                      class="text-[11px] font-sans text-muted hover:text-primary flex items-center gap-1"
                    >
                      <i class="bx bx-refresh"></i>
                      <span>Actualizar</span>
                    </button>
                  </div>

                  <div class="divide-y divide-border-subtle max-h-64 overflow-y-auto space-y-1 pr-1">
                    @for (ord of ordersList(); track ord.id) {
                      <div
                        (click)="selectedOrder.set(ord)"
                        class="py-2.5 px-3 rounded-xl cursor-pointer transition-colors flex items-center justify-between text-xs"
                        [class.bg-elevated]="selectedOrder()?.id === ord.id"
                        [class.border-l-2]="selectedOrder()?.id === ord.id"
                        [class.border-volt]="selectedOrder()?.id === ord.id"
                        [class.hover:bg-elevated/50]="selectedOrder()?.id !== ord.id"
                      >
                        <div>
                          <div class="flex items-center gap-2">
                            <span class="font-mono font-bold text-primary">{{ formatOrderCode(ord.codigoOrden) }}</span>
                            <span class="font-mono text-[10px] bg-canvas text-volt border border-border-subtle px-1.5 py-0.5 rounded font-bold">
                              {{ ord.vehiculo?.patente || 'EN TRÁMITE' }}
                            </span>
                          </div>
                          <p class="text-[11px] text-muted truncate max-w-[170px] mt-0.5">
                            {{ ord.vehiculo?.marca }} {{ ord.vehiculo?.modelo }} · {{ ord.cliente?.nombre }}
                          </p>
                        </div>

                        <div class="text-right">
                          <span class="font-mono font-bold text-primary block">
                            $ {{ (ord.totalAprobado > 0 ? ord.totalAprobado : ord.totalCotizado) | number:'1.0-0' }}
                          </span>
                          <span
                            class="text-[9px] font-bold uppercase"
                            [class.text-emerald-500]="isOrderFullyApproved(ord)"
                            [class.text-amber-500]="isOrderPartiallyApproved(ord)"
                            [class.text-zinc-400]="!isOrderApproved(ord)"
                          >
                            {{ getOrderListBadge(ord) }}
                          </span>
                        </div>
                      </div>
                    } @empty {
                      <div class="py-6 text-center text-xs text-muted font-sans">
                        No hay vehículos activos. Haz clic en <strong>+ Nuevo Ingreso</strong>.
                      </div>
                    }
                  </div>
                </div>

              </div>

            </div>
          }

          <!-- ==========================================================
               PESTAÑA 2: FICHERO HISTÓRICO DE PATENTES
               ========================================================== -->
          @if (activeTab() === 'fichero') {
            <div class="space-y-6">
              <div class="p-6 rounded-[32px] bg-card border border-border-subtle shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 class="font-display text-lg font-bold uppercase tracking-wider text-primary">
                    FICHERO HISTÓRICO DE VEHÍCULOS (LA RIOJA)
                  </h2>
                  <p class="text-xs text-muted font-sans mt-0.5">
                    Historial clínico inmutable por patente argentina y control de titulares desacoplados.
                  </p>
                </div>

                <div class="relative w-full sm:w-96 flex items-center gap-2">
                  <input
                    type="text"
                    [(ngModel)]="ficheroSearchInput"
                    (keyup.enter)="onFicheroSearch()"
                    placeholder="Buscar patente (AA 123 BB o 123 AAA)..."
                    class="w-full h-11 px-4 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-primary uppercase focus:outline-none focus:border-volt"
                  />
                  <button
                    type="button"
                    (click)="onFicheroSearch()"
                    class="h-11 px-4 rounded-xl bg-volt hover:bg-volt-hover text-white font-tech font-bold text-xs uppercase tracking-wider shadow-volt-glow active:scale-95 transition-all"
                  >
                    <i class="bx bx-search text-base"></i>
                  </button>
                </div>
              </div>

              <!-- Ficha Técnica Expandida si está seleccionada -->
              @if (selectedVehicleDetail(); as vDetail) {
                <div class="p-6 rounded-[32px] bg-card border border-border-subtle shadow-md space-y-6">
                  <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
                    <div class="flex items-center gap-3">
                      <span class="h-12 w-12 rounded-2xl bg-canvas text-volt border border-border-subtle font-bold flex items-center justify-center text-2xl">
                        <i class="bx bx-car"></i>
                      </span>
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="plate-badge text-xs">{{ vDetail.patente || 'SIN PATENTE' }}</span>
                          <span class="font-display text-base font-bold uppercase text-primary">
                            {{ vDetail.marca }} {{ vDetail.modelo }} ({{ vDetail.anio }})
                          </span>
                        </div>
                        <span class="font-mono text-xs text-muted mt-0.5 block">
                          Tipo: {{ vDetail.tipoVehiculo }} · Chasis: {{ vDetail.numeroChasis || '-' }}
                        </span>
                      </div>
                    </div>

                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        (click)="showTransferOwnerModal.set(true)"
                        class="px-4 py-2 rounded-full bg-canvas hover:bg-elevated border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider text-primary flex items-center gap-1.5 transition-colors"
                      >
                        <i class="bx bx-transfer-alt text-base"></i>
                        <span>Transferir Titularidad</span>
                      </button>
                      <button
                        type="button"
                        (click)="selectedVehicleDetail.set(null)"
                        class="h-8 w-8 rounded-full bg-canvas text-muted hover:text-primary flex items-center justify-center transition-colors"
                      >
                        <i class="bx bx-x text-lg"></i>
                      </button>
                    </div>
                  </div>

                  <!-- Titular Actual -->
                  <div class="p-4 rounded-2xl bg-canvas border border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <span class="text-[10px] font-mono font-bold uppercase text-muted tracking-wider block">Titular Registrado</span>
                      <p class="font-tech text-sm font-bold uppercase text-primary">
                        {{ vDetail.titulares?.[0]?.cliente?.nombre || 'Sin titular asignado' }}
                      </p>
                      <p class="font-mono text-xs text-muted">
                        WhatsApp: {{ vDetail.titulares?.[0]?.cliente?.telefono || '-' }}
                      </p>
                    </div>
                    <span class="text-[11px] font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold">
                      ✓ Titular Activo
                    </span>
                  </div>

                  <!-- Historial de Órdenes del Rodado -->
                  <div>
                    <h3 class="font-tech text-xs font-bold uppercase tracking-wider text-primary mb-3">
                      Historial Clínico de Servicios ({{ vDetail.ordenes?.length || 0 }})
                    </h3>

                    <div class="divide-y divide-border-subtle rounded-2xl border border-border-subtle overflow-hidden">
                      @for (ord of vDetail.ordenes; track ord.id) {
                        <div class="p-3.5 bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                          <div class="flex items-center gap-3">
                            <span class="font-mono font-bold text-primary bg-canvas px-2.5 py-1 rounded-lg border border-border-subtle">
                              {{ formatOrderCode(ord.codigoOrden) }}
                            </span>
                            <div>
                              <span class="font-sans font-semibold text-primary">
                                {{ ord.createdAt | date:'dd/MM/yyyy' }} · {{ ord.kilometrajeIngreso | number }} KM
                              </span>
                              <span class="text-[10px] text-muted block">{{ ord.estado }}</span>
                            </div>
                          </div>

                          <div class="flex items-center gap-3">
                            <span class="font-mono font-bold text-primary">
                              $ {{ ord.totalAprobado | number:'1.0-0' }} ARS
                            </span>
                            <a
                              [routerLink]="'/orden/' + ord.hashToken"
                              target="_blank"
                              class="px-3.5 py-1.5 rounded-full bg-volt hover:bg-volt-hover text-white text-[11px] font-bold uppercase shadow-volt-glow transition-all"
                            >
                              Ver Orden ↗
                            </a>
                          </div>
                        </div>
                      } @empty {
                        <div class="p-4 text-center text-xs text-muted bg-card">
                          No hay visitas previas registradas para este rodado.
                        </div>
                      }
                    </div>
                  </div>
                </div>
              }

              <!-- Resultados de Búsqueda -->
              <div class="rounded-[32px] bg-card p-6 border border-border-subtle shadow-sm">
                <h3 class="font-tech text-xs font-bold uppercase tracking-wider text-primary mb-4">
                  Rodados Registrados en Base de Datos
                </h3>

                <div class="divide-y divide-border-subtle">
                  @for (veh of ficheroVehiculosList(); track veh.id) {
                    <div class="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div class="flex items-center gap-3.5">
                        <span class="plate-badge text-xs">{{ veh.patente || 'SIN PATENTE' }}</span>
                        <div>
                          <p class="font-tech text-sm font-bold uppercase tracking-wider text-primary">
                            {{ veh.marca }} {{ veh.modelo }} ({{ veh.anio }})
                          </p>
                          <p class="text-[11px] text-muted font-sans">
                            Titular: {{ veh.titulares?.[0]?.cliente?.nombre || 'No asignado' }} · {{ veh.tipoVehiculo }}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        (click)="onSelectVehicleFicha(veh.patente)"
                        class="px-4 py-2 rounded-full bg-canvas hover:bg-elevated text-primary border border-border-subtle text-xs font-tech font-bold uppercase tracking-wider transition-colors active:scale-95 shadow-sm"
                      >
                        Ver Historial Completo
                      </button>
                    </div>
                  } @empty {
                    <div class="py-8 text-center text-xs text-muted font-sans">
                      No se encontraron vehículos. Ingresá una patente en el buscador.
                    </div>
                  }
                </div>
              </div>
            </div>
          }

          <!-- ==========================================================
               PESTAÑA 3: MÉTRICAS Y TELEMETRÍA DE GESTIÓN
               ========================================================== -->
          @if (activeTab() === 'metricas') {
            <div class="rounded-[32px] bg-card p-6 sm:p-8 border border-border-subtle shadow-sm space-y-6">
              
              <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
                <div>
                  <h2 class="font-display text-lg font-bold uppercase tracking-wider text-primary">
                    TELEMETRÍA Y CONTROL DE GESTIÓN MENSUAL
                  </h2>
                  <p class="text-xs text-muted font-sans mt-0.5">
                    Facturación, presupuestos aprobados y rendimiento operativo del taller de Maxi.
                  </p>
                </div>

                <!-- Selectores Mes / Año -->
                <div class="flex items-center gap-2">
                  <select
                    [(ngModel)]="selectedMetricMonth"
                    (change)="loadMonthlyStats()"
                    class="h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-tech font-bold text-primary focus:outline-none focus:border-volt"
                  >
                    <option [value]="1">Enero</option>
                    <option [value]="2">Febrero</option>
                    <option [value]="3">Marzo</option>
                    <option [value]="4">Abril</option>
                    <option [value]="5">Mayo</option>
                    <option [value]="6">Junio</option>
                    <option [value]="7">Julio</option>
                    <option [value]="8">Agosto</option>
                    <option [value]="9">Septiembre</option>
                    <option [value]="10">Octubre</option>
                    <option [value]="11">Noviembre</option>
                    <option [value]="12">Diciembre</option>
                  </select>

                  <select
                    [(ngModel)]="selectedMetricYear"
                    (change)="loadMonthlyStats()"
                    class="h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-primary focus:outline-none focus:border-volt"
                  >
                    <option [value]="2025">2025</option>
                    <option [value]="2026">2026</option>
                    <option [value]="2027">2027</option>
                  </select>
                </div>
              </div>

              <!-- Grilla de Tarjetas Bento de Métricas -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
                
                <!-- Tarjeta 1: Total Vehículos Ingresados -->
                <div class="p-6 rounded-3xl bg-canvas border border-border-subtle flex flex-col justify-between">
                  <div>
                    <span class="text-xs font-mono font-bold uppercase text-muted">Vehículos Ingresados</span>
                    <p class="font-display text-3xl sm:text-4xl font-bold text-primary mt-2">
                      {{ monthlyStats()?.resumen?.totalIngresados || 1 }}
                    </p>
                  </div>
                  <p class="text-[11px] text-muted mt-4">Registrados en el período actual</p>
                </div>

                <!-- Tarjeta 2: Monto Cotizado -->
                <div class="p-6 rounded-3xl bg-canvas border border-border-subtle flex flex-col justify-between">
                  <div>
                    <span class="text-xs font-mono font-bold uppercase text-muted">Monto Total Cotizado</span>
                    <p class="font-mono text-2xl font-bold text-primary mt-2">
                      $ {{ (monthlyStats()?.resumen?.montoCotizadoTotal || 164802) | number:'1.0-0' }} ARS
                    </p>
                  </div>
                  <p class="text-[11px] text-muted mt-4">100% de trabajos sugeridos</p>
                </div>

                <!-- Tarjeta 3: Monto Aprobado por Clientes -->
                <div class="p-6 rounded-3xl bg-elevated text-primary border border-border-subtle flex flex-col justify-between shadow-lg">
                  <div>
                    <span class="text-xs font-tech font-bold uppercase text-volt">Monto Aprobado por Clientes</span>
                    <p class="font-mono text-2xl font-bold text-volt mt-2">
                      $ {{ (monthlyStats()?.resumen?.montoAprobadoTotal || 0) | number:'1.0-0' }} ARS
                    </p>
                  </div>
                  <div class="mt-4 flex items-center justify-between text-[11px]">
                    <span class="text-muted">Tasa de Conversión:</span>
                    <span class="font-mono font-bold text-primary">
                      {{ approvalRate() }}%
                    </span>
                  </div>
                </div>

              </div>

              <!-- Desgloses Operativos -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                  <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary mb-3">
                    Desglose por Tipo de Rodado
                  </h4>
                  <div class="space-y-2 text-xs font-sans">
                    <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                      <span class="flex items-center gap-2 text-primary">
                        <i class="bx bx-car text-base"></i>
                        <span>Autos</span>
                      </span>
                      <span class="font-mono font-bold text-primary">
                        {{ monthlyStats()?.desglosePorTipoVehiculo?.AUTO || 1 }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                      <span class="flex items-center gap-2 text-primary">
                        <i class="bx bx-cycling text-base"></i>
                        <span>Motos</span>
                      </span>
                      <span class="font-mono font-bold text-primary">
                        {{ monthlyStats()?.desglosePorTipoVehiculo?.MOTO || 0 }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                      <span class="flex items-center gap-2 text-primary">
                        <i class="bx bxs-car text-base"></i>
                        <span>Camionetas</span>
                      </span>
                      <span class="font-mono font-bold text-primary">
                        {{ monthlyStats()?.desglosePorTipoVehiculo?.CAMIONETA || 0 }}
                      </span>
                    </div>
                  </div>
                </div>

                <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                  <h4 class="font-tech text-xs font-bold uppercase tracking-wider text-primary mb-3">
                    Órdenes por Estado de Taller
                  </h4>
                  <div class="space-y-2 text-xs font-sans">
                    <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                      <span class="text-primary">En Taller / Diagnóstico</span>
                      <span class="font-mono font-bold text-primary">
                        {{ monthlyStats()?.ordenesPorEstado?.EN_TALLER || 1 }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                      <span class="text-primary">Presupuestado</span>
                      <span class="font-mono font-bold text-amber-500">
                        {{ monthlyStats()?.ordenesPorEstado?.COTIZADO || 0 }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                      <span class="text-primary">Aprobado</span>
                      <span class="font-mono font-bold text-emerald-500">
                        {{ monthlyStats()?.ordenesPorEstado?.APROBADO || 0 }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          }

        </main>
      </div>

      <!-- ==============================================================
           3. BARRA INFERIOR TÁCTIL MOBILE (< 1024px)
           ============================================================== -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-surface/95 backdrop-blur-lg border-t border-border-subtle z-40 flex items-center justify-around px-2 shadow-lg">
        <button
          type="button"
          (click)="activeTab.set('ordenes')"
          class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-tech font-bold transition-colors"
          [class.text-volt]="activeTab() === 'ordenes'"
          [class.text-muted]="activeTab() !== 'ordenes'"
        >
          <i class="bx bx-receipt text-xl"></i>
          <span class="text-[10px] uppercase tracking-wider">Órdenes</span>
        </button>

        <!-- Botón Elevado Volt: + Nuevo Ingreso -->
        <button
          type="button"
          (click)="openNewOrderModal()"
          class="relative -top-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-volt text-white shadow-lg shadow-volt/40 active:scale-90 transition-transform font-bold text-2xl border-4 border-surface"
        >
          <i class="bx bx-plus"></i>
        </button>

        <button
          type="button"
          (click)="activeTab.set('fichero')"
          class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-tech font-bold transition-colors"
          [class.text-volt]="activeTab() === 'fichero'"
          [class.text-muted]="activeTab() !== 'fichero'"
        >
          <i class="bx bx-folder text-xl"></i>
          <span class="text-[10px] uppercase tracking-wider">Fichero</span>
        </button>

        <button
          type="button"
          (click)="activeTab.set('metricas')"
          class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-tech font-bold transition-colors"
          [class.text-volt]="activeTab() === 'metricas'"
          [class.text-muted]="activeTab() !== 'metricas'"
        >
          <i class="bx bx-bar-chart-alt-2 text-xl"></i>
          <span class="text-[10px] uppercase tracking-wider">Métricas</span>
        </button>
      </nav>

      <!-- ==============================================================
           4. MODALES INTERACTIVOS
           ============================================================== -->
      
      <!-- Modal Nuevo Ingreso -->
      @if (showNewOrderModal()) {
        <app-new-order-modal
          (close)="showNewOrderModal.set(false)"
          (orderCreated)="onOrderCreated($event)"
        />
      }

      <!-- Modal Comprobante PDF -->
      @if (showPdfModal() && currentOrder()) {
        <app-order-pdf-modal
          [order]="currentOrder()!"
          (close)="showPdfModal.set(false)"
        />
      }

      <!-- Modal Transferir Titularidad -->
      @if (showTransferOwnerModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div class="w-full max-w-md bg-surface rounded-3xl p-6 shadow-2xl border border-border-subtle space-y-4">
            <h3 class="font-display text-sm font-bold uppercase tracking-wider text-primary">
              Transferir Titularidad de Vehículo
            </h3>
            <p class="text-xs text-muted font-sans">
              Asigna un nuevo cliente como titular activo para el rodado {{ selectedVehicleDetail()?.patente }}.
            </p>

            <div class="space-y-3">
              <div>
                <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Nombre del Nuevo Titular</label>
                <input
                  type="text"
                  [(ngModel)]="transferNewOwnerName"
                  placeholder="Ej: Marcelo Gomez"
                  class="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-primary focus:outline-none focus:border-volt"
                />
              </div>
              <div>
                <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">WhatsApp / Teléfono</label>
                <input
                  type="text"
                  [(ngModel)]="transferNewOwnerPhone"
                  placeholder="Ej: 3804123456"
                  class="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono text-primary focus:outline-none focus:border-volt"
                />
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="showTransferOwnerModal.set(false)"
                class="px-4 py-2 rounded-full border border-border-subtle text-xs font-tech font-bold text-muted hover:text-primary bg-canvas transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmTransferOwner()"
                [disabled]="!transferNewOwnerName || !transferNewOwnerPhone"
                class="px-5 py-2 rounded-full bg-volt hover:bg-volt-hover text-white text-xs font-tech font-bold uppercase tracking-wider disabled:opacity-50 shadow-volt-glow transition-all"
              >
                Confirmar Transferencia
              </button>
            </div>
          </div>
        </div>
      }

    </div>
  `,
})
export class AdminShellComponent implements OnInit {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
  private ordersService = inject(OrdersService);
  private ficheroService = inject(FicheroService);

  activeTab = signal<AdminTab>('ordenes');

  // Estados de Órdenes
  ordersList = signal<any[]>([]);
  selectedOrder = signal<any | null>(null);
  currentOrder = computed(() => {
    return this.selectedOrder() || this.ordersList()[0] || null;
  });

  monthlyStats = signal<any>(null);

  // Estados de Modales
  showNewOrderModal = signal<boolean>(false);
  showPdfModal = signal<boolean>(false);

  // Estados de Búsqueda Rápida
  quickSearchQuery = '';

  // Estados de Fichero
  ficheroSearchInput = '';
  ficheroVehiculosList = signal<any[]>([]);
  selectedVehicleDetail = signal<any | null>(null);
  showTransferOwnerModal = signal<boolean>(false);
  transferNewOwnerName = '';
  transferNewOwnerPhone = '';

  // Filtros de Métricas
  selectedMetricMonth = 11;
  selectedMetricYear = 2026;

  readonly approvalRate = computed(() => {
    const stats = this.monthlyStats()?.resumen;
    if (!stats || !stats.montoCotizadoTotal || stats.montoCotizadoTotal === 0) return 0;
    return Math.round((stats.montoAprobadoTotal / stats.montoCotizadoTotal) * 100);
  });

  readonly currentOrderDateDay = computed(() => {
    const d = this.currentOrder()?.createdAt;
    if (!d) return new Date().getDate();
    return new Date(d).getDate();
  });

  readonly quickWhatsappUrl = computed(() => {
    const tel = this.currentOrder()?.cliente?.telefono || '3804556677';
    const cleanTel = tel.replace(/[^0-9]/g, '');
    const code = this.currentOrder()?.codigoOrden || '';
    return `https://wa.me/${cleanTel.startsWith('54') ? cleanTel : '549' + cleanTel}?text=Hola,%20nos%20comunicamos%20de%20Mecánica%20Gordillo%20por%20la%20orden%20${code}`;
  });

  readonly vehiclePhotoUrl = computed(() => {
    const evidencias = this.currentOrder()?.evidencias;
    if (evidencias && evidencias.length > 0 && evidencias[0].url) {
      return evidencias[0].url;
    }
    return 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1280&q=80';
  });

  formatOrderCode(code: string | undefined): string {
    if (!code) return '';
    return code.startsWith('#') ? code : `#${code}`;
  }

  ngOnInit() {
    this.loadOrders();
    this.loadMonthlyStats();
    this.initialFicheroLoad();
  }

  loadOrders() {
    this.ordersService.getOrders().subscribe({
      next: (orders) => {
        this.ordersList.set(orders || []);
        if (orders && orders.length > 0 && !this.selectedOrder()) {
          this.selectedOrder.set(orders[0]);
        }
      },
      error: () => {},
    });
  }

  loadMonthlyStats() {
    this.ordersService.getMonthlyStats(this.selectedMetricYear, this.selectedMetricMonth).subscribe({
      next: (res) => this.monthlyStats.set(res),
      error: () => {},
    });
  }

  initialFicheroLoad() {
    this.ficheroService.buscar('').subscribe({
      next: (res) => {
        this.ficheroVehiculosList.set(res?.vehiculos || []);
      },
      error: () => {},
    });
  }

  openNewOrderModal() {
    this.showNewOrderModal.set(true);
  }

  onOrderCreated(newOrder: any) {
    this.loadOrders();
    this.loadMonthlyStats();
    if (newOrder) {
      this.selectedOrder.set(newOrder);
    }
  }

  onQuickSearch() {
    if (!this.quickSearchQuery.trim()) return;
    this.activeTab.set('fichero');
    this.ficheroSearchInput = this.quickSearchQuery;
    this.onFicheroSearch();
  }

  onFicheroSearch() {
    this.ficheroService.buscar(this.ficheroSearchInput).subscribe({
      next: (res) => {
        this.ficheroVehiculosList.set(res?.vehiculos || []);
      },
      error: () => {},
    });
  }

  onSelectVehicleFicha(patente: string) {
    if (!patente) return;
    this.ficheroService.getVehicleByPlate(patente).subscribe({
      next: (res) => {
        this.selectedVehicleDetail.set(res?.vehiculo || null);
      },
      error: () => {},
    });
  }

  async confirmTransferOwner() {
    const v = this.selectedVehicleDetail();
    if (!v || !this.transferNewOwnerName || !this.transferNewOwnerPhone) return;

    try {
      const newClient = await firstValueFrom(
        this.ficheroService.createClient({
          nombre: this.transferNewOwnerName,
          telefono: this.transferNewOwnerPhone,
        })
      );

      await firstValueFrom(
        this.ficheroService.assignTitular({
          vehiculoId: v.id,
          clienteId: newClient.id,
          esTitularActual: true,
        })
      );

      this.showTransferOwnerModal.set(false);
      this.transferNewOwnerName = '';
      this.transferNewOwnerPhone = '';
      this.onSelectVehicleFicha(v.patente);
      alert('Titularidad transferida con éxito');
    } catch {
      alert('Error al transferir titularidad');
    }
  }

  getOrderStatusLabel(order: any): string {
    if (!order) return 'EN TALLER';
    if (order.estado === 'APROBADO' || Number(order.totalAprobado) > 0) {
      const cot = Number(order.totalCotizado || 0);
      const apr = Number(order.totalAprobado || 0);
      if (apr < cot && cot > 0) {
        const aprobados = (order.motivos || []).filter((m: any) => m.estado === 'APROBADO').length;
        const total = (order.motivos || []).length;
        return total > 0 ? `APROBADO PARCIAL (${aprobados}/${total})` : 'APROBADO PARCIAL';
      }
      return 'APROBADO TOTAL';
    }
    return order.estado || 'EN TALLER';
  }

  isOrderApproved(ord: any): boolean {
    return ord?.estado === 'APROBADO' || Number(ord?.totalAprobado) > 0;
  }

  isOrderFullyApproved(ord: any): boolean {
    if (!this.isOrderApproved(ord)) return false;
    const cot = Number(ord?.totalCotizado || 0);
    const apr = Number(ord?.totalAprobado || 0);
    return apr >= cot && cot > 0;
  }

  isOrderPartiallyApproved(ord: any): boolean {
    if (!this.isOrderApproved(ord)) return false;
    const cot = Number(ord?.totalCotizado || 0);
    const apr = Number(ord?.totalAprobado || 0);
    return apr < cot;
  }

  getOrderListBadge(ord: any): string {
    if (this.isOrderFullyApproved(ord)) return 'Aprobado Total';
    if (this.isOrderPartiallyApproved(ord)) return 'Aprobado Parcial';
    return ord?.estado === 'COTIZADO' ? 'Cotizado' : 'En Taller';
  }
}
