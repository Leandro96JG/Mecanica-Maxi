import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class FicheroService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/fichero`;

  buscar(query: string): Observable<{ vehiculos: any[]; clientes: any[] }> {
    const params = new HttpParams().set('q', query);
    return this.http.get<{ vehiculos: any[]; clientes: any[] }>(`${this.apiUrl}/buscar`, { params });
  }

  getVehicleByPlate(patente: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/vehiculos/${encodeURIComponent(patente)}`);
  }

  createVehicle(data: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/vehiculos`, data);
  }

  createClient(data: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/clientes`, data);
  }

  listClients(q?: string): Observable<any[]> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    return this.http.get<any[]>(`${this.apiUrl}/clientes`, { params });
  }

  assignTitular(data: { vehiculoId: string; clienteId: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/asignar-titular`, data);
  }

  updateClient(id: string, data: { nombre?: string; telefono?: string }): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/clientes/${id}`, data);
  }

  updateVehicle(
    id: string,
    data: {
      patente?: string;
      sinPatenteEnTramite?: boolean;
      marca?: string;
      modelo?: string;
      anio?: number;
      tipo?: string;
    }
  ): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/vehiculos/${id}`, data);
  }
}
