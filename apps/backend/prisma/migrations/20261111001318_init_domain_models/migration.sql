-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'MECANICO');

-- CreateEnum
CREATE TYPE "TipoVehiculo" AS ENUM ('AUTO', 'MOTO', 'CAMIONETA', 'UTILITARIO');

-- CreateEnum
CREATE TYPE "EstadoOrden" AS ENUM ('EN_TALLER', 'COTIZADO', 'APROBADO', 'EN_REPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "EstadoMotivo" AS ENUM ('PENDIENTE', 'APROBADO', 'RECHAZADO');

-- CreateEnum
CREATE TYPE "TipoItem" AS ENUM ('MANO_DE_OBRA', 'REPUESTO');

-- CreateEnum
CREATE TYPE "TipoEvidencia" AS ENUM ('INGRESO', 'DIAGNOSTICO', 'REPUESTO_DANIADO', 'REPUESTO_NUEVO', 'ENTREGA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL DEFAULT 'MECANICO',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "email" TEXT,
    "localidad" TEXT NOT NULL DEFAULT 'La Rioja',
    "direccion" TEXT,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehiculos" (
    "id" TEXT NOT NULL,
    "patente" TEXT NOT NULL,
    "sinPatenteEnTramite" BOOLEAN NOT NULL DEFAULT false,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "tipo" "TipoVehiculo" NOT NULL DEFAULT 'AUTO',
    "combustible" TEXT,
    "vin" TEXT,
    "color" TEXT,
    "kilometrajeActual" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehiculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehiculo_titulares" (
    "id" TEXT NOT NULL,
    "vehiculoId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "desdeFecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hastaFecha" TIMESTAMP(3),
    "esActual" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "vehiculo_titulares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "secuencias_diarias_orden" (
    "id" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "secuencias_diarias_orden_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordenes_servicio" (
    "id" TEXT NOT NULL,
    "codigoOrden" TEXT NOT NULL,
    "vehiculoId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "usuarioId" TEXT,
    "estado" "EstadoOrden" NOT NULL DEFAULT 'EN_TALLER',
    "kilometrajeIngreso" INTEGER NOT NULL,
    "nivelCombustible" TEXT,
    "fechaIngreso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaEstimadaEntrega" TIMESTAMP(3),
    "fechaEntregaReal" TIMESTAMP(3),
    "totalCotizado" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalAprobado" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "hashToken" TEXT NOT NULL,
    "observacionesRecepcion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ordenes_servicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motivos_ingreso" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "diagnostico" TEXT NOT NULL,
    "estado" "EstadoMotivo" NOT NULL DEFAULT 'PENDIENTE',
    "ordenVisual" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motivos_ingreso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "items_presupuesto" (
    "id" TEXT NOT NULL,
    "motivoId" TEXT NOT NULL,
    "tipo" "TipoItem" NOT NULL DEFAULT 'REPUESTO',
    "descripcion" TEXT NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,
    "cantidad" DECIMAL(8,2) NOT NULL DEFAULT 1,
    "descuentoPorcentaje" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "baseImponible" DECIMAL(12,2) NOT NULL,
    "impuestoPorcentaje" DECIMAL(5,2) NOT NULL DEFAULT 21,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "items_presupuesto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidencias_fotos" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "tipo" "TipoEvidencia" NOT NULL DEFAULT 'INGRESO',
    "descripcion" TEXT,
    "pesoBytes" INTEGER,
    "anchoPx" INTEGER,
    "altoPx" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidencias_fotos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "firmas_clientes" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "firmaUrl" TEXT NOT NULL,
    "fechaHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipOrigen" TEXT,
    "userAgent" TEXT,
    "motivosAprobadosSnapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "firmas_clientes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "clientes_telefono_idx" ON "clientes"("telefono");

-- CreateIndex
CREATE INDEX "clientes_nombre_idx" ON "clientes"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "vehiculos_patente_key" ON "vehiculos"("patente");

-- CreateIndex
CREATE INDEX "vehiculos_patente_idx" ON "vehiculos"("patente");

-- CreateIndex
CREATE INDEX "vehiculo_titulares_vehiculoId_esActual_idx" ON "vehiculo_titulares"("vehiculoId", "esActual");

-- CreateIndex
CREATE INDEX "vehiculo_titulares_clienteId_idx" ON "vehiculo_titulares"("clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "secuencias_diarias_orden_fecha_key" ON "secuencias_diarias_orden"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "ordenes_servicio_codigoOrden_key" ON "ordenes_servicio"("codigoOrden");

-- CreateIndex
CREATE UNIQUE INDEX "ordenes_servicio_hashToken_key" ON "ordenes_servicio"("hashToken");

-- CreateIndex
CREATE INDEX "ordenes_servicio_codigoOrden_idx" ON "ordenes_servicio"("codigoOrden");

-- CreateIndex
CREATE INDEX "ordenes_servicio_hashToken_idx" ON "ordenes_servicio"("hashToken");

-- CreateIndex
CREATE INDEX "ordenes_servicio_estado_idx" ON "ordenes_servicio"("estado");

-- CreateIndex
CREATE INDEX "ordenes_servicio_fechaIngreso_idx" ON "ordenes_servicio"("fechaIngreso");

-- CreateIndex
CREATE INDEX "motivos_ingreso_ordenId_idx" ON "motivos_ingreso"("ordenId");

-- CreateIndex
CREATE INDEX "items_presupuesto_motivoId_idx" ON "items_presupuesto"("motivoId");

-- CreateIndex
CREATE INDEX "evidencias_fotos_ordenId_idx" ON "evidencias_fotos"("ordenId");

-- CreateIndex
CREATE UNIQUE INDEX "firmas_clientes_ordenId_key" ON "firmas_clientes"("ordenId");

-- AddForeignKey
ALTER TABLE "vehiculo_titulares" ADD CONSTRAINT "vehiculo_titulares_vehiculoId_fkey" FOREIGN KEY ("vehiculoId") REFERENCES "vehiculos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehiculo_titulares" ADD CONSTRAINT "vehiculo_titulares_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordenes_servicio" ADD CONSTRAINT "ordenes_servicio_vehiculoId_fkey" FOREIGN KEY ("vehiculoId") REFERENCES "vehiculos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordenes_servicio" ADD CONSTRAINT "ordenes_servicio_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordenes_servicio" ADD CONSTRAINT "ordenes_servicio_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motivos_ingreso" ADD CONSTRAINT "motivos_ingreso_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "ordenes_servicio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items_presupuesto" ADD CONSTRAINT "items_presupuesto_motivoId_fkey" FOREIGN KEY ("motivoId") REFERENCES "motivos_ingreso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencias_fotos" ADD CONSTRAINT "evidencias_fotos_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "ordenes_servicio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "firmas_clientes" ADD CONSTRAINT "firmas_clientes_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "ordenes_servicio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
