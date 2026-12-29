import { publicEnv } from './env';

let accessTokenMemory: string | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  idempotencyKey?: string;
  skipAuthRetry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${publicEnv.VITE_API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ platform: 'web' }),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const token = json?.data?.accessToken as string | undefined;
        if (token) {
          setAccessToken(token);
          return token;
        }
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, idempotencyKey, skipAuthRetry, headers: extraHeaders, ...rest } = options;

  const headers = new Headers(extraHeaders);
  headers.set('Accept', 'application/json');
  headers.set('X-Client-Platform', 'web');
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessTokenMemory) {
    headers.set('Authorization', `Bearer ${accessTokenMemory}`);
  }
  if (idempotencyKey) {
    headers.set('Idempotency-Key', idempotencyKey);
  }

  const res = await fetch(`${publicEnv.VITE_API_BASE_URL}${path}`, {
    ...rest,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && !skipAuthRetry && path !== '/auth/login' && path !== '/auth/refresh') {
    const newToken = await tryRefreshToken();
    if (newToken) {
      return apiRequest<T>(path, { ...options, skipAuthRetry: true });
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      json?.error?.code ?? 'API_ERROR',
      json?.error?.message ?? `Request failed (${res.status})`,
      json?.error?.details,
    );
  }

  return json.data as T;
}
