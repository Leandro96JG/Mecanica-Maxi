import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminAnuncio,
  AdminAnunciosResponse,
  CreateAnuncioPayload,
  EstadoAnuncio,
  PublicAnuncio,
  PushBroadcastResult,
  UpdateAnuncioPayload,
} from '../models/anuncio.models';

const DISMISSED_STORAGE_KEY = 'mg_dismissed_anuncios';
const SEEN_STORAGE_KEY = 'mg_seen_anuncios';

@Injectable({
  providedIn: 'root',
})
export class AnunciosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/anuncios`;

  readonly publicAnuncios = signal<PublicAnuncio[]>([]);
  readonly loadingPublic = signal(false);
  readonly dismissedBannerIds = signal<string[]>(this.readIdList(DISMISSED_STORAGE_KEY));
  readonly seenAnuncioIds = signal<string[]>(this.readIdList(SEEN_STORAGE_KEY));

  readonly featuredBanner = computed<PublicAnuncio | null>(() => {
    const dismissed = new Set(this.dismissedBannerIds());
    return (
      this.publicAnuncios().find((a) => a.destacadoBanner && !dismissed.has(a.id)) ?? null
    );
  });

  readonly unseenCount = computed<number>(() => {
    const seen = new Set(this.seenAnuncioIds());
    return this.publicAnuncios().filter((a) => !seen.has(a.id)).length;
  });

  loadPublicAnuncios(): Observable<PublicAnuncio[]> {
    this.loadingPublic.set(true);
    return this.http.get<PublicAnuncio[]>(`${this.baseUrl}/public`).pipe(
      tap((items) => {
        this.publicAnuncios.set(Array.isArray(items) ? items : []);
        this.loadingPublic.set(false);
      }),
      catchError(() => {
        this.publicAnuncios.set([]);
        this.loadingPublic.set(false);
        return of([]);
      }),
    );
  }

  dismissBanner(anuncioId: string): void {
    const current = this.dismissedBannerIds();
    if (current.includes(anuncioId)) {
      return;
    }
    const next = [...current.slice(-29), anuncioId];
    this.dismissedBannerIds.set(next);
    this.writeIdList(DISMISSED_STORAGE_KEY, next);
  }

  markAllPublicSeen(): void {
    const ids = this.publicAnuncios().map((a) => a.id);
    if (ids.length === 0) {
      return;
    }
    const merged = Array.from(new Set([...this.seenAnuncioIds(), ...ids])).slice(-50);
    this.seenAnuncioIds.set(merged);
    this.writeIdList(SEEN_STORAGE_KEY, merged);
  }

  getAdminAnuncios(estado?: EstadoAnuncio): Observable<AdminAnunciosResponse> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<AdminAnunciosResponse>(this.baseUrl, { params });
  }

  createAnuncio(payload: CreateAnuncioPayload): Observable<AdminAnuncio> {
    return this.http.post<AdminAnuncio>(this.baseUrl, payload);
  }

  updateAnuncio(id: string, payload: UpdateAnuncioPayload): Observable<AdminAnuncio> {
    return this.http.patch<AdminAnuncio>(`${this.baseUrl}/${encodeURIComponent(id)}`, payload);
  }

  publishAnuncio(id: string): Observable<AdminAnuncio> {
    return this.http.post<AdminAnuncio>(`${this.baseUrl}/${encodeURIComponent(id)}/publish`, {});
  }

  archiveAnuncio(id: string): Observable<AdminAnuncio> {
    return this.http.post<AdminAnuncio>(`${this.baseUrl}/${encodeURIComponent(id)}/archive`, {});
  }

  deleteAnuncio(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(
      `${this.baseUrl}/${encodeURIComponent(id)}`,
    );
  }

  sendPush(id: string, forceResend = false): Observable<PushBroadcastResult> {
    return this.http.post<PushBroadcastResult>(
      `${this.baseUrl}/${encodeURIComponent(id)}/send-push`,
      { forceResend },
    );
  }

  private readIdList(storageKey: string): string[] {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return [];
    }
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : [];
    } catch {
      return [];
    }
  }

  private writeIdList(storageKey: string, ids: string[]): void {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(ids));
    } catch {
      // Ignora cuotas de almacenamiento privadas en navegadores restringidos
    }
  }
}
