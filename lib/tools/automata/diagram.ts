// De un autómata a lo que dibuja `GraphDrawing`: un nodo por estado (inicial con flecha, finales con doble círculo) y
// una arista por transición con su símbolo (ε para las vacías).
import type { DiagramEdge, DiagramNode } from "../graphs/layout.ts"
import type { Automaton } from "./fa.ts"

export function automatonDiagram(automaton: Automaton): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
  return {
    nodes: automaton.states.map((state) => ({ id: state, start: state === automaton.start, final: automaton.accepting.includes(state) })),
    edges: automaton.transitions.map((transition) => ({ from: transition.from, to: transition.to, label: transition.symbol ?? "ε" })),
  }
}
