"use client";

import { useAuth } from "@/contexts/auth-context";
import { useMe } from "@/hooks/api/use-profile";

// El nombre de la persona con sesión, el mismo en el menú, en su tarjeta y en el saludo de Inicio (#526).
// El de verdad es el `username` del perfil (`GET /me`); el nombre de Keycloak o el email solo valen si
// el perfil no lo tiene o no responde (modo mock: 401). Mientras `/me` llega, `pending` es true y `name`
// va vacío: quien lo pinta reserva el hueco con un esqueleto en vez de enseñar el nombre de Keycloak
// para cambiarlo un instante después (un salto de diseño en cada página).
export function useUserName(): { name: string; pending: boolean } {
  const { isAuthenticated, displayName, email } = useAuth();
  const me = useMe(isAuthenticated);

  const username = me.data?.username;
  if (username) return { name: username, pending: false };
  if (isAuthenticated && me.isPending) return { name: "", pending: true };
  return { name: displayName || (email ? email.split("@")[0] : ""), pending: false };
}
