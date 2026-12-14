# Sistema de Diseño: Crimson Bento Cockpit (Mecánica Gordillo)
**Proyecto:** Mecanica-Maxi (Mecánica Gordillo - La Rioja, Argentina)  
**Versión:** 2.0.0  
**Stack Visual:** Angular 21 (Zoneless, OnPush), Tailwind CSS + `@angular/cdk`, Boxicons (Técnico / Alta Precisión) + Micro-animaciones CSS, Google Fonts (`Michroma`, `Chakra Petch`, `Plus Jakarta Sans`, `JetBrains Mono`)  

---

## 1. Filosofía Estética e Inspiración Visual (Directrices de las Imágenes de Referencia)

El diseño de **Mecanica-Maxi** se basa de forma milimétrica en dos referencias visuales de alta gama:

1. **Referencia 1: Web Comercial Pública (`/` - Crimson Editorial):**
   - **Hero Asimétrico de Alto Rendimiento:** Gran titular en tipografía display ancha en mayúsculas (`Michroma` / `Chakra Petch`) con espaciado expandido (`tracking-wider`). La palabra de máxima tracción visual está resaltada en **Rojo Competición (`#EF1A2D`)** (token semántico `crimson` con alias `volt` por compatibilidad).
   - **Cinta Horizontal de Telemetría (5 Columnas):** Métricas de precisión con números masivos en tipografía monospace/display, acompañados de iconos técnicos lineales y detalles Crimson.
   - **Showcase de Modelos / Vehículos Atendidos:** Tarjetas montadas sobre fondo de iluminación de estudio fotográfico (`bg-vehicle-stage`), con vehículos en perspectiva 3/4.
   - **Bloque Tecnológico de Alto Contraste:** Secciones en **Negro Carbón (`#090A0C` / `#111317`)** con acentos en Rojo Competición.

2. **Referencia 2: Dashboard Administrativo (`/admin` - Crimson Bento Cockpit):**
   - **Lienzo Dual-Theme (Dark Mode por defecto):** Fondo `#090A0C` (`canvas`), superficies `#111317` (`surface`), tarjetas `#161920` (`card`) y elementos elevados `#1E222B` (`elevated`), con soporte Light Mode AA (`#F3F4F6` canvas, `#FFFFFF` card, variantes `-600 dark:-400` para textos de estado).
   - **Bento Grid & Telemetría:** KPIs superiores clickeables con estado activo, tarjeta Carbon destacada de resumen/acción rápida, tarjetas de vehículo con `.plate-badge` física argentina, miniaturas de evidencia en `bg-vehicle-stage`, montos en `JetBrains Mono` y barra de progreso de cobros.
   - **Navegación Superior en Cápsula:** Selector central en píldora: `[ Taller ] | [ Turnos ] | [ Fichero ] | [ Números (ADMIN) ] | [ Equipo (ADMIN) ]`.
   - **Accesibilidad:** Todos los modales usan `AppModalShellComponent` con `@angular/cdk` (`cdkTrapFocus`), `role="dialog"`, `aria-modal="true"` y cierre con `Escape`.

---

## 2. Iconografía Especializada: Boxicons & Micro-animaciones (Cero Iconos Típicos)

Para alejarse de los iconos genéricos y estandarizados (tipo Lucide o Material por defecto), el proyecto adopta **Boxicons** (`boxicons.com`) en sus variantes regulares de precisión técnica (`bx-`) y sólidas (`bxs-`), complementadas con micro-animaciones CSS inspiradas en *animateicons.in*:

### Paquete de Iconos Oficiales para Mecánica Gordillo:
- **Telemetría y Rendimiento:**
  - Velocímetro / Kilometraje: `<i class="bx bx-tachometer"></i>`
  - Batería / Inyección eléctrica: `<i class="bx bxs-zap"></i>` o `<i class="bx bx-bolt-circle"></i>`
  - Potencia / Motor: `<i class="bx bx-pulse"></i>` o `<i class="bx bx-cylinder"></i>`
  - Tiempo de reparación: `<i class="bx bx-timer"></i>`
- **Operaciones de Taller y Gestión:**
  - Vehículo / Auto: `<i class="bx bx-car"></i>`
  - Moto / Rodado menor: `<i class="bx bx-cycling"></i>`
  - Herramienta / Service: `<i class="bx bx-wrench"></i>`
  - Diagnóstico / Escaneo: `<i class="bx bx-scan"></i>` o `<i class="bx bx-shield-quarter"></i>`
  - Cámara de fotos / Evidencia: `<i class="bx bx-camera"></i>`
  - Presupuesto / Moneda: `<i class="bx bx-dollar-circle"></i>` o `<i class="bx bx-receipt"></i>`
- **Navegación y Acciones:**
  - WhatsApp directo: `<i class="bx bxl-whatsapp"></i>`
  - Flechas de acción: `<i class="bx bx-right-arrow-alt"></i>`, `<i class="bx bx-up-arrow-alt rotate-45"></i>`
  - Ubicación / La Rioja: `<i class="bx bx-map-pin"></i>`
  - Calendario / Turno: `<i class="bx bx-calendar-event"></i>`

### Contenedor Estándar para Iconos de Telemetría:
```html
<div class="flex h-9 w-9 items-center justify-center rounded-xl bg-volt text-carbon text-lg font-bold shadow-sm transition-transform duration-200 group-hover:scale-110">
  <i class="bx bx-tachometer"></i>
</div>
```

---

## 3. Prioridad Absoluta: Arquitectura Mobile-First (Celular Android de Taller y Cliente)

El 80% de la interacción real ocurrirá en smartphones (los mecánicos en la fosa del taller tomando fotos y los clientes abriendo links de presupuesto desde WhatsApp). Por ello, el diseño se construye **primero para pantalla táctil (< 768px)** y luego escala a desktop:

### Directrices Mobile Táctiles Obligatorias:
1. **Zonas Táctiles de Fácil Alcance (Thumb-Zone):**
   - Todos los botones principales y enlaces de acción tienen una altura mínima de **48px a 56px** (`h-12` a `h-14`) para pulsación cómoda con una sola mano.
   - Separación mínima de **12px** entre botones interactivos para evitar toques involuntarios.
2. **Barra de Navegación Inferior Fija (`Bottom Navigation Bar`):**
   - En mobile (`< 1024px`), el menú de administración no utiliza barras laterales ni hamburguesas ocultas. Se ubica en una barra inferior fija translúcida (`fixed bottom-0 inset-x-0 h-16 bg-white/95 backdrop-blur-lg border-t border-border-subtle z-50 flex items-center justify-around px-2`).
   - Accesos directos: `1. Órdenes Activas`, `2. + Nuevo Ingreso (Botón Volt Central Elevado)`, `3. Fichero de Patentes`, `4. Métricas`.
3. **Buscador Inmediato en el Hero:**
   - En la web pública comercial, el cliente no tiene que buscar un menú para rastrear su auto. El Hero incluye una tarjeta flotante táctil con input grande para ingresar la patente o código de orden y botón Volt `CONSULTAR ORDEN →`.
4. **Tarjetas Bento Apiladas con Desplazamiento Fluido:**
   - En móviles, la grilla Bento pasa de 2D a una columna apilada verticalmente o carrusel horizontal táctil con `snap-x snap-mandatory` para las tarjetas de métricas.
5. **Canvas de Firma Digital Táctil con Prevención de Scroll:**
   - El componente de firma en celulares utiliza `touch-action: none;` para que el trazo del dedo del cliente sobre la pantalla no desplace la página web accidentalmente.


---

## 2. Paleta de Colores y Tokens de Tailwind

Configuración obligatoria para `tailwind.config.js`:

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        canvas: '#F2F3F5',        // Gris alabastro suave (fondo general de dashboard)
        surface: '#FFFFFF',       // Blanco puro (tarjetas y web comercial)
        carbon: '#111315',        // Negro carbón profundo (bloques de alto contraste)
        'carbon-card': '#181A1D', // Negro carbón secundario para tarjetas de métricas
        volt: {
          DEFAULT: '#B8F224',     // Verde Lima Eléctrico principal
          hover: '#A3E635',       // Verde Volt para estados hover
          glow: 'rgba(184, 242, 36, 0.25)', // Resplandor para acentos lumínicos
        },
        border: {
          subtle: '#E2E4E8',      // Bordes tenues en tarjetas claras
          dark: '#23262A',        // Bordes para bloques oscuros
        },
        primary: '#111111',       // Texto principal de máxima legibilidad
        muted: '#6B7280',         // Texto secundario y etiquetas auxiliares
      },
      backgroundImage: {
        'vehicle-stage': 'linear-gradient(135deg, #D8DADD 0%, #E8EAED 100%)', // Estudio automotriz para contenedor de fotos
        'carbon-gradient': 'linear-gradient(180deg, #181A1D 0%, #111315 100%)',
      },
      borderRadius: {
        '3xl': '1.5rem',          // 24px para tarjetas Bento principales
        '4xl': '2rem',            // 32px para contenedores de vehículos
      },
    },
  },
};
```

### Reglas Semánticas de Color (Oficiales):
- **`crimson` / alias `volt` (`#EF1A2D`, hover `#DC1426`, light `#FF3B4E`):** Rojo Competición Gordillo con texto blanco (`text-white`) en botones primarios, badges activos, FAB móvil `+` y palabra clave en títulos `font-display`.
- **Dark Mode por defecto (`html.dark`):** `--bg-canvas: #090A0C`, `--bg-surface: #111317`, `--bg-card: #161920`, `--bg-elevated: #1E222B`, `--border-subtle: #252932`.
- **Light Mode AA:** `--bg-canvas: #F3F4F6`, `--bg-surface: #FFFFFF`, `--bg-card: #FFFFFF`, `--bg-elevated: #F9FAFB`, `--border-subtle: #E2E4E8`. Los badges de estado usan siempre `text-*-600 dark:text-*-400` para cumplir contraste WCAG AA.

---

## 3. Tipografía del Sistema

Se implementan tres familias tipográficas con roles específicos e inmutables:

| Rol | Familia | Clases Tailwind | Uso Obligatorio |
| :--- | :--- | :--- | :--- |
| **Display** | `Space Grotesk` o `Chakra Petch` | `font-display uppercase tracking-wider font-bold` | Títulos principales, nombres y modelos de vehículos (ej: *TOYOTA HILUX 2.8*), encabezados Bento. Se destaca la palabra clave en color Volt. |
| **Sans / UI** | `Plus Jakarta Sans` o `Inter` | `font-sans font-medium / font-semibold` | Textos descriptivos, etiquetas de formulario, diagnósticos mecánicos, navegación general. |
| **Monospace** | `JetBrains Mono` | `font-mono tracking-tight font-medium` | Patentes de vehículos (`AB 123 CD`), códigos de orden secuencial (`#202610250001`), kilometrajes (`142.500 km`) y montos en Pesos Argentinos (`$ 185.000,00`). |

---

## 4. Arquitectura de Pantallas

### 4.1. Web Comercial Pública (`/` - Zenith Editorial)
- **Fondo:** Blanco puro (`#FFFFFF`) con transiciones suaves hacia secciones alternadas en Negro Carbón (`#111315`).
- **Hero Asimétrico:**
  - Título Display en mayúsculas de gran tamaño con la palabra clave coloreada en `#B8F224` (ej.: `MECÁNICA INTEGRAL Y DIAGNÓSTICO DIGITAL EN <span class="text-volt">LA RIOJA</span>`).
  - Fotografía automotriz o de taller de alto impacto con iluminación de estudio.
  - Botón CTA rectangular en Verde Volt con texto en Negro Carbón: `CONSULTAR / TURNO →`.
  - Buscador directo de orden por patente o código alfanumérico para clientes que ya tienen su vehículo en taller.
- **Franja Horizontal de Telemetría:**
  - Iconos enmarcados en cuadrados pequeños Verde Volt (`bg-volt text-carbon p-2 rounded-lg`).
  - Cifras grandes: *+15 Años de trayectoria*, *+8.500 Vehículos reparados*, *100% Diagnóstico transparente con fotos*.
- **Grilla de Servicios Mecánicos:**
  - Cobertura completa: Autos, Motos, Camionetas y Utilitarios.
  - Especialidades: Inyección Electrónica, Distribución, Frenos ABS, Suspensión y Tren Delantero, Service Periódico y Scanner Computarizado.
- **Bloque Oscuro de Transparencia y Tecnología:**
  - Fondo `#111315` con textos en blanco y acentos en Volt.
  - Explicación visual del flujo: *"Recibís las fotos de los repuestos y presupuesto detallado directo en tu WhatsApp. Vos decidís qué reparar con un solo toque desde tu celular."*
- **Sección de Contacto y Ubicación en La Rioja:**
  - Dirección física del taller en La Rioja Capital con mapa interactivo y pin en Verde Volt.
  - Enlace directo con mensaje preconfigurado a WhatsApp.

---

### 4.2. Dashboard Administrativo de Maxi (`/admin` - Bento Cockpit)

#### Comportamiento Responsive Dual:
- **En Netbook y PC de Mostrador (`>=1024px`):**
  - Barra lateral izquierda flotante de iconos compactos en píldora vertical.
  - Selector superior central tipo cápsula: `[ Órdenes ] | [ Fichero ] | [ Métricas ]`.
  - Píldora superior derecha de contexto: `📍 La Rioja, AR` + Fecha en tiempo real.
- **En Smartphone Android de Taller (`<768px`):**
  - Barra de navegación táctil inferior fija de fácil acceso para el pulgar (`bottom-nav`), con botones grandes para *Escanear/Buscar*, *Nuevo Ingreso (+)* y *Órdenes Activas*.

#### Estructura de Componentes Bento:

```
+-----------------------------------------------------------------------------------+
|  [Logo MG]      ( Capsule: [ Órdenes ] [ Fichero ] [ Métricas ] )    [La Rioja, AR]|
+----------------------------------------------------+------------------------------+
|                                                    | PANEL ACCIONES RÁPIDAS (2x2) |
|  TARJETA PRINCIPAL DE VEHÍCULO (rounded-3xl)       | +--------------------------+ |
|  +-----------------------------------------------+ | | [+ NUEVO INGRESO] (Carb) | |
|  | [ESTADO: EN TALLER]            [AD 482 TL - 2021] | +--------------------------+ |
|  |                                               | | [Enviar WhatsApp] [PDF]   | |
|  |   [WIDGET 1: 84.200 KM]                       | | [Historial Patente]        | |
|  |   [WIDGET 2: $ 185.000 (Aprobado)]            | +--------------------------+ |
|  |                                               | | [Buscador Patente] [Buscar]| |
|  | (Foto real evidencia del vehículo en taller)  | +--------------------------+ |
|  |                                               |                              |
|  | [ BARRA FLOTANTE: 3 motivos | Botón: Ver ↗ ]  |                              |
|  +-----------------------------------------------+                              |
+-----------------------------------------------------------------------------------+
| FILA INFERIOR BENTO (3 TARJETAS):                                                 |
| 1. [Cliente / Ubicación]  | 2. [Fecha: NOV 10 Turno] | 3. [CARBÓN: METRICAS MES]  |
|    Juan Pérez (La Rioja)  |    Ingreso: 08:30 hs     |    48 Vehículos | $ 4.2M   |
+-----------------------------------------------------------------------------------+
```

1. **Tarjeta Principal del Vehículo Seleccionado:**
   - Contenedor con esquinas `rounded-3xl` o `rounded-4xl` y fondo de gradiente automotriz `bg-vehicle-stage`.
   - **Borde superior:** Píldora blanca con badge de estado (`EN TALLER`, `COTIZADO`, `LISTO PARA ENTREGA`) y patente en fuente mono (`AD 482 TL`) + año.
   - **Sobreimpreso a la izquierda sobre la foto:** Dos widgets translúcidos con efecto glassmorphism (`backdrop-blur-md bg-white/75 border border-white/60 p-2.5 rounded-2xl shadow-sm`):
     - Widget 1: Cuadrado Verde Volt con icono de velocímetro + kilometraje (`84.200 km`).
     - Widget 2: Cuadrado Verde Volt con icono de moneda + monto aprobado acumulado (`$ 185.000`).
   - **Borde inferior flotante:** Barra blanca de resumen con los motivos de ingreso pendientes y botón píldora Negro Carbón (`Ver Orden ↗`).
2. **Panel Derecho (Grilla 2x2 de Acciones Rápidas):**
   - 1 Tarjeta cuadrada Negro Carbón (`#111315`) con texto y borde Volt: `+ Nuevo Ingreso`.
   - 3 Tarjetas en gris suave alabastro: `Enviar por WhatsApp`, `Generar PDF`, `Historial de Patente`.
   - Barra de búsqueda rápida por patente con botón rectangular Verde Volt (`Buscar →`).
3. **Fila Inferior de 3 Tarjetas Bento:**
   - **Tarjeta 1 (Cliente & Ubicación):** Nombre del titular, contacto de WhatsApp y localidad (La Rioja / Sanagasta / Chamical / Chilecito). Pin Volt.
   - **Tarjeta 2 (Fecha y Turno):** Calendario con badge destacado en Verde Volt (ej. `NOV 10`) y hora estimada de finalización.
   - **Tarjeta 3 (Tarjeta Negra de Métricas del Mes):** Fondo Negro Carbón (`#111315`), bordes oscuros, icono en Verde Volt con el **Contador Mensual de Vehículos Ingresados** y el monto total facturado/aprobado en el mes corriente.
