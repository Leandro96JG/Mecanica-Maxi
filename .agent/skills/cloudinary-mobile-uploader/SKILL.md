---
name: cloudinary-mobile-uploader
description: Servicio de captura móvil desde smartphone Android, compresión en cliente a WebP (< 200KB, max 1280px) mediante Canvas y subida eficiente a Cloudinary para evidencias de taller en Mecanica-Maxi.
---

# Cloudinary Mobile Uploader & In-Browser WebP Compressor

Esta skill proporciona los servicios y utilidades necesarios para capturar fotografías de inspección vehicular desde celulares Android en el taller de La Rioja, comprimirlas drásticamente en el navegador del dispositivo para no saturar las redes móviles 3G/4G y subirlas de forma segura a **Cloudinary**.

---

## 1. Servicio de Compresión en Navegador (`ImageCompressorService`)

Servicio Angular que procesa el archivo de imagen capturado antes de enviarlo por la red:

```typescript
import { Injectable } from '@angular/core';

export interface CompressedImageResult {
  blob: Blob;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  width: number;
  height: number;
  compressionRatio: string;
}

@Injectable({
  providedIn: 'root',
})
export class ImageCompressorService {
  private readonly MAX_DIMENSION = 1280; // Máximo ancho o alto
  private readonly WEBP_QUALITY = 0.78;  // Balance óptimo calidad/peso

  /**
   * Comprime una imagen tomada por la cámara a formato WebP con dimensión máxima de 1280px.
   */
  async compressImage(file: File): Promise<CompressedImageResult> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        let { width, height } = img;

        // Redimensionamiento proporcional
        if (width > height && width > this.MAX_DIMENSION) {
          height = Math.round((height * this.MAX_DIMENSION) / width);
          width = this.MAX_DIMENSION;
        } else if (height > this.MAX_DIMENSION) {
          width = Math.round((width * this.MAX_DIMENSION) / height);
          height = this.MAX_DIMENSION;
        }

        // Creación del canvas para renderizado off-DOM
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo inicializar el contexto 2D del canvas'));
          return;
        }

        // Suavizado bicúbico de alta calidad
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Conversión a WebP liviano
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Fallo la compresión a Blob WebP'));
              return;
            }

            const ratio = ((1 - blob.size / file.size) * 100).toFixed(1) + '%';

            resolve({
              blob,
              originalSizeBytes: file.size,
              compressedSizeBytes: blob.size,
              width,
              height,
              compressionRatio: ratio,
            });
          },
          'image/webp',
          this.WEBP_QUALITY
        );
      };

      img.onerror = (err) => {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      };

      img.src = objectUrl;
    });
  }
}
```

---

## 2. Componente Táctil de Captura Fotográfica (`CameraCaptureComponent`)

Componente Standalone que dispara la cámara trasera del celular del mecánico:

```typescript
import { Component, ChangeDetectionStrategy, inject, signal, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImageCompressorService } from './image-compressor.service';

@Component({
  selector: 'app-camera-capture',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center gap-3">
      <!-- Input de archivo oculto con captura directa de cámara trasera -->
      <input
        #fileInput
        type="file"
        accept="image/*"
        capture="environment"
        class="hidden"
        (change)="onFileSelected($event)"
      />

      <button
        type="button"
        [disabled]="isCompressing()"
        (click)="fileInput.click()"
        class="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-carbon hover:bg-carbon/90 text-white font-sans text-xs font-bold uppercase tracking-wider shadow-md transition-all active:scale-95 disabled:opacity-50"
      >
        <span class="text-volt">📷</span>
        <span>{{ isCompressing() ? 'Comprimiendo...' : 'Tomar Foto de Evidencia' }}</span>
      </button>

      @if (stats()) {
        <div class="text-[11px] font-mono text-muted text-center">
          Reducido: {{ stats()?.original }} ➔ {{ stats()?.compressed }} 
          <span class="text-emerald-600 font-bold">(-{{ stats()?.ratio }})</span>
        </div>
      }
    </div>
  `,
})
export class CameraCaptureComponent {
  private compressor = inject(ImageCompressorService);

  isCompressing = signal(false);
  stats = signal<{ original: string; compressed: string; ratio: string } | null>(null);
  photoCompressed = output<Blob>();

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.isCompressing.set(true);

    try {
      const result = await this.compressImage(file);
      this.stats.set({
        original: (result.originalSizeBytes / (1024 * 1024)).toFixed(2) + ' MB',
        compressed: (result.compressedSizeBytes / 1024).toFixed(0) + ' KB',
        ratio: result.compressionRatio,
      });
      this.photoCompressed.emit(result.blob);
    } catch (err) {
      console.error('Error al procesar la imagen:', err);
    } finally {
      this.isCompressing.set(false);
      input.value = ''; // Reset para permitir capturar la misma foto si se desea
    }
  }

  private async compressImage(file: File) {
    return this.compressor.compressImage(file);
  }
}
```

---

## 3. Subida a Cloudinary desde NestJS (`CloudinaryService`)

Módulo en el backend NestJS para subida segura utilizando la SDK de Cloudinary:

```typescript
// backend/src/media/cloudinary.service.ts
import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }

  /**
   * Sube un buffer de imagen WebP a Cloudinary en una carpeta específica de la orden.
   */
  async uploadBuffer(
    buffer: Buffer,
    folder: 'evidencias' | 'firmas',
    ordenCodigo: string
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `mecanica-gordillo/${ordenCodigo}/${folder}`,
          resource_type: 'image',
          format: folder === 'firmas' ? 'png' : 'webp',
          transformation: [
            { quality: 'auto:good' },
            { fetch_format: 'auto' },
          ],
        },
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error('Respuesta nula de Cloudinary'));
          resolve(result);
        }
      );

      uploadStream.end(buffer);
    });
  }
}
```
