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
  private readonly MAX_DIMENSION = 1280;
  private readonly WEBP_QUALITY = 0.80;

  /**
   * Comprime una foto tomada desde el celular del taller a WebP (< 200KB)
   * antes de transmitirla por la red móvil.
   */
  async compressImage(file: File): Promise<CompressedImageResult> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        let { width, height } = img;

        if (width > height && width > this.MAX_DIMENSION) {
          height = Math.round((height * this.MAX_DIMENSION) / width);
          width = this.MAX_DIMENSION;
        } else if (height > this.MAX_DIMENSION) {
          width = Math.round((width * this.MAX_DIMENSION) / height);
          height = this.MAX_DIMENSION;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo inicializar el contexto 2D del canvas'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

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
