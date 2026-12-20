// Admin JWT is held strictly in JS memory — never written to localStorage or sessionStorage.
let inMemoryToken: string | null = null;

export function setAdminToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryToken;
}

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new AdminApiError(
      data?.error || `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export async function fetchProtectedProofBlobUrl(proofUrl: string): Promise<string> {
  if (!proofUrl.startsWith('/api/admin/proofs/')) {
    return proofUrl;
  }
  const headers = new Headers();
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const res = await fetch(proofUrl, { headers });
  if (!res.ok) {
    throw new AdminApiError('Unable to load payment proof image.', res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
