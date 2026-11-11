import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';
import { FicheroService } from '../../core/services/fichero.service';
import { NewOrderModalComponent } from './new-order-modal.component';
import { OrderPdfModalComponent } from '../common/order-pdf-modal.component';
import { formatStandardPlate } from '../../core/utils/plate-formatter';

export type AdminTab = 'ordenes' | 'fichero' | 'metricas';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NewOrderModalComponent, OrderPdfModalComponent],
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
                {{ authService.currentUser()?.nombre || 'Maxi' }}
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
        
        <!-- ========================================== -->
        <!-- PESTAÑA 1: ÓRDENES ACTIVAS (COCKPIT BENTO)  -->
        <!-- ========================================== -->
        @if (activeTab() === 'ordenes') {
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            <!-- Columna Izquierda (8 cols): Tarjeta Principal de Vehículo Activo -->
            <div class="lg:col-span-8 flex flex-col gap-6">
              
              <!-- Tarjeta de Auto Seleccionado (Calcada de la Imagen 2) -->
              <div class="relative w-full rounded-3xl lg:rounded-4xl bg-vehicle-stage border border-border-subtle shadow-md overflow-hidden">
                <!-- Cabecera Superior: Estado y Patente -->
                <div class="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
                  <span class="px-3.5 py-1.5 rounded-full bg-white/90 text-carbon font-sans text-xs font-bold uppercase tracking-wider shadow-sm">
                    {{ currentOrder()?.estado || 'EN TALLER' }} · BOX 1
                  </span>
                  <div class="px-3.5 py-1.5 rounded-full bg-carbon text-white font-mono text-xs font-semibold tracking-wider shadow-sm flex items-center gap-1.5">
                    <i class="bx bx-car text-volt text-sm"></i>
                    <span>{{ currentOrder()?.vehiculo?.patente || 'AA 123 BB' }}</span>
                    <span class="text-zinc-400">({{ currentOrder()?.vehiculo?.anio || '2021' }})</span>
                  </div>
                </div>

                <!-- Imagen del Vehículo -->
                <div class="relative h-64 sm:h-80 w-full overflow-hidden flex items-center justify-center">
                  <img
                    [src]="vehiclePhotoUrl()"
                    alt="Vehículo en Taller"
                    class="h-full w-full object-cover object-center"
                  />

                  <!-- Widgets Flotantes Glassmorphism Bento (Izquierda) -->
                  <div class="absolute left-4 top-16 flex flex-col gap-2.5">
                    <!-- Widget KM -->
                    <div class="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-white/60 shadow-sm">
                      <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-volt text-carbon font-bold text-base shadow-sm">
                        <i class="bx bx-tachometer"></i>
                      </div>
                      <div>
                        <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Kilometraje</p>
                        <p class="font-mono text-xs font-bold text-carbon">
                          {{ (currentOrder()?.kilometrajeIngreso || 48500) | number }} KM
                        </p>
                      </div>
                    </div>

                    <!-- Widget Monto Aprobado -->
                    <div class="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-white/60 shadow-sm">
                      <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-volt text-carbon font-bold text-base shadow-sm">
                        <i class="bx bx-check-shield"></i>
                      </div>
                      <div>
                        <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Aprobado Cliente</p>
                        <p class="font-mono text-xs font-bold" [class.text-emerald-700]="currentOrder()?.totalAprobado > 0" [class.text-carbon]="!currentOrder()?.totalAprobado">
                          \${{ (currentOrder()?.totalAprobado || 0) | number:'1.0-0' }}
                        </p>
                      </div>
                    </div>

                    <!-- Widget Presupuesto Cotizado Total -->
                    <div class="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/85 backdrop-blur-md border border-white/60 shadow-sm">
                      <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-carbon text-volt font-bold text-base shadow-sm">
                        <i class="bx bx-calculator"></i>
                      </div>
                      <div>
                        <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Total Cotizado</p>
                        <p class="font-mono text-xs font-bold text-carbon">
                          \${{ (currentOrder()?.totalCotizado || 164802) | number:'1.0-0' }}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Barra Flotante Inferior de la Tarjeta Principal -->
                <div class="p-4 sm:p-5 bg-white/95 backdrop-blur-sm border-t border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h3 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-carbon">
                      {{ currentOrder()?.vehiculo?.marca || 'TOYOTA' }} {{ currentOrder()?.vehiculo?.modelo || 'COROLLA 2.0 SEG' }}
                    </h3>
                    <p class="text-xs text-muted mt-0.5 line-clamp-1">
                      Orden #{{ currentOrder()?.codigoOrden || '202611110001' }} · {{ currentOrder()?.motivos?.length || 2 }} Trabajos Registrados
                    </p>
                  </div>

                  <div class="flex items-center gap-2 w-full sm:w-auto">
                    <!-- Botón Comprobante PDF -->
                    <button
                      type="button"
                      (click)="showPdfModal.set(true)"
                      class="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-canvas hover:bg-zinc-200 text-carbon font-sans text-xs font-bold uppercase tracking-wider transition-colors border border-border-subtle"
                    >
                      <i class="bx bx-printer text-base"></i>
                      <span>PDF</span>
                    </button>

                    <!-- Botón Ver Orden Pública -->
                    <a
                      [routerLink]="'/orden/' + (currentOrder()?.hashToken || 'orden_demo_hash_abc123')"
                      target="_blank"
                      class="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-carbon hover:bg-carbon/90 text-white font-sans text-xs font-bold uppercase tracking-wider transition-colors shadow-sm active:scale-95"
                    >
                      <span>Ver Vista Cliente</span>
                      <i class="bx bx-up-arrow-alt rotate-45 text-volt text-base"></i>
                    </a>
                  </div>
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
                    <p class="font-display text-sm font-bold uppercase tracking-wider text-carbon truncate">
                      {{ currentOrder()?.cliente?.nombre || 'Roberto Carlos Fernández' }}
                    </p>
                    <p class="text-xs text-muted font-mono">
                      {{ currentOrder()?.cliente?.telefono || '+54 9 380 455-6677' }}
                    </p>
                  </div>
                  <span class="text-[10px] text-muted font-sans">Av. San Nicolás de Bari 450 · La Rioja</span>
                </div>

                <!-- Tarjeta 2: Fecha y Turno (Badge Volt) -->
                <div class="p-4 rounded-3xl bg-white border border-border-subtle shadow-sm flex flex-col justify-between">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted">Fecha Ingreso</span>
                    <i class="bx bx-calendar-event text-carbon text-lg"></i>
                  </div>
                  <div class="flex items-center gap-3 my-2">
                    <div class="h-10 w-10 rounded-2xl bg-volt text-carbon font-mono font-bold flex flex-col items-center justify-center text-xs leading-none shadow-sm">
                      <span class="text-[8px] uppercase">HOY</span>
                      <span>{{ currentOrderDateDay() }}</span>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">En Taller</p>
                      <p class="text-[10px] text-muted font-sans">Combustible: {{ currentOrder()?.nivelCombustible || '1/2' }}</p>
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
                      \${{ (monthlyStats()?.resumen?.montoCotizadoTotal || 164802) | number:'1.0-0' }} ARS
                    </p>
                  </div>
                  <span class="text-[10px] text-zinc-400 font-sans">Mecánica Gordillo · La Rioja</span>
                </div>
              </div>

            </div>

            <!-- Columna Derecha (4 cols): Panel de Acciones Rápidas (Grilla 2x2) y Selector de Órdenes -->
            <div class="lg:col-span-4 flex flex-col gap-4">
              
              <!-- Acciones Rápidas Bento -->
              <div class="p-5 rounded-3xl bg-white border border-border-subtle shadow-sm">
                <h3 class="font-display text-xs font-bold uppercase tracking-wider text-carbon mb-4">
                  Acciones Rápidas
                </h3>

                <!-- Grilla 2x2 Bento -->
                <div class="grid grid-cols-2 gap-3 mb-4">
                  <!-- Botón Negro Primario: + Nuevo Ingreso -->
                  <button
                    type="button"
                    (click)="openNewOrderModal()"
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
                    [href]="quickWhatsappUrl()"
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

                <!-- Buscador Rápido -->
                <div class="pt-3 border-t border-border-subtle">
                  <div class="relative flex items-center gap-2">
                    <input
                      type="text"
                      [(ngModel)]="quickSearchQuery"
                      (keyup.enter)="onQuickSearch()"
                      placeholder="Buscar patente o cliente..."
                      class="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-carbon focus:outline-none focus:border-carbon"
                    />
                    <button
                      type="button"
                      (click)="onQuickSearch()"
                      class="h-10 px-3.5 rounded-xl bg-volt text-carbon font-bold text-xs uppercase tracking-wider shadow-sm active:scale-95 transition-all"
                    >
                      <i class="bx bx-search"></i>
                    </button>
                  </div>
                </div>

              </div>

              <!-- Lista de Órdenes Recientes del Taller -->
              <div class="p-5 rounded-3xl bg-white border border-border-subtle shadow-sm flex-1">
                <div class="flex items-center justify-between mb-3">
                  <h3 class="font-display text-xs font-bold uppercase tracking-wider text-carbon">
                    Órdenes en Taller ({{ ordersList().length }})
                  </h3>
                  <button
                    type="button"
                    (click)="loadOrders()"
                    class="text-[11px] font-sans text-muted hover:text-carbon flex items-center gap-1"
                  >
                    <i class="bx bx-refresh"></i>
                    <span>Actualizar</span>
                  </button>
                </div>

                <div class="divide-y divide-border-subtle max-h-72 overflow-y-auto space-y-1">
                  @for (ord of ordersList(); track ord.id) {
                    <div
                      (click)="selectedOrder.set(ord)"
                      class="py-2.5 px-3 rounded-xl cursor-pointer transition-colors flex items-center justify-between text-xs"
                      [class.bg-canvas]="selectedOrder()?.id === ord.id"
                      [class.hover:bg-zinc-50]="selectedOrder()?.id !== ord.id"
                    >
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="font-mono font-bold text-carbon">#{{ ord.codigoOrden }}</span>
                          <span class="font-mono text-[11px] bg-zinc-200 px-1.5 py-0.5 rounded text-carbon font-semibold">
                            {{ ord.vehiculo?.patente || 'EN TRÁMITE' }}
                          </span>
                        </div>
                        <p class="text-[11px] text-muted truncate max-w-[180px] mt-0.5">
                          {{ ord.vehiculo?.marca }} {{ ord.vehiculo?.modelo }} · {{ ord.cliente?.nombre }}
                        </p>
                      </div>

                      <div class="text-right">
                        <span class="font-mono font-bold text-carbon block">
                          \${{ (ord.totalAprobado > 0 ? ord.totalAprobado : ord.totalCotizado) | number:'1.0-0' }}
                        </span>
                        <span
                          class="text-[9px] font-bold uppercase"
                          [class.text-emerald-600]="ord.totalAprobado > 0"
                          [class.text-amber-600]="ord.totalAprobado === 0"
                        >
                          {{ ord.totalAprobado > 0 ? 'Aprobado' : 'Cotizado' }}
                        </span>
                      </div>
                    </div>
                  } @empty {
                    <div class="py-6 text-center text-xs text-muted">
                      No hay órdenes registradas. Haz clic en <strong>+ Nuevo Ingreso</strong> para comenzar.
                    </div>
                  }
                </div>
              </div>

            </div>

          </div>
        }

        <!-- ========================================== -->
        <!-- PESTAÑA 2: FICHERO TÉCNICO DE VEHÍCULOS     -->
        <!-- ========================================== -->
        @if (activeTab() === 'fichero') {
          <div class="space-y-6">
            <!-- Barra Superior Fichero -->
            <div class="p-6 rounded-3xl bg-white border border-border-subtle shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 class="font-display text-lg font-bold uppercase tracking-wider text-carbon">
                  FICHERO HISTÓRICO DE VEHÍCULOS (LA RIOJA)
                </h2>
                <p class="text-xs text-muted font-sans mt-0.5">
                  Búsqueda instantánea por patente argentina, DNI o titular desacoplado.
                </p>
              </div>

              <!-- Input Búsqueda en Fichero -->
              <div class="relative w-full sm:w-96 flex items-center gap-2">
                <input
                  type="text"
                  [(ngModel)]="ficheroSearchInput"
                  (keyup.enter)="onFicheroSearch()"
                  placeholder="Buscar patente (ej: AA 123 BB o 123 AAA)..."
                  class="w-full h-11 px-4 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-carbon uppercase focus:outline-none focus:border-carbon"
                />
                <button
                  type="button"
                  (click)="onFicheroSearch()"
                  class="h-11 px-4 rounded-xl bg-volt text-carbon font-bold text-xs uppercase tracking-wider shadow-sm active:scale-95 transition-all"
                >
                  <i class="bx bx-search text-base"></i>
                </button>
              </div>
            </div>

            <!-- Ficha Técnica Expandida de Vehículo si está seleccionado -->
            @if (selectedVehicleDetail(); as vDetail) {
              <div class="p-6 rounded-3xl bg-white border border-border-subtle shadow-md space-y-6">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
                  <div class="flex items-center gap-3">
                    <span class="h-12 w-12 rounded-2xl bg-carbon text-volt font-bold flex items-center justify-center text-xl">
                      <i class="bx bx-car"></i>
                    </span>
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-base font-bold bg-carbon text-volt px-2.5 py-1 rounded-lg">
                          {{ vDetail.patente || 'SIN PATENTE' }}
                        </span>
                        <span class="font-display text-base font-bold uppercase text-carbon">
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
                      class="px-4 py-2 rounded-full bg-canvas hover:bg-zinc-200 border border-border-subtle text-xs font-sans font-bold uppercase tracking-wider text-carbon flex items-center gap-1.5"
                    >
                      <i class="bx bx-transfer-alt text-base"></i>
                      <span>Transferir Titularidad</span>
                    </button>
                    <button
                      type="button"
                      (click)="selectedVehicleDetail.set(null)"
                      class="h-8 w-8 rounded-full bg-canvas text-zinc-400 hover:text-carbon flex items-center justify-center"
                    >
                      <i class="bx bx-x text-lg"></i>
                    </button>
                  </div>
                </div>

                <!-- Titular Actual -->
                <div class="p-4 rounded-2xl bg-canvas border border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <span class="text-[10px] font-mono font-bold uppercase text-muted tracking-wider block">Titular Registrado</span>
                    <p class="font-display text-sm font-bold uppercase text-carbon">
                      {{ vDetail.titulares?.[0]?.cliente?.nombre || 'Sin titular asignado' }}
                    </p>
                    <p class="font-mono text-xs text-muted">
                      Teléfono WhatsApp: {{ vDetail.titulares?.[0]?.cliente?.telefono || '-' }}
                    </p>
                  </div>
                  <span class="text-[11px] font-mono px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    ✓ Titular Activo
                  </span>
                </div>

                <!-- Historial Cronológico de Órdenes del Rodado -->
                <div>
                  <h3 class="font-display text-xs font-bold uppercase tracking-wider text-carbon mb-3">
                    Historial de Servicios en Taller ({{ vDetail.ordenes?.length || 0 }})
                  </h3>

                  <div class="divide-y divide-border-subtle rounded-2xl border border-border-subtle overflow-hidden">
                    @for (ord of vDetail.ordenes; track ord.id) {
                      <div class="p-3.5 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-3">
                          <span class="font-mono font-bold text-carbon bg-canvas px-2.5 py-1 rounded-lg border border-border-subtle">
                            #{{ ord.codigoOrden }}
                          </span>
                          <div>
                            <span class="font-sans font-semibold text-carbon">
                              {{ ord.createdAt | date:'dd/MM/yyyy' }} · {{ ord.kilometrajeIngreso | number }} KM
                            </span>
                            <span class="text-[10px] text-muted block">{{ ord.estado }}</span>
                          </div>
                        </div>

                        <div class="flex items-center gap-3">
                          <span class="font-mono font-bold text-carbon">
                            \${{ ord.totalAprobado | number:'1.0-0' }} ARS
                          </span>
                          <a
                            [routerLink]="'/orden/' + ord.hashToken"
                            target="_blank"
                            class="px-3 py-1 rounded-full bg-carbon text-white text-[11px] font-bold uppercase"
                          >
                            Ver Orden ↗
                          </a>
                        </div>
                      </div>
                    } @empty {
                      <div class="p-4 text-center text-xs text-muted bg-white">
                        No hay órdenes históricas asociadas a este vehículo.
                      </div>
                    }
                  </div>
                </div>
              </div>
            }

            <!-- Resultados de Búsqueda o Listado Inicial -->
            <div class="rounded-3xl bg-white p-6 border border-border-subtle shadow-sm">
              <h3 class="font-display text-xs font-bold uppercase tracking-wider text-carbon mb-4">
                Vehículos Registrados en el Fichero
              </h3>

              <div class="divide-y divide-border-subtle">
                @for (veh of ficheroVehiculosList(); track veh.id) {
                  <div class="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div class="flex items-center gap-3.5">
                      <span class="font-mono text-sm font-bold bg-canvas px-3 py-1.5 rounded-lg border border-border-subtle text-carbon">
                        {{ veh.patente || 'SIN PATENTE' }}
                      </span>
                      <div>
                        <p class="font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-carbon">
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
                      class="px-4 py-2 rounded-full bg-carbon text-white hover:bg-carbon/90 text-xs font-bold uppercase tracking-wider transition-colors active:scale-95 shadow-sm"
                    >
                      Ver Ficha Técnica
                    </button>
                  </div>
                } @empty {
                  <div class="py-8 text-center text-xs text-muted">
                    No se encontraron vehículos en el fichero. Ingrese una patente en el buscador superior.
                  </div>
                }
              </div>
            </div>
          </div>
        }

        <!-- ========================================== -->
        <!-- PESTAÑA 3: MÉTRICAS Y TELEMETRÍA MENSUAL   -->
        <!-- ========================================== -->
        @if (activeTab() === 'metricas') {
          <div class="rounded-3xl bg-white p-6 border border-border-subtle shadow-sm space-y-6">
            
            <!-- Cabecera de Métricas con Filtro de Mes/Año -->
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
              <div>
                <h2 class="font-display text-lg font-bold uppercase tracking-wider text-carbon">
                  TELEMETRÍA Y CONTROL DE GESTIÓN MENSUAL
                </h2>
                <p class="text-xs text-muted font-sans mt-0.5">
                  Control de facturación, balance cotizado vs aprobado y rendimiento del taller de Maxi.
                </p>
              </div>

              <!-- Selectores Mes / Año -->
              <div class="flex items-center gap-2">
                <select
                  [(ngModel)]="selectedMetricMonth"
                  (change)="loadMonthlyStats()"
                  class="h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans font-bold text-carbon"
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
                  class="h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono font-bold text-carbon"
                >
                  <option [value]="2025">2025</option>
                  <option [value]="2026">2026</option>
                  <option [value]="2027">2027</option>
                </select>
              </div>
            </div>

            <!-- Grilla Bento de Tarjetas de Métricas -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
              
              <!-- Tarjeta 1: Total Vehículos Ingresados -->
              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle flex flex-col justify-between">
                <div>
                  <span class="text-xs font-mono font-bold uppercase text-muted">Vehículos Ingresados</span>
                  <p class="font-display text-3xl font-bold text-carbon mt-2">
                    {{ monthlyStats()?.resumen?.totalIngresados || 1 }}
                  </p>
                </div>
                <p class="text-[11px] text-muted mt-4">Registrados en el mes actual</p>
              </div>

              <!-- Tarjeta 2: Monto Cotizado -->
              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle flex flex-col justify-between">
                <div>
                  <span class="text-xs font-mono font-bold uppercase text-muted">Monto Total Cotizado</span>
                  <p class="font-mono text-2xl font-bold text-carbon mt-2">
                    \${{ (monthlyStats()?.resumen?.montoCotizadoTotal || 164802) | number:'1.0-0' }} ARS
                  </p>
                </div>
                <p class="text-[11px] text-muted mt-4">100% de trabajos y repuestos sugeridos</p>
              </div>

              <!-- Tarjeta 3: Monto Aprobado por Clientes -->
              <div class="p-5 rounded-2xl bg-carbon text-white border border-border-dark flex flex-col justify-between shadow-md">
                <div>
                  <span class="text-xs font-mono font-bold uppercase text-volt">Monto Aprobado por Clientes</span>
                  <p class="font-mono text-2xl font-bold text-volt mt-2">
                    \${{ (monthlyStats()?.resumen?.montoAprobadoTotal || 0) | number:'1.0-0' }} ARS
                  </p>
                </div>
                <div class="mt-4 flex items-center justify-between text-[11px]">
                  <span class="text-zinc-400">Tasa de Aprobación:</span>
                  <span class="font-mono font-bold text-white">
                    {{ approvalRate() }}%
                  </span>
                </div>
              </div>

            </div>

            <!-- Desglose por Tipos de Rodados & Estados -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
              <!-- Desglose por Tipo de Rodado -->
              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                <h4 class="font-display text-xs font-bold uppercase tracking-wider text-carbon mb-3">
                  Desglose por Tipo de Rodado
                </h4>
                <div class="space-y-2 text-xs font-sans">
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="flex items-center gap-2 text-carbon">
                      <i class="bx bx-car text-base"></i>
                      <span>Autos</span>
                    </span>
                    <span class="font-mono font-bold text-carbon">
                      {{ monthlyStats()?.desglosePorTipoVehiculo?.AUTO || 1 }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="flex items-center gap-2 text-carbon">
                      <i class="bx bx-cycling text-base"></i>
                      <span>Motos</span>
                    </span>
                    <span class="font-mono font-bold text-carbon">
                      {{ monthlyStats()?.desglosePorTipoVehiculo?.MOTO || 0 }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="flex items-center gap-2 text-carbon">
                      <i class="bx bxs-car text-base"></i>
                      <span>Camionetas</span>
                    </span>
                    <span class="font-mono font-bold text-carbon">
                      {{ monthlyStats()?.desglosePorTipoVehiculo?.CAMIONETA || 0 }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Desglose por Estados de la Orden -->
              <div class="p-5 rounded-2xl bg-canvas border border-border-subtle">
                <h4 class="font-display text-xs font-bold uppercase tracking-wider text-carbon mb-3">
                  Órdenes por Estado Operativo
                </h4>
                <div class="space-y-2 text-xs font-sans">
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="text-carbon">En Taller / Diagnóstico</span>
                    <span class="font-mono font-bold text-carbon">
                      {{ monthlyStats()?.ordenesPorEstado?.EN_TALLER || 1 }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="text-carbon">Presupuestado / Cotizado</span>
                    <span class="font-mono font-bold text-amber-600">
                      {{ monthlyStats()?.ordenesPorEstado?.COTIZADO || 0 }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="text-carbon">Aprobado por Cliente</span>
                    <span class="font-mono font-bold text-emerald-600">
                      {{ monthlyStats()?.ordenesPorEstado?.APROBADO || 0 }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between py-1.5 border-b border-border-subtle">
                    <span class="text-carbon">Entregado</span>
                    <span class="font-mono font-bold text-zinc-600">
                      {{ monthlyStats()?.ordenesPorEstado?.ENTREGADO || 0 }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        }

      </main>

      <!-- 3. Barra Inferior Táctil Mobile (< 1024px) -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-white/95 backdrop-blur-lg border-t border-border-subtle z-40 flex items-center justify-around px-2 shadow-lg">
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

        <!-- Botón Elevado Volt: + Nuevo Ingreso -->
        <button
          type="button"
          (click)="openNewOrderModal()"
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

      <!-- 4. Modales Interactivos -->
      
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
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-carbon/70 backdrop-blur-sm">
          <div class="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-border-subtle space-y-4">
            <h3 class="font-display text-sm font-bold uppercase tracking-wider text-carbon">
              Transferir Titularidad de Vehículo
            </h3>
            <p class="text-xs text-muted">
              Asigna un nuevo cliente como titular activo para el rodado {{ selectedVehicleDetail()?.patente }}.
            </p>

            <div class="space-y-3">
              <div>
                <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">Nombre del Nuevo Titular</label>
                <input
                  type="text"
                  [(ngModel)]="transferNewOwnerName"
                  placeholder="Ej: Marcelo Gomez"
                  class="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-sans text-carbon focus:outline-none focus:border-carbon"
                />
              </div>
              <div>
                <label class="block text-[11px] font-mono font-bold uppercase text-muted mb-1">WhatsApp / Teléfono</label>
                <input
                  type="text"
                  [(ngModel)]="transferNewOwnerPhone"
                  placeholder="Ej: 3804123456"
                  class="w-full h-10 px-3 rounded-xl bg-canvas border border-border-subtle text-xs font-mono text-carbon focus:outline-none focus:border-carbon"
                />
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="showTransferOwnerModal.set(false)"
                class="px-4 py-2 rounded-full border border-border-subtle text-xs font-sans font-bold text-muted hover:text-carbon"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="confirmTransferOwner()"
                [disabled]="!transferNewOwnerName || !transferNewOwnerPhone"
                class="px-5 py-2 rounded-full bg-carbon text-white text-xs font-sans font-bold uppercase tracking-wider disabled:opacity-50"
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
      // 1. Crear nuevo cliente
      const newClient = await firstValueFrom(
        this.ficheroService.createClient({
          nombre: this.transferNewOwnerName,
          telefono: this.transferNewOwnerPhone,
        })
      );

      // 2. Asignar como nuevo titular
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
}
