---
name: zenith-bento-ui-kit
description: Guía y componentes Standalone en Angular + Tailwind CSS para el Sistema de Diseño 'Zenith Volt Editorial + Bento Cockpit' con Boxicons, widgets glassmorphism, botones Volt Lime y arquitectura mobile-first.
---

# Zenith Bento UI Kit (Con Boxicons & Mobile-First)

Esta skill proporciona componentes reutilizables, patrones de maquetación y directrices de implementación para la interfaz **Zenith Volt Editorial + Bento Cockpit** del proyecto **Mecanica-Maxi**, calcando el lenguaje visual de las imágenes de referencia y priorizando el flujo táctil en smartphones.

---

## 1. Tokens de Estilo y Setup de Boxicons

### Instalación / Inclusión de Boxicons:
```html
<!-- En index.html o import en styles.scss -->
<link href='https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css' rel='stylesheet'>
```

### Clases de Utilidad y Colores Clave:
```css
/* Colores Clave */
--color-canvas: #F2F3F5;        /* Fondo alabastro suave */
--color-surface: #FFFFFF;       /* Tarjetas y superficies */
--color-carbon: #111315;        /* Negro carbón profundo */
--color-volt: #B8F224;          /* Verde Lima Eléctrico / Volt */
--color-volt-hover: #A3E635;

/* Fondos y Efectos */
--bg-vehicle-stage: linear-gradient(135deg, #D8DADD 0%, #E8EAED 100%);
```

---

## 2. Componente de Tarjeta Principal de Vehículo (`VehicleCardComponent`)
*Basado en la tarjeta central de la Imagen de Referencia 2 (Bento Cockpit).*

```typescript
import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface VehicleCardData {
  patente: string;
  marcaModelo: string;
  anio: number;
  estado: 'EN_TALLER' | 'COTIZADO' | 'APROBADO' | 'LISTO' | 'ENTREGADO';
  kilometraje: number;
  montoAprobado: number;
  fotoUrl: string;
  motivosResumen: string;
  ordenId: string;
}

@Component({
  selector: 'app-vehicle-card',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative w-full overflow-hidden rounded-3xl lg:rounded-4xl bg-vehicle-stage border border-border-subtle shadow-md">
      <!-- Cabecera Superior Flotante: Estado y Patente -->
      <div class="absolute top-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between">
        <span class="px-3 py-1 rounded-full bg-white/90 text-carbon font-sans text-[11px] font-bold uppercase tracking-wider shadow-sm">
          {{ data().estado.replace('_', ' ') }}
        </span>
        <div class="px-3.5 py-1.5 rounded-full bg-carbon text-white font-mono text-xs font-semibold tracking-wider shadow-sm flex items-center gap-1.5">
          <i class="bx bx-car text-volt text-sm"></i>
          <span>{{ data().patente }}</span>
          <span class="text-zinc-400">({{ data().anio }})</span>
        </div>
      </div>

      <!-- Imagen Real de Evidencia del Vehículo -->
      <div class="relative h-64 sm:h-80 w-full overflow-hidden flex items-center justify-center">
        <img
          [src]="data().fotoUrl"
          [alt]="data().marcaModelo"
          class="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-105"
          loading="lazy"
        />

        <!-- Widgets Flotantes Translúcidos a la Izquierda (Glassmorphism Bento) -->
        <div class="absolute left-3.5 top-14 flex flex-col gap-2">
          <!-- Widget Kilometraje -->
          <div class="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/80 backdrop-blur-md border border-white/60 shadow-sm">
            <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-volt text-carbon font-bold text-base shadow-sm">
              <i class="bx bx-tachometer"></i>
            </div>
            <div>
              <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Kilometraje</p>
              <p class="font-mono text-xs font-bold text-carbon">{{ data().kilometraje | number }} KM</p>
            </div>
          </div>

          <!-- Widget Monto Aprobado -->
          <div class="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/80 backdrop-blur-md border border-white/60 shadow-sm">
            <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-volt text-carbon font-bold text-base shadow-sm">
              <i class="bx bx-dollar-circle"></i>
            </div>
            <div>
              <p class="text-[9px] uppercase font-bold text-muted tracking-wider">Monto Aprobado</p>
              <p class="font-mono text-xs font-bold text-carbon">$ {{ data().montoAprobado | number:'1.0-0' }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Barra Flotante Inferior: Resumen y Acción Táctil -->
      <div class="p-3.5 sm:p-5 bg-white/95 backdrop-blur-sm border-t border-border-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <h3 class="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-carbon truncate">
            {{ data().marcaModelo }}
          </h3>
          <p class="text-xs text-muted mt-0.5 line-clamp-1">
            {{ data().motivosResumen }}
          </p>
        </div>

        <button
          type="button"
          (click)="verOrden.emit(data().ordenId)"
          class="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-carbon hover:bg-carbon/90 text-white font-sans text-xs font-bold uppercase tracking-wider transition-colors shadow-sm active:scale-95"
        >
          <span>Ver Orden</span>
          <i class="bx bx-up-arrow-alt rotate-45 text-volt text-base"></i>
        </button>
      </div>
    </div>
  `,
})
export class VehicleCardComponent {
  data = input.required<VehicleCardData>();
  verOrden = output<string>();
}
```

---

## 3. Barra de Navegación Inferior Mobile Táctil (`MobileBottomNavComponent`)
*Diseñada exclusivamente para la experiencia en celulares Android (< 1024px).*

```typescript
import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export type NavTab = 'ordenes' | 'nuevo' | 'fichero' | 'metricas';

@Component({
  selector: 'app-mobile-bottom-nav',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-white/95 backdrop-blur-lg border-t border-border-subtle z-50 flex items-center justify-around px-2 shadow-lg">
      <!-- 1. Órdenes Activas -->
      <button
        type="button"
        (click)="tabChange.emit('ordenes')"
        class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-sans font-bold transition-colors"
        [class.text-carbon]="activeTab() === 'ordenes'"
        [class.text-zinc-400]="activeTab() !== 'ordenes'"
      >
        <i class="bx bx-receipt text-xl"></i>
        <span class="text-[10px] uppercase tracking-wider">Órdenes</span>
      </button>

      <!-- 2. Botón Elevado Volt: + Nuevo Ingreso -->
      <button
        type="button"
        (click)="tabChange.emit('nuevo')"
        class="relative -top-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-volt text-carbon shadow-xl shadow-volt/30 active:scale-90 transition-transform font-bold text-2xl border-4 border-canvas"
      >
        <i class="bx bx-plus"></i>
      </button>

      <!-- 3. Fichero de Patentes -->
      <button
        type="button"
        (click)="tabChange.emit('fichero')"
        class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-sans font-bold transition-colors"
        [class.text-carbon]="activeTab() === 'fichero'"
        [class.text-zinc-400]="activeTab() !== 'fichero'"
      >
        <i class="bx bx-folder text-xl"></i>
        <span class="text-[10px] uppercase tracking-wider">Fichero</span>
      </button>

      <!-- 4. Métricas del Mes -->
      <button
        type="button"
        (click)="tabChange.emit('metricas')"
        class="flex flex-col items-center gap-1 py-1 px-3 text-xs font-sans font-bold transition-colors"
        [class.text-carbon]="activeTab() === 'metricas'"
        [class.text-zinc-400]="activeTab() !== 'metricas'"
      >
        <i class="bx bx-bar-chart-alt-2 text-xl"></i>
        <span class="text-[10px] uppercase tracking-wider">Métricas</span>
      </button>
    </nav>
  `,
})
export class MobileBottomNavComponent {
  activeTab = input<NavTab>('ordenes');
  tabChange = output<NavTab>();
}
```

---

## 4. Franja de Telemetría (Cinta de 5 Columnas de la Web Pública)
*Basada en la cinta horizontal de la Imagen de Referencia 1 (Zenith).*

```html
<div class="w-full bg-white border-y border-border-subtle py-8 px-4">
  <div class="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-6 text-center">
    <!-- Métrica 1 -->
    <div class="flex flex-col items-center">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-volt/20 text-carbon text-lg mb-2">
        <i class="bx bx-tachometer text-carbon"></i>
      </div>
      <p class="font-display text-2xl sm:text-3xl font-bold text-carbon">15+</p>
      <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-0.5">Años de Trayectoria</p>
    </div>

    <!-- Métrica 2 -->
    <div class="flex flex-col items-center">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-volt/20 text-carbon text-lg mb-2">
        <i class="bx bx-car text-carbon"></i>
      </div>
      <p class="font-display text-2xl sm:text-3xl font-bold text-carbon">8.500+</p>
      <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-0.5">Vehículos Reparados</p>
    </div>

    <!-- Métrica 3 -->
    <div class="flex flex-col items-center">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-volt/20 text-carbon text-lg mb-2">
        <i class="bx bx-scan text-carbon"></i>
      </div>
      <p class="font-display text-2xl sm:text-3xl font-bold text-carbon">100%</p>
      <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-0.5">Diagnóstico Digital</p>
    </div>

    <!-- Métrica 4 -->
    <div class="flex flex-col items-center">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-volt/20 text-carbon text-lg mb-2">
        <i class="bx bx-camera text-carbon"></i>
      </div>
      <p class="font-display text-2xl sm:text-3xl font-bold text-carbon">Foto HD</p>
      <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-0.5">Evidencia en WhatsApp</p>
    </div>

    <!-- Métrica 5 (Ocupa ancho completo en móvil o 5ta columna) -->
    <div class="col-span-2 md:col-span-1 flex flex-col items-center">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-volt text-carbon text-lg mb-2 font-bold shadow-sm">
        <i class="bx bx-shield-quarter"></i>
      </div>
      <p class="font-display text-2xl sm:text-3xl font-bold text-carbon">Garantía</p>
      <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-0.5">Escrita en Mano de Obra</p>
    </div>
  </div>
</div>
```


---

## 3. Botones y Elementos de Llamada a la Acción (CTA)

### Botón Rectangular Volt Principal:
```html
<button class="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-volt hover:bg-volt-hover text-carbon font-display text-sm font-bold uppercase tracking-wider transition-all duration-200 shadow-lg shadow-volt/20 hover:shadow-volt/40">
  <span>CONSULTAR / TURNO</span>
  <span class="text-lg">→</span>
</button>
```

### Selector Superior Central en Cápsula (Cockpit):
```html
<nav class="inline-flex p-1.5 rounded-full bg-carbon text-white shadow-inner">
  <button class="px-5 py-2 rounded-full font-sans text-xs font-bold uppercase tracking-wider bg-surface text-carbon shadow-sm">
    Órdenes
  </button>
  <button class="px-5 py-2 rounded-full font-sans text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors">
    Fichero
  </button>
  <button class="px-5 py-2 rounded-full font-sans text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors">
    Métricas
  </button>
</nav>
```

---

## 4. Tarjeta Negra de Métricas del Mes (Bento Carbon)

```html
<div class="rounded-3xl p-5 bg-carbon text-white border border-border-dark flex flex-col justify-between shadow-xl">
  <div class="flex items-center justify-between">
    <span class="text-xs font-sans font-bold uppercase tracking-wider text-zinc-400">Gestión Mensual</span>
    <div class="h-8 w-8 rounded-xl bg-volt/20 flex items-center justify-center text-volt font-bold text-sm">
      📊
    </div>
  </div>
  
  <div class="my-4">
    <div class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
      48 <span class="text-xs font-sans text-zinc-400 uppercase font-normal">Vehículos</span>
    </div>
    <div class="font-mono text-sm sm:text-base font-semibold text-volt mt-1">
      $ 4.250.000 <span class="text-xs text-zinc-400 font-normal">facturados</span>
    </div>
  </div>

  <div class="flex items-center gap-2 text-[11px] text-zinc-400 font-sans">
    <span class="inline-block h-2 w-2 rounded-full bg-volt"></span>
    <span>Objetivo mensual: 85% alcanzado</span>
  </div>
</div>
```
