# Guía de Despliegue — Mecánica Gordillo (`Mecanica-Maxi`)

## Opción 1: Demo gratuita para el cliente (\$0/mes)
Stack: **Neon.tech (PostgreSQL)** + **Render Free (Backend)** + **Vercel (Frontend PWA)**.

1. **Base de datos en Neon.tech (Gratis, sin vencimiento a 30 días):**
   - Creá un proyecto PostgreSQL en Neon y copiá el `DATABASE_URL` (con `?sslmode=require`).
2. **Backend en Render.com:**
   - Nuevo **Web Service** conectado al repositorio GitHub (o Blueprint usando `render.yaml`).
   - **Runtime:** Docker (`Dockerfile Path: apps/backend/Dockerfile`, `Docker Context: .`).
   - **Health Check Path:** `/api/health`.
   - Cargar las variables de `apps/backend/.env.example` (`DATABASE_URL`, `JWT_SECRET`, `CLOUDINARY_*`, `FRONTEND_URL`).
   - Al arrancar el contenedor ejecuta automáticamente `npx prisma migrate deploy && node dist/src/main`.
   - Para cargar el usuario administrador inicial por única vez desde tu PC apuntando a Neon:
     ```powershell
     $env:DATABASE_URL="postgresql://..."
     pnpm --filter backend prisma:seed
     ```
3. **Frontend PWA en Vercel:**
   - Importar el repositorio con **Root Directory:** `apps/frontend`.
   - En `apps/frontend/vercel.json`, reemplazar `REEMPLAZAR-CON-TU-BACKEND.onrender.com` por la URL real de Render.
   - Deploy: Vercel detecta `vercel.json`, compila con `pnpm run build` y sirve `dist/frontend/browser` con proxy `/api/*` al backend (mismo dominio, sin problemas de CORS).
   - Actualizar `FRONTEND_URL` en Render con la URL final `https://....vercel.app`.

---

## Opción 2: Producción sin cold starts (~\$5/mes)
Stack: **Railway Hobby (Backend + PostgreSQL)** + **Vercel (Frontend PWA)**.

1. En **Railway**, crear un proyecto con servicio **PostgreSQL** + servicio desde GitHub usando `apps/backend/Dockerfile` (`Root Directory: .`).
2. Vincular `DATABASE_URL` al Postgres de Railway y completar las variables de `apps/backend/.env.example`.
3. Actualizar `apps/frontend/vercel.json` con la URL pública de Railway y redesplegar en Vercel.

---

## Verificación PWA y Web Push (VAPID) post-deploy
1. Generar un par de claves VAPID una única vez (localmente):
   ```powershell
   npx web-push generate-vapid-keys
   ```
   Cargar `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` (`mailto:maxi@mecanicagordillo.com`, nunca `localhost`) en Render/Railway.
2. Abrir la URL `https://...vercel.app/` desde Chrome Android o Safari iOS.
3. En **Chrome Android**: los clientes pueden activar notificaciones Web Push directamente desde el panel *Novedades*; el equipo puede instalar la App desde la barra superior de `/admin`.
4. En **Safari iOS (16.4+)**: Compartir → *Agregar a pantalla de inicio* (toma `apple-touch-icon-180x180.png` y título `Mecánica Gordillo`) para habilitar notificaciones Push. Al abrir el ícono instalado (`/?source=pwa`), clientes entran a `/` y el equipo logueado entra directo a `/admin/taller`.
