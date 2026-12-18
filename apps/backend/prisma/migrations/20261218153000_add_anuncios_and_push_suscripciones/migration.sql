-- CreateEnum
CREATE TYPE "EstadoAnuncio" AS ENUM ('BORRADOR', 'PUBLICADO', 'ARCHIVADO');

-- CreateEnum
CREATE TYPE "TipoAnuncio" AS ENUM ('PROMO', 'AVISO', 'HORARIO');

-- CreateEnum
CREATE TYPE "CtaAnuncio" AS ENUM ('NINGUNO', 'PEDIR_TURNO', 'WHATSAPP');

-- CreateTable
CREATE TABLE "anuncios" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensaje" TEXT NOT NULL,
    "tipo" "TipoAnuncio" NOT NULL DEFAULT 'AVISO',
    "estado" "EstadoAnuncio" NOT NULL DEFAULT 'BORRADOR',
    "destacadoBanner" BOOLEAN NOT NULL DEFAULT false,
    "ctaTipo" "CtaAnuncio" NOT NULL DEFAULT 'NINGUNO',
    "ctaTexto" TEXT,
    "vigenteHasta" TIMESTAMP(3),
    "creadoPorId" TEXT,
    "publicadoPorId" TEXT,
    "publicadoAt" TIMESTAMP(3),
    "pushEnProgreso" BOOLEAN NOT NULL DEFAULT false,
    "pushEnviadoAt" TIMESTAMP(3),
    "pushEnviados" INTEGER NOT NULL DEFAULT 0,
    "pushFallidos" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "anuncios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "push_suscripciones" (
    "id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "lastSuccessAt" TIMESTAMP(3),
    "lastErrorAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_suscripciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "anuncios_estado_vigenteHasta_idx" ON "anuncios"("estado", "vigenteHasta");

-- CreateIndex
CREATE INDEX "anuncios_estado_destacadoBanner_idx" ON "anuncios"("estado", "destacadoBanner");

-- CreateIndex
CREATE INDEX "anuncios_createdAt_idx" ON "anuncios"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "push_suscripciones_endpoint_key" ON "push_suscripciones"("endpoint");

-- CreateIndex
CREATE INDEX "push_suscripciones_activa_idx" ON "push_suscripciones"("activa");

-- AddForeignKey
ALTER TABLE "anuncios" ADD CONSTRAINT "anuncios_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "anuncios" ADD CONSTRAINT "anuncios_publicadoPorId_fkey" FOREIGN KEY ("publicadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
