export interface User {
  id: string;
  email: string;
  nombre: string;
  rol: 'ADMIN' | 'MECANICO';
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}
