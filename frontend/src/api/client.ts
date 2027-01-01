export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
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
