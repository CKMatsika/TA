let token: string | null = null;

export function setAuthToken(t: string) {
  token = t;
}

export function getAuthToken(): string | null {
  return token;
}

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/api/v1/learning-intelligence";

export async function api<T = any>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status}: ${body}`);
  }
  return res.json();
}

export function apiUrl(): string {
  return API_BASE;
}
