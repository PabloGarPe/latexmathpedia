import "server-only";

import { QueryClient, dehydrate, type DehydratedState, type QueryKey } from "@tanstack/react-query";

// Precarga en el servidor de las queries que usan los hooks del cliente (#373). Las claves son las
// de `lib/query/keys.ts` y el `queryFn` ha de devolver exactamente lo que devuelve el del hook
// (mismo orden, mismo `?? []`), porque la caché hidratada es la que lee el componente cliente.
//
// Si una petición falla no se rompe la página: `prefetchQuery` no lanza, la query queda sin datos
// y el cliente la pide como siempre (esqueleto + fetch en el navegador).

export type ServerQuery = readonly [queryKey: QueryKey, queryFn: () => Promise<unknown>];

export async function prefetchQueries(queries: ServerQuery[]): Promise<DehydratedState> {
  // Un QueryClient por petición: nunca se comparte entre usuarios.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await Promise.all(queries.map(([queryKey, queryFn]) => queryClient.prefetchQuery({ queryKey, queryFn })));
  return dehydrate(queryClient);
}
