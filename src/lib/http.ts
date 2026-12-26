import { APP_CONFIG } from './config';

/** Header the API requires on state-changing requests (CSRF protection for the session cookie). */
const CSRF_HEADER = { name: 'X-Requested-With', value: 'AshPro' } as const;
const UNAUTHORIZED_EVENT = 'ashpro:unauthorized';

/** Error thrown for every failed call, carrying RFC 7807 ProblemDetails fields. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ProblemDetails {
  title?: string;
  detail?: string;
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

/** Builds "?a=1&b=2", skipping empty values. */
export function toQueryString(params?: QueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/** Lets the auth provider react to an expired session from anywhere in the app. */
export function onUnauthorized(listener: () => void): () => void {
  window.addEventListener(UNAUTHORIZED_EVENT, listener);
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, listener);
}

async function toApiError(response: Response): Promise<ApiError> {
  const fallback = `Request failed (${response.status}).`;
  if (!(response.headers.get('content-type') ?? '').includes('json')) {
    return new ApiError(fallback, response.status);
  }
  try {
    const p = (await response.json()) as ProblemDetails;
    const firstFieldError = p.errors ? Object.values(p.errors).flat()[0] : undefined;
    return new ApiError(firstFieldError ?? p.message ?? p.detail ?? p.title ?? fallback, response.status, p.code, p.errors);
  } catch {
    return new ApiError(fallback, response.status);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Single HTTP entry point. The session is an HttpOnly cookie (credentials: 'include'); no token is stored in
 * JavaScript. Requests time out, honour caller AbortSignals, and always reject with ApiError.
 */
export async function request<T>(path: string, { method = 'GET', query, body, signal }: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), APP_CONFIG.apiTimeoutMs);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers[CSRF_HEADER.name] = CSRF_HEADER.value;

  try {
    const response = await fetch(`${APP_CONFIG.apiUrl}${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'include',
      signal: controller.signal,
    });

    if (response.status === 401) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      throw await toApiError(response);
    }
    if (!response.ok) throw await toApiError(response);
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(signal?.aborted ? 'Request cancelled.' : 'The server took too long to respond.', 0, signal?.aborted ? 'ABORTED' : 'TIMEOUT');
    }
    throw new ApiError('Cannot reach the server. Check your connection.', 0, 'NETWORK_ERROR');
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

export const http = {
  get: <T>(path: string, query?: QueryParams, signal?: AbortSignal) => request<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export function errorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
