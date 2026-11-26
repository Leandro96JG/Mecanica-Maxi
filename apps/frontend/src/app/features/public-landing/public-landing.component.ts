import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { ScrollRevealDirective } from '../../core/directives/scroll-reveal.directive';
import { TALLER_INFO, whatsappLink } from '../../core/config/taller.config';
import { LOGO_PATHS, LOGO_VIEWBOX } from '../common/brand-logo.paths';

interface Servicio {
  icon: string;
  titulo: string;
  detalle: string;
}

interface Paso {
  numero: string;
  icon: string;
  titulo: string;
  detalle: string;
}

@Component({
  selector: 'app-public-landing',
  standalone: true,
  imports: [RouterLink, BrandLogoComponent, ScrollRevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'onScroll()' },
  template: `
    <div class="min-h-screen bg-canvas text-primary font-sans overflow-x-hidden selection:bg-volt selection:text-white">

      <!-- ============ NAVBAR ============ -->
      <header
        class="fixed inset-x-0 top-0 z-50 transition-all duration-500"
        [class.nav-solid]="scrolled()"
      >
        <div class="mx-auto flex h-16 sm:h-20 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <a href="#inicio" class="min-w-0 shrink" [class.text-white]="!scrolled()" aria-label="Inicio">
            <app-brand-logo [compact]="true" [showSubtitle]="false" [variant]="scrolled() ? 'auto' : 'dark'" />
          </a>

          <nav class="hidden md:flex items-center gap-8 font-tech text-sm font-semibold uppercase tracking-wider">
            <a href="#servicios" class="nav-link" [class.text-white]="!scrolled()">Servicios</a>
            <a href="#presupuesto" class="nav-link" [class.text-white]="!scrolled()">Mi presupuesto</a>
          </nav>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              class="h-10 w-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
              [class]="scrolled() ? 'bg-elevated text-primary hover:bg-border-subtle' : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur'"
            >
              <i class="bx text-lg" [class.bx-sun]="themeService.isDark()" [class.bx-moon]="!themeService.isDark()"></i>
            </button>
            <a
              [href]="waTurno"
              target="_blank"
              rel="noopener"
              class="btn-red h-10 px-4 sm:px-5 rounded-full inline-flex items-center gap-2 font-tech text-xs sm:text-sm font-bold uppercase tracking-wider"
            >
              <i class="bx bxl-whatsapp text-lg"></i>
              <span class="hidden sm:inline">Pedir turno</span>
            </a>
          </div>
        </div>
      </header>

      <!-- ============ HERO ============ -->
      <section id="inicio" class="relative min-h-[100svh] flex items-center justify-center overflow-hidden bg-carbon">
        <img
          src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1920&q=75"
          alt=""
          class="ken-burns absolute inset-0 h-full w-full object-cover opacity-60"
          fetchpriority="high"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-canvas"></div>
        <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.65)_100%)]"></div>

        <!-- Franjas rojas de velocidad -->
        <div class="speed-line" style="top: 38%; animation-delay: 0.2s"></div>
        <div class="speed-line" style="top: 44%; animation-delay: 1.4s; width: 30%"></div>
        <div class="speed-line" style="top: 62%; animation-delay: 2.6s; width: 22%"></div>

        <div class="relative z-10 mx-auto max-w-4xl px-5 pt-20 text-center text-white">
          <!-- Auto del logo entrando -->
          <div class="car-drive-in mx-auto w-[240px] sm:w-[380px]">
            <svg [attr.viewBox]="logoViewBox" fill="currentColor" fill-rule="evenodd" class="w-full h-auto drop-shadow-[0_8px_30px_rgba(239,26,45,0.35)]" aria-hidden="true">
              @for (d of logoPaths; track $index) {
                <path [attr.d]="d" />
              }
            </svg>
            <div class="car-shadow mx-auto mt-1 h-2 w-3/4 rounded-full bg-volt/40 blur-md"></div>
          </div>

          <p class="hero-in mt-6 font-display text-[11px] sm:text-sm tracking-[0.35em] text-white/80" style="animation-delay: .9s">
            MECÁNICA <span class="text-volt">GORDILLO</span>
          </p>

          <h1 class="hero-in mt-4 font-tech text-4xl sm:text-6xl lg:text-7xl font-bold uppercase leading-[0.95] tracking-tight" style="animation-delay: 1.05s">
            Tu auto, en<br />
            <span class="text-shine">manos de confianza</span>
          </h1>

          <p class="hero-in mx-auto mt-5 max-w-xl text-base sm:text-lg text-white/75" style="animation-delay: 1.2s">
            Taller mecánico en {{ taller.ciudad }}. Te mandamos el presupuesto por WhatsApp y lo aprobás desde tu celular.
          </p>

          <div class="hero-in mt-9 flex flex-col sm:flex-row items-center justify-center gap-3" style="animation-delay: 1.35s">
            <a
              [href]="waTurno"
              target="_blank"
              rel="noopener"
              class="btn-red pulse-ring w-full sm:w-auto h-14 px-8 rounded-full inline-flex items-center justify-center gap-2 font-tech text-sm font-bold uppercase tracking-wider"
            >
              <i class="bx bxl-whatsapp text-2xl"></i>
              Pedir turno por WhatsApp
            </a>
            <a
              href="#presupuesto"
              class="w-full sm:w-auto h-14 px-8 rounded-full inline-flex items-center justify-center gap-2 border border-white/30 bg-white/5 backdrop-blur font-tech text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-white hover:text-carbon"
            >
              <i class="bx bx-file text-xl"></i>
              Ver mi presupuesto
            </a>
          </div>
        </div>

        <a href="#servicios" class="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-white/60 hover:text-white transition-colors" aria-label="Ver servicios">
          <i class="bx bx-chevron-down text-4xl scroll-bounce"></i>
        </a>
      </section>

      <!-- ============ CINTA DE SERVICIOS ============ -->
      <div class="relative -mt-px overflow-hidden bg-volt py-3 -skew-y-1 origin-left">
        <div class="flex w-max animate-marquee whitespace-nowrap skew-y-1">
          @for (rep of [0, 1]; track rep) {
            @for (s of servicios; track s.titulo) {
              <span class="mx-6 inline-flex items-center gap-3 font-tech text-sm sm:text-base font-bold uppercase tracking-widest text-white">
                <i class="bx {{ s.icon }} text-lg opacity-80"></i>{{ s.titulo }}
              </span>
            }
          }
        </div>
      </div>

      <!-- ============ SERVICIOS ============ -->
      <section id="servicios" class="relative py-20 sm:py-28">
        <div class="mx-auto max-w-6xl px-5 sm:px-6">
          <div appScrollReveal class="mb-12 sm:mb-16 text-center">
            <span class="font-tech text-xs font-bold uppercase tracking-[0.3em] text-volt">Servicios</span>
            <h2 class="mt-3 font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight text-primary">
              Lo que hacemos
            </h2>
            <div class="mx-auto mt-4 h-1 w-16 rounded-full bg-volt"></div>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            @for (s of servicios; track s.titulo; let i = $index) {
              <article
                appScrollReveal
                [delay]="(i % 4) * 90"
                class="service-card group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border-subtle bg-card p-5 sm:p-7"
              >
                <div class="service-glow"></div>
                <div class="relative">
                  <div class="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-volt/10 text-volt flex items-center justify-center transition-all duration-500 group-hover:bg-volt group-hover:text-white group-hover:rotate-[-8deg] group-hover:scale-110">
                    <i class="bx {{ s.icon }} text-2xl sm:text-3xl"></i>
                  </div>
                  <h3 class="mt-5 font-tech text-base sm:text-lg font-bold uppercase leading-tight text-primary">{{ s.titulo }}</h3>
                  <p class="mt-2 text-xs sm:text-sm leading-relaxed text-muted">{{ s.detalle }}</p>
                </div>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- ============ MI PRESUPUESTO ============ -->
      <section id="presupuesto" class="relative py-20 sm:py-28 bg-surface overflow-hidden">
        <div class="absolute -right-32 top-10 h-96 w-96 rounded-full bg-volt/10 blur-3xl"></div>

        <div class="relative mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-2">
          <div>
            <div appScrollReveal>
              <span class="font-tech text-xs font-bold uppercase tracking-[0.3em] text-volt">Sin vueltas</span>
              <h2 class="mt-3 font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight text-primary">
                Aprobá tu presupuesto desde el celular
              </h2>
            </div>

            <ol class="mt-10 space-y-6">
              @for (p of pasos; track p.numero; let i = $index) {
                <li appScrollReveal revealStyle="fade-left" [delay]="i * 120" class="flex items-start gap-4">
                  <div class="relative shrink-0">
                    <div class="h-12 w-12 rounded-full border-2 border-volt text-volt flex items-center justify-center bg-canvas">
                      <i class="bx {{ p.icon }} text-xl"></i>
                    </div>
                    @if (i < pasos.length - 1) {
                      <div class="absolute left-1/2 top-12 h-6 w-0.5 -translate-x-1/2 bg-volt/30"></div>
                    }
                  </div>
                  <div class="pt-1">
                    <h3 class="font-tech text-lg font-bold uppercase text-primary">{{ p.titulo }}</h3>
                    <p class="mt-1 text-sm text-muted">{{ p.detalle }}</p>
                  </div>
                </li>
              }
            </ol>
          </div>

          <!-- Tarjeta de consulta -->
          <div appScrollReveal revealStyle="zoom" [delay]="150" class="relative">
            <div class="relative overflow-hidden rounded-[28px] border border-border-subtle bg-card shadow-cockpit-depth">
              <div class="relative h-44 sm:h-52 overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1625047509248-ec889cbff17f?auto=format&fit=crop&w=1000&q=70"
                  alt="Mecánico revisando el motor de un auto"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-[2s] hover:scale-105"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent"></div>
              </div>

              <div class="relative -mt-8 p-6 sm:p-8">
                <h3 class="font-tech text-xl font-bold uppercase text-primary">Ver mi presupuesto</h3>
                <p class="mt-1 text-sm text-muted">Pegá el link o el código que te enviamos por WhatsApp.</p>

                <div class="mt-5 flex flex-col sm:flex-row gap-3">
                  <input
                    #codigoRef
                    type="text"
                    autocomplete="off"
                    (keyup.enter)="consultarOrden(codigoRef.value)"
                    (input)="consultaError.set('')"
                    placeholder="Link o código del presupuesto"
                    class="h-14 flex-1 rounded-2xl border border-border-subtle bg-elevated px-5 font-mono text-sm text-primary placeholder:text-muted focus:border-volt focus:outline-none focus:ring-2 focus:ring-volt/30 transition-all"
                  />
                  <button
                    type="button"
                    (click)="consultarOrden(codigoRef.value)"
                    class="btn-red h-14 px-7 rounded-2xl inline-flex items-center justify-center gap-2 font-tech text-sm font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Ver
                    <i class="bx bx-right-arrow-alt text-xl"></i>
                  </button>
                </div>
                @if (consultaError()) {
                  <p class="mt-3 text-sm text-volt flex items-center gap-1.5">
                    <i class="bx bx-error-circle"></i>{{ consultaError() }}
                  </p>
                }

                <a
                  [href]="waConsulta"
                  target="_blank"
                  rel="noopener"
                  class="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-volt transition-colors"
                >
                  <i class="bx bxl-whatsapp text-lg text-emerald-500"></i>
                  ¿No lo encontrás? Escribinos
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ CTA FINAL ============ -->
      <section class="relative overflow-hidden py-20 sm:py-24">
        <img
          src="https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=1600&q=60"
          alt=""
          loading="lazy"
          class="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div class="absolute inset-0 bg-gradient-to-r from-carbon via-carbon/90 to-volt/60"></div>
        <div appScrollReveal class="relative mx-auto max-w-4xl px-5 text-center text-white">
          <h2 class="font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight">¿Tu auto necesita una revisión?</h2>
          <p class="mt-3 text-white/70">Escribinos y coordinamos un turno.</p>
          <a
            [href]="waTurno"
            target="_blank"
            rel="noopener"
            class="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-white px-8 font-tech text-sm font-bold uppercase tracking-wider text-carbon transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-8px_rgba(255,255,255,0.5)]"
          >
            <i class="bx bxl-whatsapp text-2xl text-emerald-600"></i>
            {{ taller.whatsappVisible }}
          </a>
        </div>
      </section>

      <!-- ============ FOOTER ============ -->
      <footer class="border-t border-border-subtle bg-canvas py-8">
        <div class="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-5 sm:px-6 text-xs text-muted">
          <app-brand-logo [compact]="true" [showSubtitle]="false" />
          <span>{{ taller.ciudad }} · © {{ anio }}</span>
          <a routerLink="/login" class="inline-flex items-center gap-1 hover:text-volt transition-colors">
            <i class="bx bx-lock-alt"></i> Acceso taller
          </a>
        </div>
      </footer>

      <!-- WhatsApp flotante (mobile) -->
      <a
        [href]="waTurno"
        target="_blank"
        rel="noopener"
        aria-label="Escribir por WhatsApp"
        class="fab-wa md:hidden fixed bottom-5 right-5 z-40 h-14 w-14 rounded-full bg-emerald-500 text-white shadow-lg flex items-center justify-center transition-all duration-500"
        [class.fab-hidden]="!scrolled()"
      >
        <i class="bx bxl-whatsapp text-3xl"></i>
      </a>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .nav-solid {
      background: color-mix(in srgb, var(--bg-surface) 88%, transparent);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--border-subtle);
      box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.4);
    }

    .nav-link { position: relative; padding: 0.4rem 0; transition: color .2s; }
    .nav-link::after {
      content: ''; position: absolute; left: 0; bottom: 0; height: 2px; width: 100%;
      background: #EF1A2D; transform: scaleX(0); transform-origin: right; transition: transform .35s cubic-bezier(.16,1,.3,1);
    }
    .nav-link:hover::after { transform: scaleX(1); transform-origin: left; }

    .btn-red {
      background: #EF1A2D; color: #fff;
      box-shadow: 0 10px 30px -10px rgba(239, 26, 45, 0.7);
      transition: transform .2s, box-shadow .2s, background-color .2s;
    }
    .btn-red:hover { background: #DC1426; transform: translateY(-2px); box-shadow: 0 16px 40px -10px rgba(239, 26, 45, 0.85); }
    .btn-red:active { transform: scale(.97); }

    /* Hero */
    .ken-burns { animation: kenburns 22s ease-in-out infinite alternate; transform-origin: 60% 40%; }
    @keyframes kenburns { from { transform: scale(1); } to { transform: scale(1.15) translate(-2%, -1%); } }

    .car-drive-in { animation: drive-in 1.1s cubic-bezier(.16,1,.3,1) both; }
    @keyframes drive-in {
      0% { transform: translateX(-120vw) skewX(-12deg); opacity: 0; }
      70% { transform: translateX(3%) skewX(4deg); opacity: 1; }
      100% { transform: translateX(0) skewX(0); opacity: 1; }
    }
    .car-shadow { animation: fade-in .6s .8s both; }

    .hero-in { animation: hero-up .9s cubic-bezier(.16,1,.3,1) both; }
    @keyframes hero-up { from { opacity: 0; transform: translateY(28px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
    @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }

    .text-shine {
      background: linear-gradient(100deg, #EF1A2D 20%, #FF6B78 40%, #EF1A2D 60%);
      background-size: 200% auto;
      -webkit-background-clip: text; background-clip: text; color: transparent;
      animation: shine 4s linear infinite;
    }
    @keyframes shine { to { background-position: -200% center; } }

    .speed-line {
      position: absolute; left: -40%; height: 2px; width: 40%;
      background: linear-gradient(90deg, transparent, rgba(239,26,45,.9), transparent);
      animation: speed 3.6s linear infinite; opacity: .7;
    }
    @keyframes speed { from { transform: translateX(0); } to { transform: translateX(380%); } }

    .pulse-ring { animation: pulse-ring 2.4s cubic-bezier(.4,0,.6,1) infinite; }
    @keyframes pulse-ring {
      0%, 100% { box-shadow: 0 0 0 0 rgba(239,26,45,.55), 0 10px 30px -10px rgba(239,26,45,.7); }
      50% { box-shadow: 0 0 0 14px rgba(239,26,45,0), 0 10px 30px -10px rgba(239,26,45,.7); }
    }

    .scroll-bounce { animation: bounce-y 2s ease-in-out infinite; }
    @keyframes bounce-y { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(8px); } }

    /* Servicios */
    .service-card { transition: transform .45s cubic-bezier(.16,1,.3,1), border-color .3s, box-shadow .45s; }
    .service-card:hover { transform: translateY(-6px); border-color: rgba(239,26,45,.5); box-shadow: 0 24px 50px -24px rgba(239,26,45,.45); }
    .service-glow {
      position: absolute; inset: 0; opacity: 0; transition: opacity .45s;
      background: radial-gradient(circle at 0% 0%, rgba(239,26,45,.14), transparent 60%);
    }
    .service-card:hover .service-glow { opacity: 1; }
    .service-card::after {
      content: ''; position: absolute; left: 0; bottom: 0; height: 3px; width: 100%;
      background: #EF1A2D; transform: scaleX(0); transform-origin: left; transition: transform .5s cubic-bezier(.16,1,.3,1);
    }
    .service-card:hover::after { transform: scaleX(1); }

    .fab-hidden { opacity: 0; transform: translateY(24px) scale(.8); pointer-events: none; }

    @media (prefers-reduced-motion: reduce) {
      .ken-burns, .speed-line, .text-shine, .pulse-ring, .scroll-bounce, .car-drive-in, .hero-in { animation: none !important; }
    }
  `],
})
export class PublicLandingComponent {
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly taller = TALLER_INFO;
  protected readonly logoPaths = LOGO_PATHS;
  protected readonly logoViewBox = LOGO_VIEWBOX;
  protected readonly anio = new Date().getFullYear();

  protected readonly waTurno = whatsappLink('Hola, quiero pedir un turno en Mecánica Gordillo.');
  protected readonly waConsulta = whatsappLink('Hola, no encuentro el link de mi presupuesto. ¿Me lo pueden reenviar?');

  readonly scrolled = signal(false);
  readonly consultaError = signal('');

  readonly servicios: Servicio[] = [
    { icon: 'bx-wrench', titulo: 'Mecánica general', detalle: 'Revisión y reparación integral de tu vehículo.' },
    { icon: 'bx-droplet', titulo: 'Service y aceite', detalle: 'Cambio de aceite y filtros.' },
    { icon: 'bx-stop-circle', titulo: 'Frenos', detalle: 'Pastillas, discos y líquido de frenos.' },
    { icon: 'bx-car', titulo: 'Tren delantero', detalle: 'Suspensión, amortiguadores y dirección.' },
    { icon: 'bx-cog', titulo: 'Embrague y caja', detalle: 'Reparación y cambio de embrague.' },
    { icon: 'bx-chip', titulo: 'Diagnóstico', detalle: 'Escáner e inyección electrónica.' },
    { icon: 'bx-bolt-circle', titulo: 'Electricidad', detalle: 'Sistema eléctrico del automóvil.' },
    { icon: 'bx-revision', titulo: 'Distribución', detalle: 'Cambio de correas y kit de distribución.' },
  ];

  readonly pasos: Paso[] = [
    { numero: '01', icon: 'bx-search-alt', titulo: 'Revisamos tu auto', detalle: 'Diagnosticamos qué necesita.' },
    { numero: '02', icon: 'bxl-whatsapp', titulo: 'Te llega el presupuesto', detalle: 'Por WhatsApp, con el detalle de cada trabajo.' },
    { numero: '03', icon: 'bx-pen', titulo: 'Aprobás y firmás', detalle: 'Elegís qué trabajos hacer y firmás desde el celular.' },
  ];

  onScroll(): void {
    const isScrolled = window.scrollY > 40;
    if (isScrolled !== this.scrolled()) this.scrolled.set(isScrolled);
  }

  consultarOrden(valor: string): void {
    const raw = valor.trim();
    if (!raw) {
      this.consultaError.set('Pegá el link o el código que te enviamos.');
      return;
    }
    const match = raw.match(/orden\/([A-Za-z0-9_-]+)/);
    const token = match ? match[1] : raw;
    if (!/^[A-Za-z0-9_-]{6,}$/.test(token)) {
      this.consultaError.set('Ese código no parece válido. Revisá el link que te enviamos.');
      return;
    }
    this.router.navigate(['/orden', token]);
  }
}
