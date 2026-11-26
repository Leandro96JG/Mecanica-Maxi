import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicOrderData, EstadoOrden } from '../models/order.model';

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/orders`;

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
  ): Observable<{ success: boolean; codigoOrden: string; estado: string; totalAprobado: number }> {
    return this.http.post<any>(`${this.apiUrl}/public/${hashToken}/confirm`, data);
  }

  getOrders(estado?: EstadoOrden): Observable<any[]> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    return this.http.get<any[]>(this.apiUrl, { params });
  }

  getOrderById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  getMonthlyStats(year?: number, month?: number): Observable<any> {
    let params = new HttpParams();
    if (year) params = params.set('year', year.toString());
    if (month) params = params.set('month', month.toString());
    return this.http.get<any>(`${this.apiUrl}/stats/monthly`, { params });
  }

  createOrder(data: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  updateOrderBudget(id: string, motivos: unknown[]): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/budget`, { motivos });
  }

  updateOrderStatus(id: string, estado: EstadoOrden): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/status`, { estado });
  }

  updateOrderDetails(
    id: string,
    data: {
      kilometrajeIngreso?: number;
      nivelCombustible?: string;
      observacionesRecepcion?: string;
    }
  ): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}`, data);
  }

  deleteOrder(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${this.apiUrl}/${id}`);
  }
}
