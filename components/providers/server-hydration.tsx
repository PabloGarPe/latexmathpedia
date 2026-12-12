"use client";

import { useMemo, useSyncExternalStore, type PropsWithChildren } from "react";
import { HydrationBoundary, hydrate, useQueryClient, type DehydratedState } from "@tanstack/react-query";

const noopSubscribe = () => () => {};

// Hidrata en el cliente la caché de TanStack Query con lo que el servidor precargó (#373), para que
// los hooks de siempre (useSubject, usePdfs…) arranquen con datos y el HTML ya los lleve.
//
// Dos detalles que importan:
// - Las queries que ya existen en la caché *sin datos* (el buscador global de la cabecera crea,
//   desactivadas, las de asignaturas, PDFs y cuestionarios antes de que se pinte la página)
//   `HydrationBoundary` las hidrata en un efecto, es decir, después de pintar: el HTML del
//   servidor saldría con esqueletos. Por eso, en el servidor y durante la hidratación inicial
//   (donde aún no hay nadie suscrito a la caché) se hidrata aquí mismo, antes de pintar a los hijos.
// - Lo que el cliente ya tiene (p. ej. refrescado tras una edición del admin) no se pisa con la
//   foto del servidor, que puede tener unos minutos: solo se hidratan las queries sin datos.
export function ServerHydration({ state, children }: PropsWithChildren<{ state: DehydratedState }>) {
  const queryClient = useQueryClient();
  // true en el servidor y durante la hidratación; false en cualquier render posterior del cliente
  // (p. ej. al navegar a la página desde otra).
  const hydrating = useSyncExternalStore(noopSubscribe, () => false, () => true);

  const missing = useMemo<DehydratedState>(
    () => ({
      ...state,
      queries: state.queries.filter((query) => queryClient.getQueryState(query.queryKey)?.data === undefined),
    }),
    [state, queryClient],
  );

  if (hydrating) hydrate(queryClient, missing);

  return <HydrationBoundary state={missing}>{children}</HydrationBoundary>;
}
