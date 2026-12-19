import { EstadoOrden, MotivoIngreso, EvidenciaFoto, TipoItem, TipoVehiculo } from './order.model';

export type MetodoPago =
  | 'EFECTIVO'
  | 'TRANSFERENCIA'
  | 'TARJETA_DEBITO'
  | 'TARJETA_CREDITO'
  | 'MERCADO_PAGO'
  | 'OTRO';

export function metodoPagoLabel(metodo: MetodoPago): string {
  switch (metodo) {
    case 'EFECTIVO':
      return 'Efectivo';
    case 'TRANSFERENCIA':
      return 'Transferencia';
    case 'MERCADO_PAGO':
      return 'Mercado Pago';
    case 'TARJETA_DEBITO':
      return 'Tarjeta débito';
    case 'TARJETA_CREDITO':
      return 'Tarjeta crédito';
    case 'OTRO':
    default:
      return 'Otro';
  }
}

export interface AddAdditionalMotivoItemPayload {
  tipo: TipoItem;
  descripcion: string;
  precioUnitario: number;
  cantidad: number;
  descuentoPorcentaje?: number;
  impuestoPorcentaje?: number;
}

export interface AddAdditionalMotivoPayload {
  titulo: string;
  diagnostico?: string;
  items: AddAdditionalMotivoItemPayload[];
}

export interface MetodoPagoBreakdownItem {
  metodo: MetodoPago;
  total: number;
  cantidad: number;
}

export type EstadoTurno = 'PENDIENTE' | 'CONFIRMADO' | 'INGRESADO' | 'CANCELADO';

export interface OrderPayment {
  id: string;
  ordenId: string;
  monto: number | string;
  metodo: MetodoPago;
  esSena: boolean;
  nota?: string | null;
  fechaPago: string;
}

export interface MechanicOption {
  id: string;
  nombre: string;
  rol: 'ADMIN' | 'MECANICO';
}

export interface TeamUser extends MechanicOption {
  email: string;
  activo: boolean;
  createdAt: string;
}

export interface ClientSummary {
  id: string;
  nombre: string;
  telefono: string;
  email?: string | null;
  localidad?: string | null;
  direccion?: string | null;
  notas?: string | null;
}

export interface VehicleSummary {
  id: string;
  patente: string;
  sinPatenteEnTramite?: boolean;
  marca: string;
  modelo: string;
  anio: number;
  tipo: TipoVehiculo;
  kilometrajeActual?: number;
}

export interface OrderCard {
  id: string;
  codigoOrden: string;
  hashToken: string;
  vehiculoId: string;
  clienteId: string;
  usuarioId?: string | null;
  estado: EstadoOrden;
  kilometrajeIngreso: number;
  nivelCombustible?: string | null;
  fechaIngreso: string;
  fechaEstimadaEntrega?: string | null;
  fechaEntregaReal?: string | null;
  totalCotizado: number | string;
  totalAprobado: number | string;
  observacionesRecepcion?: string | null;
  createdAt?: string;
  updatedAt?: string;
  vehiculo?: VehicleSummary;
  cliente?: ClientSummary;
  mecanico?: MechanicOption | null;
  motivos?: MotivoIngreso[];
  evidencias?: EvidenciaFoto[];
  firma?: {
    id?: string;
    fechaHora: string;
    firmaUrl: string;
    ipOrigen?: string | null;
  } | null;
  pagos?: OrderPayment[];
}

export interface PagedOrdersResponse {
  items: OrderCard[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RecentActivityItem {
  id: string;
  ordenId: string;
  fechaHora: string;
  codigoOrden: string;
  patente: string;
  vehiculo: string;
  clienteNombre: string;
  totalAprobado: number;
}

export interface FicheroVehiculoItem {
  id: string;
  patente: string;
  marcaModelo: string;
  marca?: string;
  modelo?: string;
  anio: number;
  tipo: TipoVehiculo;
  kilometrajeActual: number;
  titularActual: ClientSummary | null;
  cantidadOrdenes: number;
}

export interface FicheroClienteItem {
  id: string;
  nombre: string;
  telefono: string;
  email?: string | null;
  localidad?: string | null;
  vehiculosActivos?: string[];
}

export interface FicheroSearchResponse {
  vehiculos: FicheroVehiculoItem[];
  clientes: FicheroClienteItem[];
}

export interface VehicleFichaDetail extends VehicleSummary {
  titularActual?: ClientSummary | null;
  titulares?: Array<{ esActual: boolean; cliente: ClientSummary }>;
  ordenes?: Array<{
    id: string;
    codigoOrden: string;
    estado: EstadoOrden;
    fechaIngreso: string;
    fechaEntregaReal?: string | null;
    kilometrajeIngreso: number;
    totalCotizado: number;
    totalAprobado: number;
    totalCobrado?: number;
    pagos?: Array<{ monto: number | string }>;
    hashToken: string;
  }>;
}

export interface TurnoItem {
  id: string;
  patente?: string | null;
  marcaModelo?: string | null;
  clienteNombre: string;
  clienteTelefono: string;
  motivoConsulta: string;
  fechaTurno: string;
  franjaHoraria: string;
  estado: EstadoTurno;
  notas?: string | null;
  createdAt: string;
}

export interface CatalogoServicioItem {
  id: string;
  titulo: string;
  tipo: TipoItem;
  descripcion: string;
  precioBase: number | string;
  activo: boolean;
}

export interface MonthlyStatsResponse {
  periodo: {
    anio: number;
    mes: number;
    desde: string;
    hasta: string;
  };
  resumen: {
    totalIngresados: number;
    enTaller: number;
    entregados: number;
    montoCotizadoTotal: number;
    montoAprobadoTotal: number;
    totalCobradoMes: number;
    cantidadCobrosMes?: number;
    totalSenasMes?: number;
    saldoPendienteMes?: number;
    ticketPromedioAprobado: number;
    tasaAprobacionPorcentaje: number;
    tiempoPromedioEstadiaHoras: number;
  };
  desglosePorVehiculo: Record<TipoVehiculo, number>;
  desglosePorEstado: Record<EstadoOrden, number>;
  desglosePorTipoItem: {
    manoDeObraAprobada: number;
    repuestosAprobados: number;
  };
  comparativaMesAnterior: {
    totalIngresadosDeltaPct: number | null;
    montoAprobadoDeltaPct: number | null;
    totalCobradoDeltaPct?: number | null;
  };
  cobrosPorMetodo?: MetodoPagoBreakdownItem[];
  tendencia6Meses: Array<{
    anio: number;
    mes: number;
    label: string;
    ingresados: number;
    montoAprobado: number;
    totalCobrado?: number;
  }>;
}
