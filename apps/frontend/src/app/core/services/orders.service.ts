import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicOrderData, PublicVehicleTrackResponse, EstadoOrden } from '../models/order.model';
import {
  AddAdditionalMotivoPayload,
  MetodoPago,
  MonthlyStatsResponse,
  OrderCard,
  PagedOrdersResponse,
  RecentActivityItem,
} from '../models/workshop.models';

export interface ConfirmPublicOrderResponse {
  success: boolean;
  codigoOrden: string;
  estado: string;
  totalAprobado: number;
  totalCotizado: number;
  fechaFirma?: string;
  firmaUrl?: string;
  requiereRevision?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/orders`;

  trackPublicByPatente(patente: string): Observable<PublicVehicleTrackResponse> {
    const params = new HttpParams().set('patente', patente);
    return this.http.get<PublicVehicleTrackResponse>(`${this.apiUrl}/public/track`, { params });
  }

  getPublicOrder(hashToken: string): Observable<PublicOrderData> {
    return this.http.get<PublicOrderData>(`${this.apiUrl}/public/${hashToken}`);
  }

  confirmPublicOrder(
    hashToken: string,
    data: {
      decision: 'SI' | 'NO';
      motivosAprobadosIds: string[];
      firmaBase64: string;
    }
  ): Observable<ConfirmPublicOrderResponse> {
    return this.http.post<ConfirmPublicOrderResponse>(`${this.apiUrl}/public/${hashToken}/confirm`, data);
  }

  getOrders(estado?: EstadoOrden): Observable<OrderCard[]> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    return this.http.get<OrderCard[]>(this.apiUrl, { params });
  }

  getOrdersPaged(options: {
    estado?: EstadoOrden;
    q?: string;
    usuarioId?: string;
    page?: number;
    limit?: number;
  }): Observable<PagedOrdersResponse> {
    let params = new HttpParams().set('paged', 'true');
    if (options.estado) params = params.set('estado', options.estado);
    if (options.q?.trim()) params = params.set('q', options.q.trim());
    if (options.usuarioId) params = params.set('usuarioId', options.usuarioId);
    if (options.page) params = params.set('page', String(options.page));
    if (options.limit) params = params.set('limit', String(options.limit));
    return this.http.get<PagedOrdersResponse>(this.apiUrl, { params });
  }

  getOrderById(id: string): Observable<OrderCard> {
    return this.http.get<OrderCard>(`${this.apiUrl}/${id}`);
  }

  getRecentActivity(since?: string): Observable<RecentActivityItem[]> {
    let params = new HttpParams();
    if (since) params = params.set('since', since);
    return this.http.get<RecentActivityItem[]>(`${this.apiUrl}/activity/recent`, { params });
  }

  getMonthlyStats(year?: number, month?: number): Observable<MonthlyStatsResponse> {
    let params = new HttpParams();
    if (year) params = params.set('year', year.toString());
    if (month) params = params.set('month', month.toString());
    return this.http.get<MonthlyStatsResponse>(`${this.apiUrl}/stats/monthly`, { params });
  }

  exportMonthlyCsv(year: number, month: number): Observable<Blob> {
    const params = new HttpParams().set('year', String(year)).set('month', String(month));
    return this.http.get(`${this.apiUrl}/stats/export-csv`, {
      params,
      responseType: 'blob',
    });
  }

  createOrder(data: {
    vehiculoId: string;
    clienteId: string;
    kilometrajeIngreso: number;
    nivelCombustible?: string;
    observacionesRecepcion?: string;
    fechaEstimadaEntrega?: string;
    usuarioId?: string;
    motivos?: unknown[];
  }): Observable<OrderCard> {
    return this.http.post<OrderCard>(this.apiUrl, data);
  }

  updateOrderBudget(id: string, motivos: unknown[]): Observable<OrderCard> {
    return this.http.patch<OrderCard>(`${this.apiUrl}/${id}/budget`, { motivos });
  }

  updateMotivoEstado(
    orderId: string,
    motivoId: string,
    estado: 'APROBADO' | 'RECHAZADO'
  ): Observable<OrderCard> {
    return this.http.patch<OrderCard>(
      `${this.apiUrl}/${orderId}/motivos/${motivoId}/estado`,
      { estado }
    );
  }

  addAdditionalMotivo(
    orderId: string,
    payload: AddAdditionalMotivoPayload
  ): Observable<OrderCard> {
    return this.http.post<OrderCard>(
      `${this.apiUrl}/${orderId}/motivos/adicional`,
      payload
    );
  }

  updateOrderStatus(id: string, estado: EstadoOrden): Observable<OrderCard> {
    return this.http.patch<OrderCard>(`${this.apiUrl}/${id}/status`, { estado });
  }

  updateOrderDetails(
    id: string,
    data: {
      kilometrajeIngreso?: number;
      nivelCombustible?: string;
      observacionesRecepcion?: string;
      fechaEstimadaEntrega?: string | null;
      usuarioId?: string | null;
    }
  ): Observable<OrderCard> {
    return this.http.patch<OrderCard>(`${this.apiUrl}/${id}`, data);
  }

  addOrderPayment(
    id: string,
    data: { monto: number; metodo: MetodoPago; esSena?: boolean; nota?: string }
  ): Observable<OrderCard> {
    return this.http.post<OrderCard>(`${this.apiUrl}/${id}/payments`, data);
  }

  deleteOrderPayment(orderId: string, paymentId: string): Observable<OrderCard> {
    return this.http.delete<OrderCard>(`${this.apiUrl}/${orderId}/payments/${paymentId}`);
  }

  deleteOrder(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${this.apiUrl}/${id}`);
  }
}
