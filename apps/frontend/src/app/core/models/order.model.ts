export type TipoItem = 'MANO_DE_OBRA' | 'REPUESTO';
export type EstadoMotivo = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
export type EstadoOrden = 'EN_TALLER' | 'COTIZADO' | 'APROBADO' | 'EN_REPARACION' | 'LISTO' | 'ENTREGADO' | 'CANCELADO';
export type TipoVehiculo = 'AUTO' | 'MOTO' | 'CAMIONETA' | 'UTILITARIO';

export interface PresupuestoItem {
  id: string;
  tipo: TipoItem;
  descripcion: string;
  precioUnitario: number;
  cantidad: number;
  descuentoPorcentaje: number;
  baseImponible: number;
  subtotal: number;
}

export interface MotivoIngreso {
  id: string;
  titulo: string;
  diagnostico: string;
  estado: EstadoMotivo;
  aprobado: boolean;
  subtotalMotivo: number;
  items: PresupuestoItem[];
}

export interface EvidenciaFoto {
  id: string;
  url: string;
  tipo: string;
  descripcion?: string;
}

export interface PublicOrderData {
  taller: {
    nombre: string;
    eslogan: string;
    localidad: string;
    telefonoWhatsApp: string;
    direccion: string;
  };
  orden: {
    id: string;
    codigoOrden: string;
    hashToken?: string;
    fechaIngreso: string;
    fechaEstimadaEntrega?: string | null;
    fechaEntregaReal?: string | null;
    estado: EstadoOrden;
    kilometraje: number;
    nivelCombustible?: string;
    observaciones?: string;
    totalCotizado: number;
    totalAprobado: number;
    estaAprobada: boolean;
  };
  vehiculo: {
    patente: string;
    marcaModelo: string;
    anio: number;
    tipo: TipoVehiculo;
  };
  cliente: {
    nombre: string;
    localidad: string;
  };
  motivos: MotivoIngreso[];
  evidencias: EvidenciaFoto[];
  firma: {
    fechaHora: string;
    firmaUrl: string;
    ipOrigen?: string;
  } | null;
}

export interface PublicVehicleTrackResponse {
  found: boolean;
  vehiculo?: {
    patente: string;
    marcaModelo: string;
    anio: number;
    tipo: TipoVehiculo;
  };
  orden?: {
    codigoOrden: string;
    estado: EstadoOrden;
    pasoActual: 1 | 2 | 3 | 4 | 5;
    etiquetaEstado: string;
    mensajeCliente: string;
    fechaIngreso: string;
    fechaEstimadaEntrega: string | null;
    fechaEntregaReal: string | null;
    ultimaActualizacion: string;
    requiereAprobacionCliente: boolean;
  };
}
