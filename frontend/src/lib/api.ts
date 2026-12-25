import { handleStaticApi } from "./staticDemoEngine";

let currentRole: "admin" | "viewer" = "admin";
let sessionToken: string | null = localStorage.getItem("ecosync-session-token");

export function setApiRole(role: "admin" | "viewer"): void {
  currentRole = role;
}

export function setSessionToken(token: string | null): void {
  sessionToken = token;
  if (token) {
    localStorage.setItem("ecosync-session-token", token);
  } else {
    localStorage.removeItem("ecosync-session-token");
  }
}

export function getSessionToken(): string | null {
  return sessionToken;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("X-EcoSync-Role", currentRole);
  if (sessionToken) {
    headers.set("Authorization", `Bearer ${sessionToken}`);
  }

  const configuredBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
  const isLocalHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost");

  // On static hosts (like Vercel) without a configured remote API URL, serve immediately from the static simulation engine
  if (!configuredBase && !isLocalHost) {
    return (await handleStaticApi(path, { ...init, headers })) as T;
  }

  try {
    const res = await fetch(path, { ...init, headers, credentials: "include" });
    const ct = res.headers.get("content-type") || "";

    // SPA rewrite fallback on Vite preview / static hosting returns text/html for /api/*
    if (ct.includes("text/html") || res.status === 404 || res.status === 502 || res.status === 503) {
      return (await handleStaticApi(path, { ...init, headers })) as T;
    }

    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (body?.detail) detail = String(body.detail);
      } catch {
        // ignore non-json
      }
      throw new Error(detail);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof TypeError || (err instanceof Error && err.message.includes("Failed to fetch"))) {
      return (await handleStaticApi(path, { ...init, headers })) as T;
    }
    throw err;
  }
}

export function getWsTelemetryUrl(siteId: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws/telemetry?site_id=${encodeURIComponent(siteId)}`;
}
