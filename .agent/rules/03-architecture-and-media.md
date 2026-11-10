# Arquitectura Técnica, Multimedia y Redes Móviles
**Proyecto:** Mecanica-Maxi (Mecánica Gordillo)  
**Versión:** 1.0.0  
**Enfoque:** Alta Resiliencia en Redes Móviles 3G/4G, Optimización de Ancho de Banda y Despliegue en Railway  

---

## 1. Topología del Sistema y Stack Tecnológico

```
+---------------------------------------------------------------------------------+
| CLIENTE / TALLER (PWA Mobile-First)                                             |
| Angular 17+ (Zoneless, Signals, OnPush) + Tailwind CSS + PWA Service Worker     |
+----------------------------------------+----------------------------------------+
                                         | HTTPS / REST / WebP (<200KB)
                                         v
+---------------------------------------------------------------------------------+
| BACKEND API (Railway Platform)                                                  |
| NestJS + TypeScript + DTOs (class-validator) + Prisma/TypeORM                   |
+-------------------+------------------------------------+------------------------+
                    |                                    |
                    v                                    v
+-----------------------------------+    +----------------------------------------+
| BASE DE DATOS (PostgreSQL)        |    | ALMACENAMIENTO MULTIMEDIA (Cloudinary)  |
| Docker en Local / Railway en Prod |    | Evidencias de Recepción y Firmas       |
+-----------------------------------+    +----------------------------------------+
```

### Componentes de Infraestructura:
1. **Frontend (PWA):**
   - Angular 17+ con detección de cambios Zoneless (`provideZonelessChangeDetection`).
   - Gestión de estado basada en Signals y Signal Stores.
   - PWA (`@angular/pwa`) con Service Worker para funcionamiento offline o con baja señal en el taller.
   - Gestor de paquetes unificado: `pnpm`.
2. **Backend (NestJS API REST):**
   - Arquitectura en capas limpia: Controllers -> Services -> Repositories/Prisma.
   - Validación estricta con `ValidationPipe({ whitelist: true, transform: true })`.
   - Documentación Swagger / OpenAPI para contratos de integración.
3. **Persistencia (PostgreSQL):**
   - Entorno de desarrollo local orquestado con `docker-compose.yml`.
   - Despliegue productivo en Railway con pool de conexiones y migraciones automáticas.
4. **Servicio Multimedia (Cloudinary):**
   - Bucket para evidencias fotográficas de recepción de autos y motos.
   - Bucket para firmas digitales vectoriales y en mapa de bits.

---

## 2. Estrategia de Compresión Multimedia en el Cliente (Mobile-First)

En talleres de La Rioja, las conexiones móviles suelen presentar alta latencia o pérdida de paquetes al subir imágenes en alta resolución directamente desde cámaras de 48MP o 108MP de smartphones modernos.

### Regla de Oro: PROHIBIDO Subir Imágenes RAW Directas
Toda fotografía capturada mediante la cámara del celular debe ser procesada y reducida localmente en el navegador del dispositivo antes de realizar cualquier llamada de red.

### Pipeline de Compresión con Canvas WebP:
1. **Captura Directa de Hardware:**
   - Input HTML5 nativo: `<input type="file" accept="image/*" capture="environment">`.
2. **Escalado Proporcional en Memoria:**
   - Carga de la imagen en un elemento `ImageBitmap` u objeto `HTMLImageElement`.
   - Cálculo del lado mayor: Si `width > 1280` o `height > 1280`, redimensionar preservando el aspecto original hasta que la dimensión máxima sea **1280 píxeles**.
3. **Conversión y Compresión a Formato WebP:**
   - Dibujo en `<canvas>` o `OffscreenCanvas`.
   - Exportación con `canvas.toBlob(callback, 'image/webp', 0.78)`.
   - **Límite de Peso Objetivo:** El archivo resultante **debe pesar menos de 200 KB** (típicamente entre 70 KB y 150 KB, comparado con los 8 MB a 15 MB de una foto original).
4. **Subida Segura a Cloudinary:**
   - El cliente solicita un ticket de subida firmado al backend NestJS o utiliza un *upload preset* seguro con transformación automática.
   - Las URLs seguras de Cloudinary (`secure_url`) se asocian a la orden de servicio en la base de datos PostgreSQL.

---

## 3. Especificación del Canvas de Firma Digital Táctil

Para la aprobación remota del cliente desde su teléfono:
1. **Captura Vectorial y Raster:**
   - El componente de firma escucha eventos táctiles (`touchstart`, `touchmove`, `touchend`) y eventos de puntero (`pointerdown`, `pointermove`, `pointerup`).
   - Aplica suavizado de curva Bézier para que el trazo del dedo sea fluido y natural.
2. **Exportación y Almacenamiento:**
   - Se exporta a PNG transparente optimizado o SVG vectorial de bajo peso (< 25 KB).
   - Se guarda en Cloudinary en una carpeta aislada `/firmas/ordenes/`.
3. **Registro de Auditoría y Validez Legal:**
   - Al registrar la firma en PostgreSQL, se almacena en la tabla de órdenes:
     - `firma_url`: URL de Cloudinary.
     - `firma_fecha_hora`: Timestamp ISO 8601 con zona horaria local (`America/Argentina/La_Rioja`).
     - `firma_ip_origen`: IP del cliente al momento de presionar el botón de confirmación.
     - `firma_user_agent`: Navegador y sistema operativo del smartphone del cliente.
     - `motivos_aprobados_snapshot`: Snapshot inmutable en formato JSON con la lista exacta de motivos e importes que el cliente aprobó en ese instante.
