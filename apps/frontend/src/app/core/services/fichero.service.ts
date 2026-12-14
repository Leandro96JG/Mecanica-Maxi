import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ClientSummary,
  FicheroSearchResponse,
  VehicleFichaDetail,
  VehicleSummary,
} from '../models/workshop.models';

@Injectable({
  providedIn: 'root',
})
export class FicheroService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/fichero`;

  buscar(query: string): Observable<FicheroSearchResponse> {
    const params = new HttpParams().set('q', query);
    return this.http.get<FicheroSearchResponse>(`${this.apiUrl}/buscar`, { params });
  }

  getVehicleByPlate(patente: string): Observable<VehicleFichaDetail> {
    return this.http.get<VehicleFichaDetail>(`${this.apiUrl}/vehiculos/${encodeURIComponent(patente)}`);
  }

  createVehicle(data: {
    patente?: string;
    sinPatenteEnTramite?: boolean;
    marca: string;
    modelo: string;
    anio: number;
    tipo: string;
    clienteId?: string;
    kilometrajeActual?: number;
  }): Observable<VehicleSummary> {
    return this.http.post<VehicleSummary>(`${this.apiUrl}/vehiculos`, data);
  }

  createClient(data: {
    nombre: string;
    telefono: string;
    email?: string;
    localidad?: string;
    direccion?: string;
    notas?: string;
  }): Observable<ClientSummary> {
    return this.http.post<ClientSummary>(`${this.apiUrl}/clientes`, data);
  }

  listClients(q?: string): Observable<ClientSummary[]> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    return this.http.get<ClientSummary[]>(`${this.apiUrl}/clientes`, { params });
  }

  assignTitular(data: { vehiculoId: string; clienteId: string }): Observable<{
    vehiculo: VehicleSummary;
    cliente: ClientSummary;
  }> {
    return this.http.post<{ vehiculo: VehicleSummary; cliente: ClientSummary }>(
      `${this.apiUrl}/asignar-titular`,
      data
    );
  }

  updateClient(id: string, data: { nombre?: string; telefono?: string; notas?: string }): Observable<ClientSummary> {
    return this.http.patch<ClientSummary>(`${this.apiUrl}/clientes/${id}`, data);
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
  ): Observable<VehicleSummary> {
    return this.http.patch<VehicleSummary>(`${this.apiUrl}/vehiculos/${id}`, data);
  }

  deleteVehicle(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${this.apiUrl}/vehiculos/${id}`);
  }

  deleteClient(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${this.apiUrl}/clientes/${id}`);
  }
}
