import createClient from "openapi-fetch";
import type { paths } from "./schema";
import { API_URL } from "@/lib/env";
import { needsRefresh, tokenSecondsLeft } from "./token";

export const apiClient = createClient<paths>({ baseUrl: API_URL });

// Token de acceso actual (JWT de Keycloak), si lo hay. Lo mantiene sincronizado
// `contexts/auth-context.tsx` (modo "keycloak") en cada cambio de sesión; en modo "mock"
// nunca se llama, así que las peticiones van sin Authorization (los endpoints protegidos
// del backend devolverán 401 real en modo mock, es esperado).
let currentAccessToken: string | undefined;

export function setApiAccessToken(token: string | undefined) {
  // El AuthProvider lo fija en cada render con el token de su estado, que puede ir por detrás
  // de uno que acaba de renovar el propio cliente: no se vuelve a uno que caduca antes.
  if (token && currentAccessToken && token !== currentAccessToken) {
    const next = tokenSecondsLeft(token);
    const current = tokenSecondsLeft(currentAccessToken);
    if (next !== null && current !== null && next < current) return;
  }
  currentAccessToken = token;
}

// Pide la sesión al servidor de Next, que renueva el access token con el refresh token si va a
// caducar, y devuelve el nuevo (undefined si no hay sesión válida). Lo registra el AuthProvider.
type TokenRefresher = () => Promise<string | undefined>;
let refresher: TokenRefresher | undefined;
let pendingRefresh: Promise<string | undefined> | null = null;

export function setApiTokenRefresher(fn: TokenRefresher | undefined) {
  refresher = fn;
}

// Keycloak da tokens de 5 min y la sesión solo se renueva cuando se pide. Una página que pasa
// minutos sin hacer peticiones (un cuestionario a medias) tendría un token caducado al enviar:
// por eso, si le queda menos de esto, se renueva antes de mandar la petición.
const MIN_VALIDITY_SECONDS = 60;

function refreshAccessToken(): Promise<string | undefined> {
  if (!refresher) return Promise.resolve(currentAccessToken);
  pendingRefresh ??= refresher()
    .then((token) => {
      if (token) currentAccessToken = token;
      return token;
    })
    .catch(() => undefined)
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

// Token con validez suficiente para una petición; también para las subidas con XMLHttpRequest.
export async function getFreshAccessToken(): Promise<string | undefined> {
  const token = currentAccessToken;
  if (!token || !needsRefresh(token, MIN_VALIDITY_SECONDS)) return token;
  return (await refreshAccessToken()) ?? currentAccessToken;
}

// Copia de cada petición autenticada para poder repetirla tras un 401 (el cuerpo de la
// original ya se ha consumido al enviarla).
const retryCopies = new Map<string, Request>();

apiClient.use({
  async onRequest({ request, id }) {
    const token = await getFreshAccessToken();
    if (token) {
      request.headers.set("Authorization", `Bearer ${token}`);
      retryCopies.set(id, request.clone());
    }
    return request;
  },
  async onResponse({ request, response, id, options }) {
    const copy = retryCopies.get(id);
    retryCopies.delete(id);
    if (response.status !== 401 || !copy) return response;

    // Un token que el reloj local daba por bueno puede estar caducado (reloj desajustado,
    // pestaña dormida): se renueva y se repite la petición una vez.
    const sent = request.headers.get("Authorization");
    const token = await refreshAccessToken();
    if (!token || `Bearer ${token}` === sent) return response;
    copy.headers.set("Authorization", `Bearer ${token}`);
    return options.fetch(copy);
  },
  onError({ id }) {
    retryCopies.delete(id);
  },
});
