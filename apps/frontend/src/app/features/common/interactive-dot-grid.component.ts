import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  viewChild,
  OnInit,
  DestroyRef,
  inject,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';

interface GridDot {
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
  vx: number;
  vy: number;
}

@Component({
  selector: 'app-interactive-dot-grid',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <canvas
      #canvas
      class="absolute inset-0 w-full h-full pointer-events-none z-0"
    ></canvas>
  `,
  styles: [`
    :host {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      display: block;
      overflow: hidden;
    }
  `],
})
export class InteractiveDotGridComponent implements OnInit {
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject(ElementRef);

  readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  private ctx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private dots: GridDot[] = [];

  // Parámetros de la grilla y física magnética
  private readonly SPACING = 26;
  private readonly BASE_RADIUS = 1.3;
  private readonly ACTIVE_RADIUS = 2.6;
  private readonly MOUSE_RADIUS = 135;
  private readonly MAX_DISPLACEMENT = 11;

  // Estado del cursor
  private mouseX = -9999;
  private mouseY = -9999;
  private isMouseInside = false;

  ngOnInit(): void {
    if (typeof window === 'undefined') return;

    this.ngZone.runOutsideAngular(() => {
      // Breve timeout para permitir que el elemento padre calcule sus dimensiones
      setTimeout(() => {
        this.initCanvas();
        this.bindEvents();
        this.startLoop();
      }, 50);
    });

    this.destroyRef.onDestroy(() => {
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
      }
      window.removeEventListener('resize', this.onResize);
      window.removeEventListener('mousemove', this.onMouseMove);
      window.removeEventListener('mouseleave', this.onMouseLeave);
    });
  }

  private initCanvas(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    this.ctx = canvas.getContext('2d', { alpha: true });
    this.resizeCanvas();
  }

  private onResize = (): void => {
    this.resizeCanvas();
    this.buildDots();
  };

  private resizeCanvas(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    const parent = this.elementRef.nativeElement.parentElement || this.elementRef.nativeElement;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const width = Math.max(rect.width, window.innerWidth);
    const height = Math.max(rect.height, 400);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    if (this.ctx) {
      this.ctx.scale(dpr, dpr);
    }

    this.buildDots();
  }

  private buildDots(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    const width = parseFloat(canvas.style.width) || canvas.width;
    const height = parseFloat(canvas.style.height) || canvas.height;

    this.dots = [];
    for (let x = this.SPACING / 2; x < width; x += this.SPACING) {
      for (let y = this.SPACING / 2; y < height; y += this.SPACING) {
        this.dots.push({
          originX: x,
          originY: y,
          currentX: x,
          currentY: y,
          vx: 0,
          vy: 0,
        });
      }
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize, { passive: true });
    window.addEventListener('mousemove', this.onMouseMove, { passive: true });
    window.addEventListener('mouseleave', this.onMouseLeave, { passive: true });
  }

  private onMouseMove = (e: MouseEvent): void => {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    this.isMouseInside = true;
  };

  private onMouseLeave = (): void => {
    this.isMouseInside = false;
    this.mouseX = -9999;
    this.mouseY = -9999;
  };

  private startLoop(): void {
    const render = () => {
      this.draw();
      this.animationFrameId = requestAnimationFrame(render);
    };
    this.animationFrameId = requestAnimationFrame(render);
  }

  private draw(): void {
    const ctx = this.ctx;
    const canvas = this.canvasRef()?.nativeElement;
    if (!ctx || !canvas) return;

    const width = parseFloat(canvas.style.width) || canvas.width;
    const height = parseFloat(canvas.style.height) || canvas.height;

    ctx.clearRect(0, 0, width, height);

    const isDark = document.documentElement.classList.contains('dark');
    const baseColor = isDark
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(17, 19, 21, 0.16)';
    const redColor = '#EF1A2D';

    for (let i = 0; i < this.dots.length; i++) {
      const dot = this.dots[i];

      // Física elástica / retorno al origen
      let targetX = dot.originX;
      let targetY = dot.originY;
      let ratio = 0;

      if (this.isMouseInside) {
        const dx = dot.originX - this.mouseX;
        const dy = dot.originY - this.mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < this.MOUSE_RADIUS && dist > 0) {
          ratio = 1 - dist / this.MOUSE_RADIUS;
          // Repulsión elástica magnética
          const force = ratio * this.MAX_DISPLACEMENT;
          targetX = dot.originX + (dx / dist) * force;
          targetY = dot.originY + (dy / dist) * force;
        }
      }

      // Suavizado elástico con inercia (Spring dampening)
      const ax = (targetX - dot.currentX) * 0.18;
      const ay = (targetY - dot.currentY) * 0.18;
      dot.vx = (dot.vx + ax) * 0.72;
      dot.vy = (dot.vy + ay) * 0.72;
      dot.currentX += dot.vx;
      dot.currentY += dot.vy;

      // Dibujado del punto
      ctx.beginPath();
      if (ratio > 0.05) {
        // Punto activo magnetizado en Rojo Competición (#EF1A2D)
        const radius = this.BASE_RADIUS + (this.ACTIVE_RADIUS - this.BASE_RADIUS) * ratio;
        ctx.arc(dot.currentX, dot.currentY, radius, 0, Math.PI * 2);
        ctx.fillStyle = redColor;
        ctx.shadowColor = 'rgba(239, 26, 45, 0.55)';
        ctx.shadowBlur = 6 * ratio;
        ctx.fill();
        ctx.shadowBlur = 0; // Reset
      } else {
        // Punto neutro
        ctx.arc(dot.currentX, dot.currentY, this.BASE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = baseColor;
        ctx.fill();
      }
    }
  }
}
