import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "samaj_api_bearer_token_v1";
const webTokenFallback = new Map<string, string>();

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(
  /\/+$/,
  ""
);

export async function saveApiToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    webTokenFallback.set(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function loadApiToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return webTokenFallback.get(TOKEN_KEY) ?? null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function clearApiToken(): Promise<void> {
  if (Platform.OS === "web") {
    webTokenFallback.delete(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  unreachable?: boolean;
  data: T | null;
  error?: string;
}

/**
 * Calls the website's server API using EXPO_PUBLIC_API_URL (laptop Wi-Fi IP:3000).
 * Clearly separates network/unreachable errors ("Cannot reach server") from
 * HTTP 404/403 ("Account not found" / "pending" / "rejected").
 */
export async function apiRequest<T>(
  path: string,
  options: { method?: "GET" | "POST" | "DELETE"; body?: unknown } = {}
): Promise<ApiResult<T>> {
  if (!API_BASE_URL) {
    return {
      ok: false,
      status: 0,
      unreachable: true,
      data: null,
      error:
        "Cannot reach server: EXPO_PUBLIC_API_URL is not set in mobile/.env.",
    };
  }

  const token = await loadApiToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => null)) as T & { error?: string } | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json,
        error: json?.error || `Request failed (${res.status})`,
      };
    }
    return { ok: true, status: res.status, data: json };
  } catch {
    return {
      ok: false,
      status: 0,
      unreachable: true,
      data: null,
      error: `Cannot reach server at ${API_BASE_URL}. Check Wi-Fi and that npm run dev is running.`,
    };
  } finally {
    clearTimeout(timeout);
  }
}
