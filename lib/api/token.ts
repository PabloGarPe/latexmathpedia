// Lectura del `exp` de un JWT en el cliente, sin verificar la firma: solo sirve para saber
// cuándo pedir uno nuevo, nunca para decidir permisos.

// Segundos que le quedan al token según el reloj local, o null si no se puede leer.
export function tokenSecondsLeft(token: string, nowMs: number = Date.now()): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const { exp } = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof exp === "number" ? exp - nowMs / 1000 : null;
  } catch {
    return null;
  }
}

// El token del cliente vale si le queda más de `minValidity` segundos. Sin `exp` legible se
// da por bueno: si el backend lo rechaza, el 401 provoca la renovación igualmente.
export function needsRefresh(token: string, minValidity: number, nowMs: number = Date.now()): boolean {
  const left = tokenSecondsLeft(token, nowMs);
  return left !== null && left <= minValidity;
}
