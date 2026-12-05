-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('EFECTIVO', 'TRANSFERENCIA', 'TARJETA_DEBITO', 'TARJETA_CREDITO', 'MERCADO_PAGO', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoTurno" AS ENUM ('PENDIENTE', 'CONFIRMADO', 'INGRESADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "pagos_orden" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "metodo" "MetodoPago" NOT NULL DEFAULT 'EFECTIVO',
    "esSena" BOOLEAN NOT NULL DEFAULT false,
    "nota" TEXT,
    "fechaPago" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "registradoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagos_orden_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "turnos" (
    "id" TEXT NOT NULL,
    "patente" TEXT,
    "marcaModelo" TEXT,
    "clienteNombre" TEXT NOT NULL,
    "clienteTelefono" TEXT NOT NULL,
    "motivoConsulta" TEXT NOT NULL,
    "fechaTurno" TIMESTAMP(3) NOT NULL,
    "franjaHoraria" TEXT NOT NULL DEFAULT 'MAÑANA',
    "estado" "EstadoTurno" NOT NULL DEFAULT 'PENDIENTE',
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "turnos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalogo_servicios" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "tipo" "TipoItem" NOT NULL DEFAULT 'MANO_DE_OBRA',
    "descripcion" TEXT NOT NULL,
    "precioBase" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catalogo_servicios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pagos_orden_ordenId_idx" ON "pagos_orden"("ordenId");

-- CreateIndex
CREATE INDEX "pagos_orden_fechaPago_idx" ON "pagos_orden"("fechaPago");

-- CreateIndex
CREATE INDEX "turnos_fechaTurno_idx" ON "turnos"("fechaTurno");

-- CreateIndex
CREATE INDEX "turnos_estado_idx" ON "turnos"("estado");

-- CreateIndex
CREATE INDEX "catalogo_servicios_activo_idx" ON "catalogo_servicios"("activo");

-- AddForeignKey
ALTER TABLE "pagos_orden" ADD CONSTRAINT "pagos_orden_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "ordenes_servicio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
