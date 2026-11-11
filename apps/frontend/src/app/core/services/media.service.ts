import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MediaService {
  private http = inject(HttpClient);
  private readonly apiUrl = '/api/media';

  uploadEvidence(
    ordenId: string,
    file: Blob,
    filename: string = 'evidencia.webp',
    tipo: 'INGRESO' | 'PROCESO' | 'FINALIZADO' | 'REPUESTO_DEFECTUOSO' = 'INGRESO',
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
}
