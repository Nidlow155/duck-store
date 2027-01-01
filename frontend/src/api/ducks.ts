import { request } from './client';

export const COLORS = ['Red', 'Green', 'Yellow', 'Black'] as const;
export const SIZES = ['XLarge', 'Large', 'Medium', 'Small', 'XSmall'] as const;

export interface Duck {
  id: number;
  color: (typeof COLORS)[number];
  size: (typeof SIZES)[number];
  price: number;
  quantity: number;
}

export type NewDuck = Omit<Duck, 'id'>;
export type DuckChanges = Partial<Pick<Duck, 'price' | 'quantity'>>;

export const duckApi = {
  list: () => request<Duck[]>('/ducks'),
  create: (duck: NewDuck) => request<Duck>('/ducks', 'POST', duck),
  update: (id: number, changes: DuckChanges) => request<Duck>(`/ducks/${id}`, 'PATCH', changes),
  remove: (id: number) => request<void>(`/ducks/${id}`, 'DELETE'),
};
