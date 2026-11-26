export const environment = {
  production: true,
  /** En producción con proxy reverso en el mismo dominio usa '/api'; o reemplazar por la URL pública del backend (ej. 'https://api.mecanicagordillo.com/api'). */
  apiUrl: '/api',
} as const;
