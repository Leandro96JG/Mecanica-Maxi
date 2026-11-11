import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-public-landing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface text-primary selection:bg-volt selection:text-carbon flex flex-col">
      <!-- 1. Header Zenith Editorial -->
      <header class="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-border-subtle">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <!-- Logo & Marca -->
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-carbon text-volt flex items-center justify-center font-display font-bold text-xl shadow-md">
              MG
            </div>
            <div>
              <span class="font-display text-base sm:text-lg font-bold tracking-wider uppercase text-carbon block leading-none">
                MECÁNICA <span class="text-volt">GORDILLO</span>
              </span>
              <span class="font-mono text-[10px] text-muted tracking-tight">LA RIOJA, ARGENTINA</span>
            </div>
          </div>

          <!-- Navegación Desktop -->
          <nav class="hidden md:flex items-center gap-8 text-xs font-sans font-bold uppercase tracking-wider text-carbon">
            <a href="#servicios" class="hover:text-muted transition-colors">Servicios</a>
            <a href="#tecnologia" class="hover:text-muted transition-colors">Tecnología</a>
            <a href="#telemetria" class="hover:text-muted transition-colors">Trayectoria</a>
            <a href="#contacto" class="hover:text-muted transition-colors">Ubicación</a>
          </nav>

          <!-- Botones Acción -->
          <div class="flex items-center gap-3">
            <a
              href="https://wa.me/5493804556677?text=Hola%20Mecánica%20Gordillo,%20quiero%20consultar%20por%20un%20turno"
              target="_blank"
              class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border-subtle text-carbon hover:bg-canvas font-sans text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <i class="bx bxl-whatsapp text-lg text-emerald-600"></i>
              <span>Turnos WhatsApp</span>
            </a>

            <a
              routerLink="/login"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-carbon hover:bg-carbon/90 text-white font-sans text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
            >
              <span>Acceso Taller</span>
              <i class="bx bx-right-arrow-alt text-volt text-base"></i>
            </a>
          </div>
        </div>
      </header>

      <!-- 2. Hero Asimétrico Zenith Volt -->
      <section class="relative w-full overflow-hidden bg-white pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <!-- Columna Texto y Buscador (7 cols) -->
            <div class="lg:col-span-7 flex flex-col items-start">
              <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-canvas border border-border-subtle text-[11px] font-mono font-semibold uppercase tracking-wider text-muted mb-6">
                <span class="inline-block h-2 w-2 rounded-full bg-volt animate-pulse"></span>
                Taller Oficial en La Rioja Capital
              </div>

              <h1 class="font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-wider text-carbon leading-[1.08] mb-6">
                EL SERVICIO AUTOMOTRIZ ES <span class="bg-carbon text-volt px-2.5 py-1 rounded-xl inline-block mt-1">TRANSPARENTE</span>
              </h1>

              <p class="font-sans text-base sm:text-lg text-muted max-w-xl mb-8 leading-relaxed">
                Mecánica integral, inyección electrónica y diagnóstico digital de precisión. Recibí fotos reales de las piezas dañadas y aprobá tu presupuesto desde el celular con un solo toque.
              </p>

              <!-- Tarjeta Buscador Directo de Orden por Patente (Thumb-Friendly) -->
              <div class="w-full max-w-lg p-3 rounded-2xl bg-canvas border border-border-subtle shadow-sm flex flex-col sm:flex-row items-center gap-2.5">
                <div class="relative w-full flex-1">
                  <i class="bx bx-car absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-lg"></i>
                  <input
                    type="text"
                    [(ngModel)]="searchPatente"
                    (keyup.enter)="consultarOrden()"
                    placeholder="Tu patente (ej: AA 123 BB o #2026...)"
                    class="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-border-subtle font-mono text-sm uppercase font-semibold text-carbon placeholder:text-zinc-400 placeholder:normal-case focus:outline-none focus:border-carbon"
                  />
                </div>

                <button
                  type="button"
                  (click)="consultarOrden()"
                  class="w-full sm:w-auto h-12 px-6 rounded-xl bg-volt hover:bg-volt-hover text-carbon font-display text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-volt/30 flex items-center justify-center gap-2 active:scale-95"
                >
                  <span>CONSULTAR</span>
                  <i class="bx bx-right-arrow-alt text-lg"></i>
                </button>
              </div>

              @if (searchError()) {
                <p class="text-xs text-rose-600 font-sans mt-2.5">
                  {{ searchError() }}
                </p>
              }
            </div>

            <!-- Columna Imagen de Impacto Estudio (5 cols) -->
            <div class="lg:col-span-5 relative">
              <div class="relative w-full rounded-3xl lg:rounded-4xl overflow-hidden bg-vehicle-stage border border-border-subtle shadow-xl p-4 sm:p-6 flex flex-col items-center justify-center">
                
                <!-- Badge Flotante Superior -->
                <div class="w-full flex items-center justify-between mb-4">
                  <span class="px-3 py-1 rounded-full bg-white/90 text-carbon font-sans text-xs font-bold uppercase tracking-wider shadow-sm">
                    Diagnóstico en Fosa
                  </span>
                  <span class="px-3 py-1 rounded-full bg-carbon text-volt font-mono text-xs font-bold shadow-sm">
                    ORDEN DIGITAL
                  </span>
                </div>

                <img
                  src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1280&q=80"
                  alt="Vehículo en taller mecánico de precisión"
                  class="w-full h-64 sm:h-80 object-cover rounded-2xl shadow-inner"
                />

                <!-- Widget Bento Flotante sobre la foto -->
                <div class="w-full mt-4 p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-border-subtle flex items-center justify-between shadow-sm">
                  <div class="flex items-center gap-3">
                    <div class="h-10 w-10 rounded-xl bg-volt text-carbon font-bold flex items-center justify-center text-xl">
                      <i class="bx bx-scan"></i>
                    </div>
                    <div>
                      <p class="font-display text-xs font-bold uppercase tracking-wider text-carbon">Scanner Multimarca</p>
                      <p class="font-sans text-[11px] text-muted">Autos, Motos & Utilitarios</p>
                    </div>
                  </div>

                  <span class="font-mono text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    ONLINE
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- 3. Franja Horizontal de Telemetría (5 Columnas) -->
      <section id="telemetria" class="w-full bg-white border-y border-border-subtle py-10 px-4">
        <div class="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 text-center">
          <div class="flex flex-col items-center">
            <div class="h-10 w-10 rounded-xl bg-volt/20 text-carbon text-xl flex items-center justify-center mb-3">
              <i class="bx bx-tachometer text-carbon"></i>
            </div>
            <p class="font-display text-3xl sm:text-4xl font-bold text-carbon">15+</p>
            <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-1">Años de Trayectoria</p>
          </div>

          <div class="flex flex-col items-center">
            <div class="h-10 w-10 rounded-xl bg-volt/20 text-carbon text-xl flex items-center justify-center mb-3">
              <i class="bx bx-car text-carbon"></i>
            </div>
            <p class="font-display text-3xl sm:text-4xl font-bold text-carbon">8.500+</p>
            <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-1">Vehículos Atendidos</p>
          </div>

          <div class="flex flex-col items-center">
            <div class="h-10 w-10 rounded-xl bg-volt/20 text-carbon text-xl flex items-center justify-center mb-3">
              <i class="bx bx-scan text-carbon"></i>
            </div>
            <p class="font-display text-3xl sm:text-4xl font-bold text-carbon">100%</p>
            <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-1">Diagnóstico Digital</p>
          </div>

          <div class="flex flex-col items-center">
            <div class="h-10 w-10 rounded-xl bg-volt/20 text-carbon text-xl flex items-center justify-center mb-3">
              <i class="bx bx-camera text-carbon"></i>
            </div>
            <p class="font-display text-3xl sm:text-4xl font-bold text-carbon">Foto HD</p>
            <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-1">Evidencias en WhatsApp</p>
          </div>

          <div class="col-span-2 md:col-span-1 flex flex-col items-center">
            <div class="h-10 w-10 rounded-xl bg-volt text-carbon text-xl flex items-center justify-center mb-3 font-bold shadow-sm">
              <i class="bx bx-shield-quarter"></i>
            </div>
            <p class="font-display text-3xl sm:text-4xl font-bold text-carbon">Garantía</p>
            <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-bold mt-1">Escrita en Mano de Obra</p>
          </div>
        </div>
      </section>

      <!-- 4. Grilla de Servicios Especializados -->
      <section id="servicios" class="w-full bg-canvas py-20 px-4 sm:px-6">
        <div class="max-w-7xl mx-auto">
          <div class="text-center max-w-2xl mx-auto mb-16">
            <span class="text-xs font-mono font-bold uppercase tracking-wider text-muted">Especialidades de Taller</span>
            <h2 class="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wider text-carbon mt-2">
              MECÁNICA INTEGRAL DE <span class="text-volt bg-carbon px-2 py-0.5 rounded-lg">ALTO RENDIMIENTO</span>
            </h2>
            <p class="font-sans text-sm text-muted mt-3">
              Tecnología de escaneo computarizado e instrumental de precisión para todas las marcas.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <!-- Servicio 1 -->
            <div class="p-6 rounded-3xl bg-white border border-border-subtle shadow-sm hover:shadow-md transition-shadow">
              <div class="h-12 w-12 rounded-2xl bg-volt/20 text-carbon flex items-center justify-center text-2xl mb-5">
                <i class="bx bx-pulse text-carbon"></i>
              </div>
              <h3 class="font-display text-lg font-bold uppercase tracking-wider text-carbon mb-2">Inyección Electrónica</h3>
              <p class="font-sans text-xs text-muted leading-relaxed">
                Limpieza por ultrasonido de inyectores, diagnóstico de sensores MAP/MAF, sonda lambda y calibración de cuerpo mariposa.
              </p>
            </div>

            <!-- Servicio 2 -->
            <div class="p-6 rounded-3xl bg-white border border-border-subtle shadow-sm hover:shadow-md transition-shadow">
              <div class="h-12 w-12 rounded-2xl bg-volt/20 text-carbon flex items-center justify-center text-2xl mb-5">
                <i class="bx bx-disc text-carbon"></i>
              </div>
              <h3 class="font-display text-lg font-bold uppercase tracking-wider text-carbon mb-2">Frenos ABS & Seguridad</h3>
              <p class="font-sans text-xs text-muted leading-relaxed">
                Cambio de pastillas cerámicas, rectificado de discos y campanas, purgado hidráulico y chequeo de módulos electrónicos ABS.
              </p>
            </div>

            <!-- Servicio 3 -->
            <div class="p-6 rounded-3xl bg-white border border-border-subtle shadow-sm hover:shadow-md transition-shadow">
              <div class="h-12 w-12 rounded-2xl bg-volt/20 text-carbon flex items-center justify-center text-2xl mb-5">
                <i class="bx bx-cog text-carbon"></i>
              </div>
              <h3 class="font-display text-lg font-bold uppercase tracking-wider text-carbon mb-2">Distribución & Motor</h3>
              <p class="font-sans text-xs text-muted leading-relaxed">
                Kit completo de distribución (correa, tensores, bomba de agua), calibración de válvulas y mantenimiento preventivo integral.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Bloque Oscuro de Transparencia Tecnológica (Estilo Zenith Carbon) -->
      <section id="tecnologia" class="w-full bg-carbon text-white py-20 px-4 sm:px-6">
        <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div class="lg:col-span-6">
            <span class="text-xs font-mono font-bold uppercase tracking-wider text-volt">Cero Sorpresas al Pagar</span>
            <h2 class="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wider text-white mt-3 leading-tight">
              VOS TENÉS EL CONTROL TOTAL DE TU <span class="text-volt">PRESUPUESTO</span>
            </h2>
            <p class="font-sans text-sm sm:text-base text-zinc-400 mt-4 leading-relaxed">
              En Mecánica Gordillo no realizamos reparaciones sin tu autorización expresa. Te enviamos un enlace único a tu WhatsApp con el diagnóstico fotográfico y el desglose de repuestos y mano de obra.
            </p>

            <div class="mt-8 space-y-4">
              <div class="flex items-start gap-3">
                <div class="h-6 w-6 rounded-full bg-volt text-carbon font-bold flex items-center justify-center text-xs mt-0.5">✓</div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-white">Elegís qué reparar</h4>
                  <p class="text-xs text-zinc-400">Podés aprobar o pausar motivos de trabajo de forma independiente desde tu celular.</p>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <div class="h-6 w-6 rounded-full bg-volt text-carbon font-bold flex items-center justify-center text-xs mt-0.5">✓</div>
                <div>
                  <h4 class="font-display text-xs font-bold uppercase tracking-wider text-white">Firma digital táctil</h4>
                  <p class="text-xs text-zinc-400">Firmás con el dedo en la pantalla para dar conformidad legal inmediata.</p>
                </div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-6">
            <div class="rounded-3xl p-6 bg-zinc-900/80 border border-border-dark shadow-2xl flex flex-col gap-4">
              <div class="flex items-center justify-between pb-4 border-b border-border-dark">
                <span class="font-display text-xs font-bold uppercase tracking-wider text-zinc-400">Vista Móvil del Cliente</span>
                <span class="font-mono text-xs text-volt font-bold">TUULAPP ENGINE</span>
              </div>

              <div class="p-4 rounded-2xl bg-zinc-800/60 border border-zinc-700/50">
                <div class="flex justify-between items-center text-xs font-bold mb-1">
                  <span>1. Service 50.000 KM</span>
                  <span class="text-volt font-mono">$ 80.000</span>
                </div>
                <p class="text-[11px] text-zinc-400">Estado: APROBADO por el cliente con firma digital.</p>
              </div>

              <div class="p-4 rounded-2xl bg-zinc-800/60 border border-zinc-700/50 opacity-75">
                <div class="flex justify-between items-center text-xs font-bold mb-1">
                  <span>2. Frenos Delanteros</span>
                  <span class="text-zinc-400 font-mono">$ 55.000</span>
                </div>
                <p class="text-[11px] text-zinc-400">Estado: PENDIENTE / EN REVISIÓN.</p>
              </div>

              <div class="pt-4 border-t border-border-dark flex items-center justify-between font-mono text-sm">
                <span class="text-zinc-400">Presupuesto Aprobado:</span>
                <span class="font-bold text-volt text-lg">$ 80.000</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Ubicación y Contacto en La Rioja -->
      <section id="contacto" class="w-full bg-white py-16 px-4 sm:px-6">
        <div class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8 p-8 sm:p-12 rounded-3xl bg-canvas border border-border-subtle">
          <div>
            <span class="font-mono text-xs font-bold uppercase tracking-wider text-muted">📍 La Rioja Capital</span>
            <h3 class="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wider text-carbon mt-1">
              ¿NECESITÁS UN DIAGNÓSTICO O MANTENIMIENTO?
            </h3>
            <p class="font-sans text-xs sm:text-sm text-muted mt-2 max-w-xl">
              Estamos en Av. San Nicolás de Bari, La Rioja. Atendemos de Lunes a Viernes de 08:00 a 13:00 y de 16:30 a 20:30 hs.
            </p>
          </div>

          <a
            href="https://wa.me/5493804556677?text=Hola%20Mecánica%20Gordillo,%20quiero%20coordinar%20una%20visita"
            target="_blank"
            class="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-carbon hover:bg-carbon/90 text-white font-sans text-xs font-bold uppercase tracking-wider transition-all shadow-lg active:scale-95"
          >
            <i class="bx bxl-whatsapp text-xl text-volt"></i>
            <span>ENVIAR WHATSAPP DIRECTO</span>
          </a>
        </div>
      </section>

      <!-- 7. Footer -->
      <footer class="w-full bg-carbon text-zinc-500 py-8 px-4 text-center text-xs font-sans border-t border-border-dark mt-auto">
        <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Mecánica Gordillo · La Rioja, Argentina · Todos los derechos reservados.</p>
          <div class="flex items-center gap-4 text-zinc-400 font-mono text-[11px]">
            <span>SISTEMA PWA v1.0</span>
            <span>·</span>
            <a routerLink="/login" class="hover:text-white transition-colors">ACCESO OPERATIVO</a>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class PublicLandingComponent {
  private router = inject(Router);

  searchPatente = '';
  searchError = signal<string | null>(null);

  consultarOrden() {
    const clean = this.searchPatente.trim();
    if (!clean) {
      this.searchError.set('Por favor, ingresá una patente o código de orden.');
      return;
    }

    this.searchError.set(null);
    // Redirige a la orden demo o hash token
    if (clean.startsWith('#') || clean.length >= 10) {
      this.router.navigate(['/orden', clean.replace('#', '')]);
    } else {
      // Si ingresa patente, redirige a la vista demo
      this.router.navigate(['/orden', 'orden_demo_hash_abc123']);
    }
  }
}
