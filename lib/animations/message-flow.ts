// Texto de un diagrama de mensajes (`<MessageFlow>`) → pasos. Una línea por paso:
//   Navegador -> DNS: ¿Qué IP tiene? // Nota que se lee en ese paso
//   Sujeto -> Pantalla, Correo: actualizar()   (varios destinos a la vez)
//   Servidor -> Servidor: monta el HTML        (algo que hace él mismo)

export type FlowStep = { from: number; to: number[]; label: string; note: string }
export type Flow = { nodes: string[]; steps: FlowStep[] }

const LINE = /^(.+?)\s*->\s*(.+?)\s*:\s+(.+)$/

export function parseFlow(nodesText: string, source: string): Flow {
  const nodes = nodesText
    .split("|")
    .map((name) => name.trim())
    .filter(Boolean)
  if (nodes.length < 2) throw new Error("MessageFlow necesita al menos dos participantes, separados por «|»")

  const indexOf = (name: string, line: string) => {
    const index = nodes.indexOf(name.trim())
    if (index < 0) throw new Error(`MessageFlow: «${name.trim()}» no está en la lista de participantes («${line}»)`)
    return index
  }

  const steps = source
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [message, ...note] = line.split(" // ")
      const match = LINE.exec(message)
      if (!match) throw new Error(`MessageFlow: no se entiende la línea «${line}». Formato: «A -> B: mensaje»`)
      return {
        from: indexOf(match[1], line),
        to: match[2].split(",").map((name) => indexOf(name, line)),
        label: match[3].trim(),
        note: note.join(" // ").trim(),
      }
    })
  if (steps.length === 0) throw new Error("MessageFlow no tiene ningún mensaje")
  return { nodes, steps }
}

// Centro de cada columna para repartir `count` participantes en `width` píxeles.
export const columnX = (index: number, count: number, width: number) => (width * (index + 0.5)) / count

// Centro de un rótulo de `labelWidth` píxeles: donde se pide, pero sin salirse de [0, width].
export function clampLabel(center: number, labelWidth: number, width: number) {
  if (labelWidth >= width) return width / 2
  return Math.min(Math.max(center, labelWidth / 2), width - labelWidth / 2)
}
