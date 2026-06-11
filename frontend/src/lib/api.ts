const API_URL = (import.meta as any).env?.VITE_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, message: string, data: any) {
    super(message); this.status = status; this.data = data;
  }
}

function getToken() {
  return localStorage.getItem('token');
}

export async function api<T = any>(
  path: string,
  opts: RequestInit & { json?: any } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers as any) };
  if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(opts.json);
  }
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  if (res.status === 401) {
    localStorage.removeItem('token');
    if (location.pathname !== '/login') location.href = '/login';
  }
  if (!res.ok) {
    let data: any = null;
    try { data = await res.json(); } catch {}
    throw new ApiError(res.status, data?.error ?? res.statusText, data);
  }
  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) return res.json() as Promise<T>;
  return (await res.text()) as unknown as T;
}

export function apiPdfUrl(path: string): string {
  const token = getToken();
  const url = new URL(`${API_URL}${path}`);
  if (token) url.searchParams.set('_t', token);
  return url.toString();
}

export const API_BASE = API_URL;
