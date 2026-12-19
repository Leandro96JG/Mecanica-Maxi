import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CategoriaTrabajo,
  CreateTrabajoPayload,
  EtapaFotoTrabajo,
  PagedTrabajosPublicResponse,
  TrabajoAdmin,
  TrabajoFotoAdmin,
  TrabajoPublico,
  UpdateTrabajoPayload,
} from '../models/trabajo.models';

@Injectable({
  providedIn: 'root',
})
export class TrabajosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/trabajos`;

  getPublicTrabajos(options: {
    page?: number;
    limit?: number;
    categoria?: CategoriaTrabajo | '';
    q?: string;
  } = {}): Observable<PagedTrabajosPublicResponse> {
    let params = new HttpParams();
    if (options.page) params = params.set('page', String(options.page));
    if (options.limit) params = params.set('limit', String(options.limit));
    if (options.categoria) params = params.set('categoria', options.categoria);
    if (options.q?.trim()) params = params.set('q', options.q.trim());
    return this.http.get<PagedTrabajosPublicResponse>(`${this.apiUrl}/public`, { params });
  }

  getPublicTrabajoById(id: string): Observable<TrabajoPublico> {
    return this.http.get<TrabajoPublico>(`${this.apiUrl}/public/${id}`);
  }

  getAdminTrabajos(options: {
    estado?: 'todos' | 'publicados' | 'ocultos';
    categoria?: CategoriaTrabajo | '';
    q?: string;
  } = {}): Observable<TrabajoAdmin[]> {
    let params = new HttpParams();
    if (options.estado && options.estado !== 'todos') {
      params = params.set('estado', options.estado);
    }
    if (options.categoria) params = params.set('categoria', options.categoria);
    if (options.q?.trim()) params = params.set('q', options.q.trim());
    return this.http.get<TrabajoAdmin[]>(this.apiUrl, { params });
  }

  createTrabajo(payload: CreateTrabajoPayload): Observable<TrabajoAdmin> {
    return this.http.post<TrabajoAdmin>(this.apiUrl, payload);
  }

  uploadTrabajoFoto(
    trabajoId: string,
    file: Blob,
    options: {
      filename?: string;
      etiqueta?: EtapaFotoTrabajo | null;
      esPortada?: boolean;
    } = {}
  ): Observable<TrabajoFotoAdmin> {
    const formData = new FormData();
    formData.append('file', file, options.filename ?? 'trabajo.webp');

    let params = new HttpParams();
    if (options.etiqueta) params = params.set('etiqueta', options.etiqueta);
    if (options.esPortada !== undefined) {
      params = params.set('esPortada', String(options.esPortada));
    }

    return this.http.post<TrabajoFotoAdmin>(
      `${this.apiUrl}/${trabajoId}/fotos`,
      formData,
      { params }
    );
  }

  updateTrabajo(id: string, payload: UpdateTrabajoPayload): Observable<TrabajoAdmin> {
    return this.http.patch<TrabajoAdmin>(`${this.apiUrl}/${id}`, payload);
  }

  deleteTrabajoFoto(
    trabajoId: string,
    fotoId: string
  ): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(
      `${this.apiUrl}/${trabajoId}/fotos/${fotoId}`
    );
  }

  deleteTrabajo(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${this.apiUrl}/${id}`);
  }
}
