import { Component, ChangeDetectionStrategy, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ThemeService } from '../../core/services/theme.service';
import { TrabajosService } from '../../core/services/trabajos.service';
import {
  CategoriaTrabajo,
  TrabajoPublico,
  categoriaTrabajoLabel,
  cloudinaryThumbUrl,
  etapaFotoBadgeClass,
  etapaFotoLabel,
} from '../../core/models/trabajo.models';
import { BrandLogoComponent } from '../common/brand-logo.component';
import { TrabajoLightboxModalComponent } from '../common/trabajo-lightbox-modal.component';
import { ScrollRevealDirective } from '../../core/directives/scroll-reveal.directive';
import { TALLER_INFO, whatsappLink } from '../../core/config/taller.config';
import { LOGO_PATHS, LOGO_VIEWBOX } from '../common/brand-logo.paths';
import { VehicleTrackerWidgetComponent } from './vehicle-tracker-widget.component';
import { RequestTurnoModalComponent } from './request-turno-modal.component';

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

interface PilarConfianza {
  icon: string;
  valor: string;
  etiqueta: string;
}

@Component({
  selector: 'app-public-landing',
  standalone: true,
  imports: [RouterLink, BrandLogoComponent, ScrollRevealDirective, VehicleTrackerWidgetComponent, RequestTurnoModalComponent, TrabajoLightboxModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'onScroll()' },
  template: `
    <div class="min-h-screen bg-canvas text-primary font-sans overflow-x-hidden selection:bg-volt selection:text-white">

      <!-- ============ NAVBAR ============ -->
      <header
        class="fixed inset-x-0 top-0 z-[60] transition-all duration-300"
        [class.nav-solid]="scrolled() || mobileMenuOpen()"
      >
        <div class="mx-auto flex h-16 sm:h-20 max-w-6xl items-center justify-between gap-3 lg:gap-5 px-3 sm:px-6">
          <a href="#inicio" class="min-w-0 shrink-0" [class.text-white]="!scrolled() && !mobileMenuOpen()" aria-label="Inicio">
            <app-brand-logo [compact]="true" [showSubtitle]="false" [variant]="scrolled() || mobileMenuOpen() ? 'auto' : 'dark'" />
          </a>

          <nav class="hidden md:flex items-center gap-4 lg:gap-5 xl:gap-6 font-tech text-xs lg:text-[13px] font-semibold uppercase tracking-wider">
            <a href="#seguimiento" class="nav-link whitespace-nowrap" [class.text-white]="!scrolled()">Seguir mi auto</a>
            @if (trabajosRecientes().length > 0) {
              <a href="#trabajos" class="nav-link whitespace-nowrap" [class.text-white]="!scrolled()">Trabajos</a>
            } @else {
              <a routerLink="/trabajos" class="nav-link whitespace-nowrap" [class.text-white]="!scrolled()">Trabajos</a>
            }
            <a href="#servicios" class="nav-link whitespace-nowrap" [class.text-white]="!scrolled()">Servicios</a>
            <a href="#presupuesto" class="nav-link whitespace-nowrap" [class.text-white]="!scrolled()">Cómo funciona</a>
            <a href="#ubicacion" class="nav-link whitespace-nowrap" [class.text-white]="!scrolled()">Ubicación</a>
          </nav>

          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              class="h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
              [class]="scrolled() || mobileMenuOpen() ? 'bg-elevated text-primary hover:bg-border-subtle' : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur'"
            >
              <i class="bx text-base sm:text-lg" [class.bx-sun]="themeService.isDark()" [class.bx-moon]="!themeService.isDark()"></i>
            </button>

            <a
              [href]="waTurno"
              target="_blank"
              rel="noopener"
              aria-label="Pedir turno por WhatsApp"
              class="btn-red h-9 w-9 sm:h-10 sm:w-auto sm:px-5 rounded-full inline-flex items-center justify-center gap-2 font-tech text-xs sm:text-sm font-bold uppercase tracking-wider"
            >
              <i class="bx bxl-whatsapp text-lg"></i>
              <span class="hidden sm:inline">Pedir turno</span>
            </a>

            <button
              type="button"
              (click)="mobileMenuOpen.set(!mobileMenuOpen())"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-label="Abrir menú de navegación"
              class="md:hidden h-9 w-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
              [class]="scrolled() || mobileMenuOpen() ? 'bg-elevated text-primary' : 'bg-white/10 text-white backdrop-blur'"
            >
              <i class="bx text-xl" [class.bx-x]="mobileMenuOpen()" [class.bx-menu]="!mobileMenuOpen()"></i>
            </button>
          </div>
        </div>

        <!-- Menú Móvil Desplegable -->
        @if (mobileMenuOpen()) {
          <nav
            aria-label="Navegación móvil"
            class="md:hidden border-t border-border-subtle bg-surface/95 backdrop-blur-xl px-5 py-4 space-y-2"
          >
            <a
              href="#seguimiento"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 font-tech text-sm font-bold uppercase tracking-wider text-primary hover:bg-elevated"
            >
              <span>Seguir mi auto por patente</span>
              <i class="bx bx-radar text-volt text-lg"></i>
            </a>
            <a
              [routerLink]="trabajosRecientes().length > 0 ? null : '/trabajos'"
              [attr.href]="trabajosRecientes().length > 0 ? '#trabajos' : null"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 font-tech text-sm font-bold uppercase tracking-wider text-primary hover:bg-elevated"
            >
              <span>Trabajos realizados</span>
              <i class="bx bx-images text-volt text-lg"></i>
            </a>
            <a
              href="#servicios"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 font-tech text-sm font-bold uppercase tracking-wider text-primary hover:bg-elevated"
            >
              <span>Servicios</span>
              <i class="bx bx-wrench text-volt text-lg"></i>
            </a>
            <a
              href="#presupuesto"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 font-tech text-sm font-bold uppercase tracking-wider text-primary hover:bg-elevated"
            >
              <span>Cómo funciona</span>
              <i class="bx bx-file text-volt text-lg"></i>
            </a>
            <a
              href="#ubicacion"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 font-tech text-sm font-bold uppercase tracking-wider text-primary hover:bg-elevated"
            >
              <span>Ubicación y horarios</span>
              <i class="bx bx-map text-volt text-lg"></i>
            </a>
            <a
              routerLink="/login"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center justify-between rounded-xl px-3 py-2.5 font-tech text-xs font-bold uppercase tracking-wider text-muted hover:text-volt hover:bg-elevated"
            >
              <span>Acceso taller</span>
              <i class="bx bx-lock-alt text-base"></i>
            </a>
          </nav>
        }
      </header>

      <!-- ============ HERO + SEGUIMIENTO RÁPIDO ============ -->
      <section id="inicio" class="relative min-h-[100svh] flex items-center justify-center overflow-hidden bg-carbon pt-24 pb-16 sm:pt-28 sm:pb-20">
        <img
          src="/images/hero-taller.jpg"
          alt="Taller mecánico Mecánica Gordillo"
          class="ken-burns absolute inset-0 h-full w-full object-cover opacity-55"
          fetchpriority="high"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-carbon"></div>
        <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.75)_100%)]"></div>

        <!-- Franjas rojas de velocidad -->
        <div class="speed-line" style="top: 38%; animation-delay: 0.2s"></div>
        <div class="speed-line" style="top: 44%; animation-delay: 1.4s; width: 30%"></div>
        <div class="speed-line" style="top: 62%; animation-delay: 2.6s; width: 22%"></div>

        <div class="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 text-center text-white w-full">
          <!-- Auto del logo entrando -->
          <div class="car-drive-in mx-auto w-[210px] sm:w-[320px]">
            <svg [attr.viewBox]="logoViewBox" fill="currentColor" fill-rule="evenodd" class="w-full h-auto drop-shadow-[0_8px_30px_rgba(239,26,45,0.35)]" aria-hidden="true">
              @for (d of logoPaths; track $index) {
                <path [attr.d]="d" />
              }
            </svg>
            <div class="car-shadow mx-auto mt-1 h-2 w-3/4 rounded-full bg-volt/40 blur-md"></div>
          </div>

          <p class="hero-in mt-4 font-display text-[11px] sm:text-sm tracking-[0.32em] text-white/85" style="animation-delay: .05s">
            MECÁNICA <span class="text-volt">GORDILLO</span>
          </p>

          <h1 class="hero-in mt-3 font-tech text-3xl sm:text-5xl lg:text-6xl font-bold uppercase leading-[0.95] tracking-tight" style="animation-delay: .12s">
            Tu auto, en<br />
            <span class="text-shine">manos de confianza</span>
          </h1>

          <p class="hero-in mx-auto mt-4 max-w-xl text-sm sm:text-base text-white/80" style="animation-delay: .18s">
            Taller mecánico en {{ taller.ciudad }}. Seguí tu vehículo por patente al instante o aprobá tu presupuesto por WhatsApp.
          </p>

          <!-- Widget de Seguimiento Rápido por Patente (Above the Fold) -->
          <div id="seguimiento" class="hero-in mx-auto mt-7 max-w-2xl scroll-mt-24" style="animation-delay: .24s">
            <app-vehicle-tracker-widget surfaceMode="hero" />
          </div>

          <div class="hero-in mt-6 flex flex-col sm:flex-row items-center justify-center gap-3" style="animation-delay: .3s">
            <button
              type="button"
              (click)="showTurnoModal.set(true)"
              class="btn-red pulse-ring w-full sm:w-auto h-12 sm:h-13 px-7 rounded-full inline-flex items-center justify-center gap-2 font-tech text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer"
            >
              <i class="bx bx-calendar-plus text-xl"></i>
              Pedir turno online
            </button>
            <a
              [href]="waTurno"
              target="_blank"
              rel="noopener"
              class="w-full sm:w-auto h-12 sm:h-13 px-7 rounded-full inline-flex items-center justify-center gap-2 border border-white/40 bg-black/55 backdrop-blur-md font-tech text-xs sm:text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-white hover:text-carbon"
            >
              <i class="bx bxl-whatsapp text-xl text-emerald-400"></i>
              Consultar por WhatsApp
            </a>
          </div>
        </div>
      </section>

      <!-- ============ FRANJA DE CONFIANZA / TELEMETRÍA ============ -->
      <section class="relative z-0 border-y border-border-subtle bg-surface py-8 px-4 sm:px-6">
        <div class="mx-auto max-w-6xl grid grid-cols-2 md:grid-cols-5 gap-6 text-center">
          @for (p of pilares; track p.etiqueta; let i = $index) {
            <div class="flex flex-col items-center" [class.col-span-2]="i === pilares.length - 1" [class.md:col-span-1]="i === pilares.length - 1">
              <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-volt/15 text-volt text-xl mb-2">
                <i class="bx" [class]="p.icon"></i>
              </div>
              <p class="font-tech text-base sm:text-lg font-bold uppercase text-primary">{{ p.valor }}</p>
              <p class="font-sans text-[11px] uppercase tracking-wider text-muted font-semibold mt-0.5">{{ p.etiqueta }}</p>
            </div>
          }
        </div>
      </section>

      <!-- ============ CINTA DE SERVICIOS ============ -->
      <div class="relative z-0 -mt-px overflow-hidden bg-volt py-3 -skew-y-1 origin-left">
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

      <!-- ============ TRABAJOS REALIZADOS ============ -->
      @if (trabajosRecientes().length > 0) {
        <section id="trabajos" class="relative py-20 sm:py-24 scroll-mt-20">
          <div class="mx-auto max-w-6xl px-5 sm:px-6">
            <div appScrollReveal class="mb-12 text-center">
              <span class="font-tech text-xs font-bold uppercase tracking-[0.3em] text-volt">Galería real</span>
              <h2 class="mt-3 font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight text-primary">
                Trabajos realizados
              </h2>
              <div class="mx-auto mt-4 h-1 w-16 rounded-full bg-volt"></div>
              <p class="mx-auto mt-4 max-w-xl text-sm sm:text-base text-secondary">
                Fotos reales de arreglos, services y diagnósticos terminados en nuestro taller.
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              @for (item of trabajosRecientes(); track item.id; let i = $index) {
                <article
                  appScrollReveal
                  [delay]="(i % 3) * 80"
                  (click)="selectedTrabajo.set(item)"
                  class="group rounded-2xl sm:rounded-3xl border border-border-subtle bg-card overflow-hidden hover:border-volt/50 transition-all duration-300 shadow-sm hover:shadow-xl flex flex-col cursor-pointer"
                >
                  <div class="relative aspect-[4/3] bg-elevated overflow-hidden">
                    @if (trabajoCoverUrl(item); as img) {
                      <img
                        [src]="img"
                        [alt]="item.titulo"
                        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    }
                    <div class="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      <span class="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur text-white text-[10px] font-tech font-bold uppercase tracking-wider">
                        {{ categoriaLabel(item.categoria) }}
                      </span>
                      <span class="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur text-white text-[11px] font-mono inline-flex items-center gap-1">
                        <i class="bx bx-images text-sm"></i>
                        {{ item.fotos.length }}
                      </span>
                    </div>
                    @if (item.fotos[0]?.etiqueta; as etapa) {
                      <span
                        class="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-tech font-bold uppercase tracking-wider shadow"
                        [class]="etapaBadgeClass(etapa)"
                      >
                        {{ etapaLabel(etapa) }}
                      </span>
                    }
                  </div>
                  <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      @if (item.vehiculo) {
                        <p class="text-[11px] font-tech font-bold uppercase tracking-wider text-volt mb-1">
                          {{ item.vehiculo }}
                        </p>
                      }
                      <h3 class="font-tech text-base sm:text-lg font-bold leading-snug text-primary line-clamp-2">
                        {{ item.titulo }}
                      </h3>
                    </div>
                    <div class="pt-2 flex items-center justify-between text-xs font-tech font-bold uppercase tracking-wider text-muted group-hover:text-volt transition-colors">
                      <span>Ver fotos</span>
                      <i class="bx bx-right-arrow-alt text-lg"></i>
                    </div>
                  </div>
                </article>
              }
            </div>

            <div class="mt-10 text-center">
              <a
                routerLink="/trabajos"
                class="inline-flex h-12 items-center gap-2 rounded-full bg-elevated hover:bg-volt hover:text-white border border-border-subtle px-7 font-tech text-xs sm:text-sm font-bold uppercase tracking-wider text-primary transition-colors"
              >
                <span>Ver biblioteca completa</span>
                <i class="bx bx-right-arrow-alt text-xl"></i>
              </a>
            </div>
          </div>
        </section>
      }

      <!-- ============ SERVICIOS ============ -->
      <section id="servicios" class="relative py-20 sm:py-24 scroll-mt-20">
        <div class="mx-auto max-w-6xl px-5 sm:px-6">
          <div appScrollReveal class="mb-12 text-center">
            <span class="font-tech text-xs font-bold uppercase tracking-[0.3em] text-volt">Servicios</span>
            <h2 class="mt-3 font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight text-primary">
              Lo que hacemos
            </h2>
            <div class="mx-auto mt-4 h-1 w-16 rounded-full bg-volt"></div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            @for (s of servicios; track s.titulo; let i = $index) {
              <article
                appScrollReveal
                [delay]="(i % 4) * 80"
                class="service-card group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border-subtle bg-card p-5 sm:p-6 flex flex-col justify-between"
              >
                <div class="service-glow"></div>
                <div class="relative">
                  <div class="h-12 w-12 rounded-2xl bg-volt/10 text-volt flex items-center justify-center transition-all duration-500 group-hover:bg-volt group-hover:text-white group-hover:rotate-[-8deg] group-hover:scale-110">
                    <i class="bx {{ s.icon }} text-2xl"></i>
                  </div>
                  <h3 class="mt-4 font-tech text-base sm:text-lg font-bold uppercase leading-tight text-primary">{{ s.titulo }}</h3>
                  <p class="mt-2 text-xs sm:text-sm leading-relaxed text-muted">{{ s.detalle }}</p>
                </div>

                <a
                  [href]="waServicio(s.titulo)"
                  target="_blank"
                  rel="noopener"
                  class="relative mt-5 inline-flex items-center gap-1.5 text-xs font-tech font-bold uppercase tracking-wider text-volt hover:underline"
                >
                  <span>Consultar</span>
                  <i class="bx bx-right-arrow-alt text-base"></i>
                </a>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- ============ MI PRESUPUESTO / CÓMO FUNCIONA ============ -->
      <section id="presupuesto" class="relative py-20 sm:py-24 bg-surface overflow-hidden scroll-mt-20">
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
                <li appScrollReveal revealStyle="fade-left" [delay]="i * 100" class="flex items-start gap-4">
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
          <div appScrollReveal revealStyle="zoom" [delay]="120" class="relative">
            <div class="relative overflow-hidden rounded-[28px] border border-border-subtle bg-card shadow-cockpit-depth">
              <div class="relative h-44 sm:h-52 overflow-hidden">
                <img
                  src="/images/presupuesto-motor.jpg"
                  alt="Mecánico revisando el motor de un auto"
                  loading="lazy"
                  class="h-full w-full object-cover transition-transform duration-[2s] hover:scale-105"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent"></div>
              </div>

              <div class="relative -mt-8 p-5 sm:p-6">
                <app-vehicle-tracker-widget surfaceMode="card" />

                <a
                  [href]="waConsulta"
                  target="_blank"
                  rel="noopener"
                  class="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-volt transition-colors"
                >
                  <i class="bx bxl-whatsapp text-lg text-emerald-500"></i>
                  ¿No encontrás tu presupuesto? Escribinos
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ UBICACIÓN, HORARIOS Y MEDIOS DE PAGO ============ -->
      <section id="ubicacion" class="py-16 sm:py-20 bg-canvas border-t border-border-subtle scroll-mt-20">
        <div class="mx-auto max-w-6xl px-5 sm:px-6">
          <div appScrollReveal class="mb-10 text-center">
            <span class="font-tech text-xs font-bold uppercase tracking-[0.3em] text-volt">Información útil</span>
            <h2 class="mt-2 font-tech text-2xl sm:text-4xl font-bold uppercase tracking-tight text-primary">
              Dónde estamos y cómo trabajamos
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <div class="rounded-3xl border border-border-subtle bg-card p-6 space-y-3">
              <div class="h-11 w-11 rounded-2xl bg-volt/15 text-volt flex items-center justify-center text-xl">
                <i class="bx bx-map"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase text-primary">Dirección</h3>
              <p class="text-sm text-secondary">{{ taller.direccion }}</p>
              @if (!taller.direccion.includes(taller.ciudad)) {
                <p class="text-xs text-muted">{{ taller.ciudad }}</p>
              }
              <a
                [href]="taller.googleMapsUrl"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center gap-1.5 text-xs font-tech font-bold uppercase tracking-wider text-volt hover:underline"
              >
                <span>Abrir en Google Maps</span>
                <i class="bx bx-link-external text-sm"></i>
              </a>
            </div>

            <div class="rounded-3xl border border-border-subtle bg-card p-6 space-y-3">
              <div class="h-11 w-11 rounded-2xl bg-volt/15 text-volt flex items-center justify-center text-xl">
                <i class="bx bx-time-five"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase text-primary">Horarios de atención</h3>
              <ul class="space-y-1.5 text-sm text-secondary">
                @for (h of taller.horarios; track h) {
                  <li>{{ h }}</li>
                }
              </ul>
              <p class="text-xs text-muted pt-1">
                Atendemos: {{ taller.vehiculosAtendidos.join(' · ') }}
              </p>
            </div>

            <div class="rounded-3xl border border-border-subtle bg-card p-6 space-y-3">
              <div class="h-11 w-11 rounded-2xl bg-volt/15 text-volt flex items-center justify-center text-xl">
                <i class="bx bx-credit-card"></i>
              </div>
              <h3 class="font-tech text-base font-bold uppercase text-primary">Medios de pago</h3>
              <ul class="space-y-1.5 text-sm text-secondary">
                @for (mp of taller.mediosPago; track mp) {
                  <li class="flex items-center gap-2">
                    <i class="bx bx-check text-emerald-500 text-base"></i>
                    <span>{{ mp }}</span>
                  </li>
                }
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ CTA FINAL ============ -->
      <section class="relative overflow-hidden py-20 sm:py-24">
        <img
          src="/images/cta-taller.jpg"
          alt="Atención personalizada en Mecánica Gordillo"
          loading="lazy"
          class="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div class="absolute inset-0 bg-gradient-to-r from-carbon via-carbon/90 to-volt/60"></div>
        <div appScrollReveal class="relative mx-auto max-w-4xl px-5 text-center text-white">
          <h2 class="font-tech text-3xl sm:text-5xl font-bold uppercase tracking-tight">¿Tu auto necesita una revisión?</h2>
          <p class="mt-3 text-white/75">Escribinos y coordinamos un turno en {{ taller.ciudad }}.</p>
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
      <footer class="border-t border-border-subtle bg-canvas py-8 pb-20 md:pb-8">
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
        class="fab-wa md:hidden fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full bg-emerald-600 text-white shadow-lg flex items-center justify-center transition-all duration-300"
        [class.fab-hidden]="!scrolled()"
      >
        <i class="bx bxl-whatsapp text-2xl"></i>
      </a>

      @if (showTurnoModal()) {
        <app-request-turno-modal (close)="showTurnoModal.set(false)" />
      }

      @if (selectedTrabajo(); as current) {
        <app-trabajo-lightbox-modal
          [trabajo]="current"
          (closed)="selectedTrabajo.set(null)"
        />
      }
    </div>
  `,
  styles: [`
    :host { display: block; }

    .nav-solid {
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-subtle);
      box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.35);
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
    @keyframes kenburns { from { transform: scale(1); } to { transform: scale(1.12) translate(-2%, -1%); } }

    .car-drive-in { animation: drive-in 0.85s cubic-bezier(.16,1,.3,1) both; }
    @keyframes drive-in {
      0% { transform: translateX(-80vw) skewX(-10deg); opacity: 0; }
      70% { transform: translateX(2%) skewX(3deg); opacity: 1; }
      100% { transform: translateX(0) skewX(0); opacity: 1; }
    }
    .car-shadow { animation: fade-in .45s .35s both; }

    .hero-in { animation: hero-up .55s cubic-bezier(.16,1,.3,1) both; }
    @keyframes hero-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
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
      .ken-burns, .speed-line, .text-shine, .pulse-ring, .car-drive-in, .hero-in { animation: none !important; }
    }
  `],
})
export class PublicLandingComponent implements OnInit {
  readonly themeService = inject(ThemeService);
  private readonly trabajosService = inject(TrabajosService);

  protected readonly taller = TALLER_INFO;
  protected readonly logoPaths = LOGO_PATHS;
  protected readonly logoViewBox = LOGO_VIEWBOX;
  protected readonly anio = new Date().getFullYear();

  protected readonly waTurno = whatsappLink('Hola, quiero pedir un turno en Mecánica Gordillo.');
  protected readonly waConsulta = whatsappLink('Hola, no encuentro el link de mi presupuesto. ¿Me lo pueden reenviar?');

  readonly scrolled = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly showTurnoModal = signal(false);
  readonly trabajosRecientes = signal<TrabajoPublico[]>([]);
  readonly selectedTrabajo = signal<TrabajoPublico | null>(null);

  readonly pilares: PilarConfianza[] = [
    { icon: 'bx-radar', valor: 'Seguimiento en vivo', etiqueta: 'Estado por patente' },
    { icon: 'bx-scan', valor: '100% Digital', etiqueta: 'Diagnóstico con escáner' },
    { icon: 'bx-camera', valor: 'Fotos HD', etiqueta: 'Evidencia por WhatsApp' },
    { icon: 'bx-pen', valor: 'Aprobación', etiqueta: 'Desde tu celular' },
    { icon: 'bx-shield-quarter', valor: 'Garantía', etiqueta: 'En mano de obra' },
  ];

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
    { numero: '01', icon: 'bx-search-alt', titulo: 'Revisamos tu auto', detalle: 'Diagnosticamos qué necesita con fotos de respaldo.' },
    { numero: '02', icon: 'bxl-whatsapp', titulo: 'Te llega el presupuesto', detalle: 'Por WhatsApp, con el detalle de cada trabajo.' },
    { numero: '03', icon: 'bx-pen', titulo: 'Aprobás y firmás', detalle: 'Elegís qué trabajos hacer y firmás desde el celular.' },
  ];

  ngOnInit(): void {
    void this.loadTrabajosRecientes();
  }

  private async loadTrabajosRecientes(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.trabajosService.getPublicTrabajos({ limit: 6, page: 1 })
      );
      this.trabajosRecientes.set(res.items);
    } catch {
      this.trabajosRecientes.set([]);
    }
  }

  trabajoCoverUrl(item: TrabajoPublico): string {
    const cover = item.fotos.find((f) => f.esPortada) ?? item.fotos[0];
    return cover ? cloudinaryThumbUrl(cover.url, 640, 480) : '';
  }

  categoriaLabel(categoria: CategoriaTrabajo): string {
    return categoriaTrabajoLabel(categoria);
  }

  etapaLabel(etiqueta?: 'ANTES' | 'PROCESO' | 'DESPUES' | null): string {
    return etapaFotoLabel(etiqueta);
  }

  etapaBadgeClass(etiqueta?: 'ANTES' | 'PROCESO' | 'DESPUES' | null): string {
    return etapaFotoBadgeClass(etiqueta);
  }

  onScroll(): void {
    const isScrolled = window.scrollY > 40;
    if (isScrolled !== this.scrolled()) this.scrolled.set(isScrolled);
  }

  waServicio(titulo: string): string {
    return whatsappLink(`Hola Maxi, quiero consultar por el servicio de "${titulo}".`);
  }
}
