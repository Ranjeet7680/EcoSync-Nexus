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

  const res = await fetch(path, { ...init, headers, credentials: "include" });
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
}

export function getWsTelemetryUrl(siteId: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws/telemetry?site_id=${encodeURIComponent(siteId)}`;
}
