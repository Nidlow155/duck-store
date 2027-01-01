import { request } from './client';

export interface User {
  id: number;
  username: string;
  role: 'admin' | 'staff';
}

export interface Credentials {
  username: string;
  password: string;
}

/** The token itself stays in an httpOnly cookie, so this code never handles it. */
export const authApi = {
  session: async () => (await request<{ user: User | null }>('/auth/session')).user,
  logIn: async (credentials: Credentials) =>
    (await request<{ user: User }>('/auth/login', 'POST', credentials)).user,
  logOut: () => request<void>('/auth/logout', 'POST'),
};
