export type TipoAnuncio = 'PROMO' | 'AVISO' | 'HORARIO';
export type EstadoAnuncio = 'BORRADOR' | 'PUBLICADO' | 'ARCHIVADO';
export type CtaAnuncio = 'NINGUNO' | 'PEDIR_TURNO' | 'WHATSAPP';

export interface PublicAnuncio {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: TipoAnuncio;
  destacadoBanner: boolean;
  ctaTipo: CtaAnuncio;
  ctaTexto: string | null;
  vigenteHasta: string | null;
  publicadoAt: string | null;
}

export interface AnuncioAutorInfo {
  id: string;
  nombre: string;
  rol: 'ADMIN' | 'MECANICO';
}

export interface AdminAnuncio extends PublicAnuncio {
  estado: EstadoAnuncio;
  pushEnProgreso: boolean;
  pushEnviadoAt: string | null;
  pushEnviados: number;
  pushFallidos: number;
  createdAt: string;
  updatedAt: string;
  creadoPor: AnuncioAutorInfo | null;
  publicadoPor: AnuncioAutorInfo | null;
}

export interface AdminAnunciosResponse {
  items: AdminAnuncio[];
  pendingDraftsCount: number;
}

export interface CreateAnuncioPayload {
  titulo: string;
  mensaje: string;
  tipo: TipoAnuncio;
  destacadoBanner: boolean;
  ctaTipo: CtaAnuncio;
  ctaTexto?: string;
  vigenteHasta?: string;
}

export interface UpdateAnuncioPayload {
  titulo?: string;
  mensaje?: string;
  tipo?: TipoAnuncio;
  destacadoBanner?: boolean;
  ctaTipo?: CtaAnuncio;
  ctaTexto?: string | null;
  vigenteHasta?: string | null;
}

export interface PushPublicConfig {
  enabled: boolean;
  publicKey: string | null;
}

export interface PushStats {
  configured: boolean;
  activeSubscribers: number;
  totalSubscribers: number;
}

export interface PushBroadcastResult {
  anuncioId: string;
  enviados: number;
  fallidos: number;
  desactivados: number;
  totalDestinatarios: number;
  pushEnviadoAt: string;
}
