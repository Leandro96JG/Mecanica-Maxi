import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CatalogoServicioItem,
  EstadoTurno,
  MechanicOption,
  TeamUser,
  TurnoItem,
} from '../models/workshop.models';
import { TipoItem } from '../models/order.model';

@Injectable({
  providedIn: 'root',
})
export class WorkshopService {
  private readonly http = inject(HttpClient);

  // ==================== TURNOS ====================
  requestPublicTurno(payload: {
    patente?: string;
    marcaModelo?: string;
    clienteNombre: string;
    clienteTelefono: string;
    motivoConsulta: string;
    fechaTurno: string;
    franjaHoraria: string;
  }): Observable<TurnoItem> {
    return this.http.post<TurnoItem>(`${environment.apiUrl}/turnos/public`, payload);
  }

  listTurnos(estado?: EstadoTurno): Observable<TurnoItem[]> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    return this.http.get<TurnoItem[]>(`${environment.apiUrl}/turnos`, { params });
  }

  createTurno(payload: {
    patente?: string;
    marcaModelo?: string;
    clienteNombre: string;
    clienteTelefono: string;
    motivoConsulta: string;
    fechaTurno: string;
    franjaHoraria: string;
    notas?: string;
  }): Observable<TurnoItem> {
    return this.http.post<TurnoItem>(`${environment.apiUrl}/turnos`, payload);
  }

  updateTurno(
    id: string,
    payload: { estado?: EstadoTurno; fechaTurno?: string; franjaHoraria?: string; notas?: string }
  ): Observable<TurnoItem> {
    return this.http.patch<TurnoItem>(`${environment.apiUrl}/turnos/${id}`, payload);
  }

  deleteTurno(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${environment.apiUrl}/turnos/${id}`);
  }

  // ==================== CATÁLOGO ====================
  listCatalogo(q?: string, onlyActive = false): Observable<CatalogoServicioItem[]> {
    let params = new HttpParams();
    if (q?.trim()) params = params.set('q', q.trim());
    if (onlyActive) params = params.set('onlyActive', 'true');
    return this.http.get<CatalogoServicioItem[]>(`${environment.apiUrl}/catalogo`, { params });
  }

  createCatalogoItem(payload: {
    titulo: string;
    tipo: TipoItem;
    descripcion: string;
    precioBase: number;
    activo?: boolean;
  }): Observable<CatalogoServicioItem> {
    return this.http.post<CatalogoServicioItem>(`${environment.apiUrl}/catalogo`, payload);
  }

  updateCatalogoItem(
    id: string,
    payload: Partial<{
      titulo: string;
      tipo: TipoItem;
      descripcion: string;
      precioBase: number;
      activo: boolean;
    }>
  ): Observable<CatalogoServicioItem> {
    return this.http.patch<CatalogoServicioItem>(`${environment.apiUrl}/catalogo/${id}`, payload);
  }

  deleteCatalogoItem(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${environment.apiUrl}/catalogo/${id}`);
  }

  // ==================== EQUIPO / MECÁNICOS ====================
  listMechanics(): Observable<MechanicOption[]> {
    return this.http.get<MechanicOption[]>(`${environment.apiUrl}/users/mechanics`);
  }

  listTeamUsers(): Observable<TeamUser[]> {
    return this.http.get<TeamUser[]>(`${environment.apiUrl}/users`);
  }

  createTeamUser(payload: {
    email: string;
    nombre: string;
    password: string;
    rol: 'ADMIN' | 'MECANICO';
  }): Observable<TeamUser> {
    return this.http.post<TeamUser>(`${environment.apiUrl}/users`, payload);
  }

  updateTeamUser(
    id: string,
    payload: Partial<{ nombre: string; rol: 'ADMIN' | 'MECANICO'; activo: boolean; password: string }>
  ): Observable<TeamUser> {
    return this.http.patch<TeamUser>(`${environment.apiUrl}/users/${id}`, payload);
  }
}
