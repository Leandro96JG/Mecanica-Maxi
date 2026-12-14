import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { adminRoleGuard } from '../guards/admin-role.guard';

function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

describe('AuthService & adminRoleGuard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('detecta tokens JWT expirados y limpia la sesión al inicializar', () => {
    const expiredToken = makeJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
    localStorage.setItem('mecanica_auth_token', expiredToken);
    localStorage.setItem('mecanica_auth_user', JSON.stringify({ id: 'u1', nombre: 'Maxi', rol: 'ADMIN' }));

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const auth = TestBed.inject(AuthService);
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.token()).toBeNull();
    expect(localStorage.getItem('mecanica_auth_token')).toBeNull();
  });

  it('acepta token JWT vigente y permite a adminRoleGuard diferenciar ADMIN de MECANICO', () => {
    const validToken = makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    localStorage.setItem('mecanica_auth_token', validToken);
    localStorage.setItem('mecanica_auth_user', JSON.stringify({ id: 'u2', nombre: 'Mec', rol: 'MECANICO' }));

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const router = TestBed.inject(Router);
    const guardResult = TestBed.runInInjectionContext(() =>
      adminRoleGuard({} as never, {} as never),
    );
    expect(guardResult).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(guardResult as UrlTree)).toBe('/admin/taller');

    vi.resetAllMocks();
  });
});
