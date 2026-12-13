// Herramientas de Inicio (#463). Lógica pura (sin imports con alias, para poder probarla con `node:test`):
// la usan el servidor, que pinta la selección fija, y el cliente, que la cambia con sesión.

export type HomeTool = { slug: string; title: string; category: string; subjectIds: number[] }

export const HOME_TOOLS_LIMIT = 6
// En el móvil solo se ven las primeras.
export const HOME_TOOLS_MOBILE = 4

// Qué herramientas salen: las de las asignaturas suscritas, turnándose (una de la primera, una de la
// segunda…, en el orden de la suscripción y, dentro de cada una, el del registro) y sin repetir una que
// tengan dos asignaturas. Si no llegan a `limit`, o no hay suscripciones, se completa con la selección fija.
export function pickHomeTools<T extends HomeTool>(
  tools: readonly T[],
  subscribedSubjectIds: readonly number[],
  featured: readonly string[],
  limit: number = HOME_TOOLS_LIMIT,
): T[] {
  const picked: T[] = []
  const taken = new Set<string>()
  const take = (tool: T | undefined) => {
    if (tool && !taken.has(tool.slug) && picked.length < limit) {
      taken.add(tool.slug)
      picked.push(tool)
    }
  }

  const queues = [...new Set(subscribedSubjectIds)].map((id) => tools.filter((tool) => tool.subjectIds.includes(id)))
  while (picked.length < limit && queues.some((queue) => queue.length > 0)) {
    for (const queue of queues) {
      // Salta lo que ya ha salido por otra asignatura y toma la siguiente.
      while (queue.length > 0 && taken.has(queue[0].slug)) queue.shift()
      take(queue.shift())
    }
  }

  for (const slug of featured) take(tools.find((tool) => tool.slug === slug))
  return picked
}
