"use client";

import type { PropsWithChildren } from "react";
import { hydrate, useQueryClient, type DehydratedState } from "@tanstack/react-query";

// Vuelca en la caché de TanStack Query lo que el servidor precargó (#373), para que los hooks de
// siempre (useSubject, usePdfs…) arranquen con datos y el HTML ya los lleve.
//
// Se hace aquí, en el render y antes de pintar a los hijos, y no con `HydrationBoundary`: este
// hidrata en un efecto las queries que ya existen en la caché sin datos, y el buscador global de
// la cabecera crea (desactivadas) las de asignaturas, PDFs y cuestionarios antes de que se pinte
// la página. Resultado: el HTML del servidor saldría con esqueletos y el cliente volvería a pedirlo
// todo. `hydrate` es idempotente (solo añade lo que falta) y no dispara actualizaciones de React
// durante el render (TanStack avisa a los observadores en diferido).
//
// Lo que el cliente ya tiene (p. ej. refrescado tras una edición del admin) no se pisa con la
// foto del servidor, que puede tener unos minutos: solo se hidratan las queries sin datos.
export function ServerHydration({ state, children }: PropsWithChildren<{ state: DehydratedState }>) {
  const queryClient = useQueryClient();

  hydrate(queryClient, {
    ...state,
    queries: state.queries.filter((query) => queryClient.getQueryState(query.queryKey)?.data === undefined),
  });

  return children;
}
