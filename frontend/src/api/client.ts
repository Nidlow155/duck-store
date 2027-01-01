export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function send(path: string, method: string, body?: unknown): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    // The body is not JSON when the API is unreachable and the proxy answers instead.
    const payload = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      payload?.error?.message ?? 'The server could not be reached',
    );
  }
  return response;
}

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await send(path, method, body);
  return response.status === 204 ? (undefined as T) : response.json();
}

/** For requests that either create something (201) or update what already exists (200). */
export async function createOrUpdate<T>(
  path: string,
  body: unknown,
): Promise<{ result: T; created: boolean }> {
  const response = await send(path, 'POST', body);
  return { result: await response.json(), created: response.status === 201 };
}
