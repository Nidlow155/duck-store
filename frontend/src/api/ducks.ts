import { createOrUpdate, request } from './client';

export const COLORS = ['Red', 'Green', 'Yellow', 'Black'] as const;
export const SIZES = ['XLarge', 'Large', 'Medium', 'Small', 'XSmall'] as const;

// The API enforces the same limits. Checking them here gives quicker feedback.
export const MAX_PRICE = 99_999.99;
export const MAX_QUANTITY = 1_000_000;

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
  create: (duck: NewDuck) => createOrUpdate<Duck>('/ducks', duck),
  update: (id: number, changes: DuckChanges) => request<Duck>(`/ducks/${id}`, 'PATCH', changes),
  remove: (id: number) => request<void>(`/ducks/${id}`, 'DELETE'),
};
