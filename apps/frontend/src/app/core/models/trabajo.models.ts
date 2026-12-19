import { TipoEvidencia } from '../services/media.service';

export type CategoriaTrabajo =
  | 'MECANICA_GENERAL'
  | 'SERVICE_ACEITE'
  | 'FRENOS'
  | 'TREN_DELANTERO'
  | 'EMBRAGUE_CAJA'
  | 'DIAGNOSTICO'
  | 'ELECTRICIDAD'
  | 'DISTRIBUCION'
  | 'OTROS';

export type EtapaFotoTrabajo = 'ANTES' | 'PROCESO' | 'DESPUES';

export interface CategoriaTrabajoOption {
  value: CategoriaTrabajo;
  label: string;
  icon: string;
}

export const CATEGORIA_TRABAJO_OPTIONS: ReadonlyArray<CategoriaTrabajoOption> = [
  { value: 'MECANICA_GENERAL', label: 'Mecánica general', icon: 'bx-wrench' },
  { value: 'SERVICE_ACEITE', label: 'Service y aceite', icon: 'bx-droplet' },
  { value: 'FRENOS', label: 'Frenos', icon: 'bx-stop-circle' },
  { value: 'TREN_DELANTERO', label: 'Tren delantero', icon: 'bx-car' },
  { value: 'EMBRAGUE_CAJA', label: 'Embrague y caja', icon: 'bx-cog' },
  { value: 'DIAGNOSTICO', label: 'Diagnóstico', icon: 'bx-chip' },
  { value: 'ELECTRICIDAD', label: 'Electricidad', icon: 'bx-bolt-circle' },
  { value: 'DISTRIBUCION', label: 'Distribución', icon: 'bx-revision' },
  { value: 'OTROS', label: 'Otros', icon: 'bx-grid-alt' },
];

export const ETAPA_FOTO_OPTIONS: ReadonlyArray<{ value: EtapaFotoTrabajo; label: string }> = [
  { value: 'ANTES', label: 'Antes' },
  { value: 'PROCESO', label: 'Proceso' },
  { value: 'DESPUES', label: 'Después' },
];

export const MAX_FOTOS_POR_TRABAJO = 6;

export interface TrabajoFotoPublica {
  id: string;
  url: string;
  etiqueta?: EtapaFotoTrabajo | null;
  esPortada: boolean;
  ordenVisual: number;
}

export interface TrabajoFotoAdmin extends TrabajoFotoPublica {
  publicId?: string | null;
  evidenciaFotoId?: string | null;
  createdAt: string;
}

export interface TrabajoPublico {
  id: string;
  titulo: string;
  descripcion?: string | null;
  vehiculo?: string | null;
  categoria: CategoriaTrabajo;
  destacado: boolean;
  createdAt: string;
  fotos: TrabajoFotoPublica[];
}

export interface TrabajoAdmin {
  id: string;
  titulo: string;
  descripcion?: string | null;
  vehiculo?: string | null;
  categoria: CategoriaTrabajo;
  publicado: boolean;
  destacado: boolean;
  ordenId?: string | null;
  creadoPorId?: string | null;
  createdAt: string;
  updatedAt: string;
  orden?: {
    id: string;
    codigoOrden: string;
  } | null;
  creadoPor?: {
    id: string;
    nombre: string;
  } | null;
  fotos: TrabajoFotoAdmin[];
}

export interface PagedTrabajosPublicResponse {
  items: TrabajoPublico[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateTrabajoEvidenciaInput {
  evidenciaFotoId: string;
  etiqueta?: EtapaFotoTrabajo | null;
  esPortada?: boolean;
}

export interface CreateTrabajoPayload {
  titulo: string;
  descripcion?: string;
  vehiculo?: string;
  categoria?: CategoriaTrabajo;
  publicado?: boolean;
  destacado?: boolean;
  ordenId?: string;
  evidencias?: CreateTrabajoEvidenciaInput[];
}

export interface UpdateTrabajoFotoItem {
  id: string;
  etiqueta?: EtapaFotoTrabajo | null;
  esPortada?: boolean;
  ordenVisual?: number;
}

export interface UpdateTrabajoPayload {
  titulo?: string;
  descripcion?: string | null;
  vehiculo?: string | null;
  categoria?: CategoriaTrabajo;
  publicado?: boolean;
  destacado?: boolean;
  fotos?: UpdateTrabajoFotoItem[];
}

export function categoriaTrabajoLabel(categoria: CategoriaTrabajo): string {
  return (
    CATEGORIA_TRABAJO_OPTIONS.find((opt) => opt.value === categoria)?.label ??
    'Mecánica general'
  );
}

export function etapaFotoLabel(etiqueta?: EtapaFotoTrabajo | null): string {
  switch (etiqueta) {
    case 'ANTES':
      return 'Antes';
    case 'PROCESO':
      return 'Proceso';
    case 'DESPUES':
      return 'Después';
    default:
      return '';
  }
}

export function etapaFotoBadgeClass(etiqueta?: EtapaFotoTrabajo | null): string {
  switch (etiqueta) {
    case 'ANTES':
      return 'bg-amber-500/90 text-white';
    case 'PROCESO':
      return 'bg-sky-600/90 text-white';
    case 'DESPUES':
      return 'bg-emerald-600/90 text-white';
    default:
      return 'bg-carbon/80 text-white';
  }
}

export function mapEvidenciaTipoToEtapa(tipo: TipoEvidencia | string): EtapaFotoTrabajo {
  switch (tipo) {
    case 'INGRESO':
    case 'REPUESTO_DANIADO':
      return 'ANTES';
    case 'ENTREGA':
      return 'DESPUES';
    case 'DIAGNOSTICO':
    case 'REPUESTO_NUEVO':
    default:
      return 'PROCESO';
  }
}

export function evidenciaTipoLabel(tipo?: TipoEvidencia | string | null): string {
  switch (tipo) {
    case 'INGRESO':
      return 'Ingreso';
    case 'DIAGNOSTICO':
      return 'Diagnóstico';
    case 'REPUESTO_DANIADO':
      return 'Repuesto dañado';
    case 'REPUESTO_NUEVO':
      return 'Repuesto nuevo';
    case 'ENTREGA':
      return 'Entrega';
    default:
      return 'Evidencia';
  }
}

export function evidenciaTipoBadgeClass(tipo?: TipoEvidencia | string | null): string {
  switch (tipo) {
    case 'INGRESO':
      return 'bg-zinc-900/80 text-white';
    case 'DIAGNOSTICO':
      return 'bg-sky-600/90 text-white';
    case 'REPUESTO_DANIADO':
      return 'bg-amber-600/90 text-white';
    case 'REPUESTO_NUEVO':
      return 'bg-indigo-600/90 text-white';
    case 'ENTREGA':
      return 'bg-emerald-600/90 text-white';
    default:
      return 'bg-zinc-900/80 text-white';
  }
}

export function cloudinaryThumbUrl(url: string, width = 640, height = 480): string {
  if (!url || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/w_${width},h_${height},c_fill,f_auto,q_auto/`);
}
