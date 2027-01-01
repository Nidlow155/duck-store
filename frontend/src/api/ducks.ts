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

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/ducks${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    // The body is not JSON when the API is unreachable and the proxy answers instead.
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message ?? 'The server could not be reached');
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export const duckApi = {
  list: () => request<Duck[]>(''),
  create: (duck: NewDuck) => request<Duck>('', 'POST', duck),
  update: (id: number, changes: DuckChanges) => request<Duck>(`/${id}`, 'PATCH', changes),
  remove: (id: number) => request<void>(`/${id}`, 'DELETE'),
};
