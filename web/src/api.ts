// One small fetch client. The app is served by the same Worker as the API, so every path is relative to the origin.
const TOKEN_KEY = "tandem.token";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

let onSignedOut: () => void = () => {};
export const setSignedOutHandler = (f: () => void) => { onSignedOut = f; };

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ }
};

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "No connection. Check your internet and try again.");
  }
  let data: any = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith("/auth/")) onSignedOut();
    throw new ApiError(res.status, data?.error ?? `Something went wrong (${res.status})`);
  }
  return data as T;
}

export const get = <T = any>(p: string) => api<T>("GET", p);
export const post = <T = any>(p: string, b: unknown = {}) => api<T>("POST", p, b);
export const put = <T = any>(p: string, b: unknown = {}) => api<T>("PUT", p, b);
export const patch = <T = any>(p: string, b: unknown = {}) => api<T>("PATCH", p, b);
export const del = <T = any>(p: string, b?: unknown) => api<T>("DELETE", p, b);

/** Pictures need the bearer token, so they are fetched and shown from blob URLs (and kept for the session). */
const blobs = new Map<string, Promise<string>>();
export function imageUrl(path: string): Promise<string> {
  let p = blobs.get(path);
  if (!p) {
    p = fetch(path, { headers: { authorization: `Bearer ${getToken() ?? ""}` } })
      .then((r) => { if (!r.ok) throw new Error("image"); return r.blob(); })
      .then((b) => URL.createObjectURL(b));
    p.catch(() => blobs.delete(path));
    blobs.set(path, p);
  }
  return p;
}
export const clearImages = () => { blobs.forEach((p) => p.then((u) => URL.revokeObjectURL(u)).catch(() => {})); blobs.clear(); };
