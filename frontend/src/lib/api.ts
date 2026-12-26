import { handleStaticApi } from "./staticDemoEngine";

export type DataSourceMode =
  | "production-api"
  | "websocket"
  | "local-sim"
  | "bundled-json"
  | "offline-cache";

let currentRole: "admin" | "viewer" = "admin";
let sessionToken: string | null = localStorage.getItem("ecosync-session-token");
let currentDataSource: DataSourceMode = "local-sim";
const listeners = new Set<(mode: DataSourceMode) => void>();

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

export function setDataSourceMode(mode: DataSourceMode): void {
  if (currentDataSource !== mode) {
    currentDataSource = mode;
    listeners.forEach((fn) => fn(mode));
  }
}

export function getDataSourceMode(): DataSourceMode {
  return currentDataSource;
}

export function subscribeDataSource(fn: (mode: DataSourceMode) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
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

  // On static hosts (like Vercel) without a configured remote API URL, use local interactive simulation
  if (!configuredBase && !isLocalHost) {
    const mode: DataSourceMode = navigator.onLine ? "local-sim" : "offline-cache";
    setDataSourceMode(mode);
    return (await handleStaticApi(path, { ...init, headers })) as T;
  }

  try {
    const targetUrl = configuredBase ? `${configuredBase.replace(/\/$/, "")}${path}` : path;
    const res = await fetch(targetUrl, { ...init, headers, credentials: "include" });
    const ct = res.headers.get("content-type") || "";

    if (ct.includes("text/html") || res.status === 404 || res.status === 502 || res.status === 503) {
      setDataSourceMode(navigator.onLine ? "local-sim" : "offline-cache");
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

    setDataSourceMode("production-api");
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof TypeError || (err instanceof Error && err.message.includes("Failed to fetch"))) {
      setDataSourceMode(navigator.onLine ? "local-sim" : "offline-cache");
      return (await handleStaticApi(path, { ...init, headers })) as T;
    }
    throw err;
  }
}

export function getWsTelemetryUrl(siteId: string): string {
  const configuredWs = import.meta.env.VITE_WS_URL as string | undefined;
  if (configuredWs) {
    return `${configuredWs}?site_id=${encodeURIComponent(siteId)}`;
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws/telemetry?site_id=${encodeURIComponent(siteId)}`;
}
