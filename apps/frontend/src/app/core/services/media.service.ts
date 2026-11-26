import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TipoEvidencia =
  | 'INGRESO'
  | 'DIAGNOSTICO'
  | 'REPUESTO_DANIADO'
  | 'REPUESTO_NUEVO'
  | 'ENTREGA';

@Injectable({
  providedIn: 'root',
})
export class MediaService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/media`;

  uploadEvidence(
    ordenId: string,
    file: Blob,
    filename: string = 'evidencia.webp',
    tipo: TipoEvidencia = 'INGRESO',
    descripcion?: string,
  ): Observable<any> {
    const formData = new FormData();
    formData.append('file', file, filename);

    let params = new HttpParams().set('tipo', tipo);
    if (descripcion) {
      params = params.set('descripcion', descripcion);
    }

    return this.http.post<any>(`${this.apiUrl}/upload/${ordenId}`, formData, { params });
  }

  deleteEvidence(evidenciaId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/evidences/${evidenciaId}`);
  }
}
