-- CreateEnum
CREATE TYPE "CategoriaTrabajo" AS ENUM ('MECANICA_GENERAL', 'SERVICE_ACEITE', 'FRENOS', 'TREN_DELANTERO', 'EMBRAGUE_CAJA', 'DIAGNOSTICO', 'ELECTRICIDAD', 'DISTRIBUCION', 'OTROS');

-- CreateEnum
CREATE TYPE "EtapaFotoTrabajo" AS ENUM ('ANTES', 'PROCESO', 'DESPUES');

-- CreateTable
CREATE TABLE "trabajos_realizados" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "vehiculo" TEXT,
    "categoria" "CategoriaTrabajo" NOT NULL DEFAULT 'MECANICA_GENERAL',
    "publicado" BOOLEAN NOT NULL DEFAULT true,
    "destacado" BOOLEAN NOT NULL DEFAULT false,
    "ordenId" TEXT,
    "creadoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trabajos_realizados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trabajos_fotos" (
    "id" TEXT NOT NULL,
    "trabajoId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "evidenciaFotoId" TEXT,
    "etiqueta" "EtapaFotoTrabajo",
    "esPortada" BOOLEAN NOT NULL DEFAULT false,
    "ordenVisual" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trabajos_fotos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trabajos_realizados_publicado_destacado_createdAt_idx" ON "trabajos_realizados"("publicado", "destacado", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "trabajos_realizados_categoria_publicado_idx" ON "trabajos_realizados"("categoria", "publicado");

-- CreateIndex
CREATE INDEX "trabajos_realizados_ordenId_idx" ON "trabajos_realizados"("ordenId");

-- CreateIndex
CREATE INDEX "trabajos_fotos_trabajoId_ordenVisual_idx" ON "trabajos_fotos"("trabajoId", "ordenVisual");

-- CreateIndex
CREATE INDEX "trabajos_fotos_evidenciaFotoId_idx" ON "trabajos_fotos"("evidenciaFotoId");

-- AddForeignKey
ALTER TABLE "trabajos_realizados" ADD CONSTRAINT "trabajos_realizados_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "ordenes_servicio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trabajos_realizados" ADD CONSTRAINT "trabajos_realizados_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trabajos_fotos" ADD CONSTRAINT "trabajos_fotos_trabajoId_fkey" FOREIGN KEY ("trabajoId") REFERENCES "trabajos_realizados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trabajos_fotos" ADD CONSTRAINT "trabajos_fotos_evidenciaFotoId_fkey" FOREIGN KEY ("evidenciaFotoId") REFERENCES "evidencias_fotos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
