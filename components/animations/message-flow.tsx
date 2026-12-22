import type { ReactNode } from "react"
import { parseFlow } from "@/lib/animations/message-flow"
import { splitFencedCode } from "./fenced-code"
import { MessageFlowPlayer } from "./lazy"

// Diagrama de mensajes entre participantes que se dibuja paso a paso (#632). El formato de las líneas está en
// `lib/animations/message-flow.ts`.
export function MessageFlow({ title, nodes, children }: { title: string; nodes: string; children: ReactNode }) {
  return <MessageFlowPlayer title={title} flow={parseFlow(nodes, splitFencedCode(children).blocks[0]?.code ?? "")} />
}
