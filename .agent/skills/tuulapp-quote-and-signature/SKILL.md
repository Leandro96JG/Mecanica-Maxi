---
name: tuulapp-quote-and-signature
description: Signal Store en Angular + DTOs en NestJS para cálculo reactivo de Presupuesto Cotizado vs. Aprobado (estilo Tuulapp), generación de PDFs descargables y componente interactivo Canvas de firma digital táctil.
---

# Tuulapp Quote & Signature Engine

Esta skill provee los patrones de datos, contratos de API e interfaces de usuario para la lógica de presupuestación dual y aprobación remota de **Mecanica-Maxi**.

---

## 1. Gestión de Estado Reactivo con Angular Signals

Signal Store que calcula en tiempo real dos columnas de totales (**Cotizado** vs **Aprobado**):

```typescript
import { Injectable, signal, computed } from '@angular/core';

export interface PresupuestoItem {
  id: string;
  tipo: 'MANO_DE_OBRA' | 'REPUESTO';
  descripcion: string;
  precioUnitario: number;
  cantidad: number;
  descuentoPorcentaje: number;
  impuestoPorcentaje: number;
}

export interface MotivoIngreso {
  id: string;
  titulo: string;
  diagnostico: string;
  aprobado: boolean;
  items: PresupuestoItem[];
}

export interface OrdenPresupuestoState {
  ordenId: string;
  codigoOrden: string; // ej: #202610250001
  patente: string;
  clienteNombre: string;
  motivos: MotivoIngreso[];
}

@Injectable({
  providedIn: 'root',
})
export class QuoteStore {
  // Estado base
  private readonly _state = signal<OrdenPresupuestoState | null>(null);

  readonly state = this._state.asReadonly();
  readonly motivos = computed(() => this._state()?.motivos ?? []);

  // Función auxiliar de cálculo por ítem
  private calcularSubtotalItem(item: PresupuestoItem): number {
    const base = item.precioUnitario * item.cantidad * (1 - item.descuentoPorcentaje / 100);
    const imp = base * (item.impuestoPorcentaje / 100);
    return base + imp;
  }

  // 1. Total Cotizado: 100% de los motivos e ítems
  readonly totalCotizado = computed(() => {
    const motivos = this.motivos();
    return motivos.reduce((accMotivo, motivo) => {
      const totalMotivo = motivo.items.reduce((accItem, item) => {
        return accItem + this.calcularSubtotalItem(item);
      }, 0);
      return accMotivo + totalMotivo;
    }, 0);
  });

  // 2. Total Aprobado: Suma dinámica SOLO de motivos con aprobado === true
  readonly totalAprobado = computed(() => {
    const motivos = this.motivos();
    return motivos
      .filter((m) => m.aprobado)
      .reduce((accMotivo, motivo) => {
        const totalMotivo = motivo.items.reduce((accItem, item) => {
          return accItem + this.calcularSubtotalItem(item);
        }, 0);
        return accMotivo + totalMotivo;
      }, 0);
  });

  // 3. Indicador de Aprobación Total
  readonly todosAprobados = computed(() => {
    const motivos = this.motivos();
    return motivos.length > 0 && motivos.every((m) => m.aprobado);
  });

  // Acciones
  setOrden(orden: OrdenPresupuestoState) {
    this._state.set(orden);
  }

  toggleMotivo(motivoId: string) {
    this._state.update((s) => {
      if (!s) return null;
      return {
        ...s,
        motivos: s.motivos.map((m) =>
          m.id === motivoId ? { ...m, aprobado: !m.aprobado } : m
        ),
      };
    });
  }

  setAprobarTodo(aprobar: boolean) {
    this._state.update((s) => {
      if (!s) return null;
      return {
        ...s,
        motivos: s.motivos.map((m) => ({ ...m, aprobado: aprobar })),
      };
    });
  }
}
```

---

## 2. Contratos DTO en NestJS con `class-validator`

DTOs para la creación de órdenes y aprobación remota del cliente:

```typescript
// backend/src/orders/dto/create-order.dto.ts
import { IsString, IsNotEmpty, IsArray, ValidateNested, IsNumber, IsBoolean, IsEnum, Min, Max, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export enum TipoItemEnum {
  MANO_DE_OBRA = 'MANO_DE_OBRA',
  REPUESTO = 'REPUESTO',
}

export class CreateItemDto {
  @IsEnum(TipoItemEnum)
  tipo: TipoItemEnum;

  @IsString()
  @IsNotEmpty()
  descripcion: string;

  @IsNumber()
  @Min(0)
  precioUnitario: number;

  @IsNumber()
  @Min(0.1)
  cantidad: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  descuentoPorcentaje: number = 0;

  @IsNumber()
  @Min(0)
  impuestoPorcentaje: number = 21;
}

export class CreateMotivoDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  diagnostico: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateItemDto)
  items: CreateItemDto[];
}

export class CreateOrderDto {
  @IsString()
  @Matches(/^[A-Z0-9\s-]{6,10}$|^TRAM-[A-Z0-9]{6}$/, {
    message: 'Patente debe cumplir formato Mercosur, histórico o bandera Sin Patente',
  })
  patente: string;

  @IsString()
  @IsNotEmpty()
  clienteNombre: string;

  @IsString()
  @IsNotEmpty()
  clienteTelefono: string;

  @IsNumber()
  @Min(0)
  kilometraje: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMotivoDto)
  motivos: CreateMotivoDto[];
}

// backend/src/orders/dto/approve-quote.dto.ts
export class ApproveQuoteDto {
  @IsArray()
  @IsString({ each: true })
  motivosAprobadosIds: string[];

  @IsString()
  @IsNotEmpty()
  firmaBase64: string; // Data URL PNG de la firma digital

  @IsString()
  @IsNotEmpty()
  hashToken: string;
}
```

---

## 3. Componente Canvas de Firma Digital Táctil (`SignatureCanvasComponent`)

Componente Angular Standalone optimizado para pantallas táctiles de celulares en La Rioja:

```typescript
import { Component, ChangeDetectionStrategy, viewChild, ElementRef, output, AfterViewInit } from '@angular/core';

@Component({
  selector: 'app-signature-canvas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-3 w-full">
      <div class="relative w-full h-44 rounded-2xl bg-white border-2 border-dashed border-zinc-300 overflow-hidden shadow-inner touch-none">
        <canvas
          #canvasRef
          class="w-full h-full cursor-crosshair"
          (mousedown)="startDrawing($event)"
          (mousemove)="draw($event)"
          (mouseup)="stopDrawing()"
          (mouseleave)="stopDrawing()"
          (touchstart)="startTouch($event)"
          (touchmove)="touchDraw($event)"
          (touchend)="stopDrawing()"
        ></canvas>

        @if (!hasSignature()) {
          <div class="pointer-events-none absolute inset-0 flex items-center justify-center text-zinc-400 font-sans text-xs uppercase tracking-wider">
            ✍️ Firme aquí con su dedo
          </div>
        }
      </div>

      <div class="flex items-center justify-between">
        <button
          type="button"
          (click)="clearCanvas()"
          class="text-xs font-semibold text-muted hover:text-carbon uppercase tracking-wider px-3 py-1.5 rounded-lg border border-zinc-200"
        >
          Borrar Trazo
        </button>

        <span class="text-[11px] text-muted font-sans">
          Firma de conformidad vinculante
        </span>
      </div>
    </div>
  `,
})
export class SignatureCanvasComponent implements AfterViewInit {
  canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvasRef');
  hasSignature = signal(false);
  signatureChange = output<string | null>();

  private ctx: CanvasRenderingContext2D | null = null;
  private isDrawing = false;

  ngAfterViewInit() {
    const canvas = this.canvasRef().nativeElement;
    // Ajustar resolución interna al DPI del dispositivo
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * (window.devicePixelRatio || 1);
    canvas.height = rect.height * (window.devicePixelRatio || 1);
    this.ctx = canvas.getContext('2d');
    if (this.ctx) {
      this.ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
      this.ctx.lineWidth = 2.5;
      this.ctx.lineCap = 'round';
      this.ctx.strokeStyle = '#111315';
    }
  }

  startDrawing(e: MouseEvent) {
    this.isDrawing = true;
    this.ctx?.beginPath();
    this.ctx?.moveTo(e.offsetX, e.offsetY);
  }

  draw(e: MouseEvent) {
    if (!this.isDrawing || !this.ctx) return;
    this.ctx.lineTo(e.offsetX, e.offsetY);
    this.ctx.stroke();
    this.hasSignature.set(true);
    this.emitSignature();
  }

  startTouch(e: TouchEvent) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = this.canvasRef().nativeElement.getBoundingClientRect();
    this.isDrawing = true;
    this.ctx?.beginPath();
    this.ctx?.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  touchDraw(e: TouchEvent) {
    e.preventDefault();
    if (!this.isDrawing || !this.ctx) return;
    const touch = e.touches[0];
    const rect = this.canvasRef().nativeElement.getBoundingClientRect();
    this.ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    this.ctx.stroke();
    this.hasSignature.set(true);
    this.emitSignature();
  }

  stopDrawing() {
    this.isDrawing = false;
  }

  clearCanvas() {
    const canvas = this.canvasRef().nativeElement;
    this.ctx?.clearRect(0, 0, canvas.width, canvas.height);
    this.hasSignature.set(false);
    this.signatureChange.emit(null);
  }

  private emitSignature() {
    const canvas = this.canvasRef().nativeElement;
    const dataUrl = canvas.toDataURL('image/png');
    this.signatureChange.emit(dataUrl);
  }
}
```
