import type { ProblemDetails } from "../types/contract";
import { mockRequest } from "../mocks/mockApi";
import { clearSession, getToken } from "./session";

const baseUrl = import.meta.env.VITE_API_URL;
const useMocks = import.meta.env.VITE_USE_MOCKS === "true";

export class ApiError extends Error {
  status: number;
  title: string;

  constructor(status: number, title: string, detail: string) {
    super(detail);
    this.status = status;
    this.title = title;
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    return await fetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Falha de ligação", "Não foi possível ligar à API.");
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 401) {
      clearSession();
      if (window.location.pathname !== "/entrar") {
        window.location.assign("/entrar");
      }
    }

    const body = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      body?.title ?? "Erro",
      body?.detail ?? "O pedido falhou.",
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}
async function send<T>(path: string, init?: RequestInit): Promise<T> {
  if (useMocks) {
    try {
      const parsedBody =
        typeof init?.body === "string"
          ? JSON.parse(init.body)
          : init?.body instanceof FormData
            ? init.body
            : undefined;
      return await mockRequest<T>(init?.method ?? "GET", path, parsedBody);
    } catch (error) {
      const mockError = error as { status?: number; title?: string; detail?: string };
      throw new ApiError(
        mockError.status ?? 500,
        mockError.title ?? "Erro",
        mockError.detail ?? "O mock falhou.",
      );
    }
  }

  return request(path, init).then(parse<T>);
}

export function apiUpload<T>(path: string, body: FormData): Promise<T> {
  return send<T>(path, {
    method: "POST",
    body,
  });
}

export function apiGet<T>(path: string): Promise<T> {
  return send<T>(path);
}
export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return send<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
export function apiPut<T>(path: string, body: unknown): Promise<T> {
  return send<T>(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
export function apiDelete(path: string): Promise<void> {
  return send<void>(path, { method: "DELETE" });
}
