export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:3001';

let tokenProvider: () => string | null = () => null;
let guestIdProvider: () => string | null = () => null;

export function configureApiAuth(
  getToken: () => string | null,
  getGuestId: () => string | null
) {
  tokenProvider = getToken;
  guestIdProvider = getGuestId;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = tokenProvider();
  const guestId = guestIdProvider();

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(guestId ? { 'x-guest-id': guestId } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
    throw new Error(body.error || body.message || `Erro HTTP ${res.status}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}
