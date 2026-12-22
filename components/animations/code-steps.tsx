import { Children, isValidElement, type ReactNode } from "react"
import { codeToKeyedTokens } from "@shikijs/magic-move/core"
import { getSingletonHighlighter, type BundledLanguage } from "shiki"
import { diffLines } from "@/lib/animations/code-diff"
import { animationId } from "@/lib/animations/code-steps-source"
import { animateUml, parseUml, type UmlDiagram } from "@/lib/animations/uml"
import { splitFencedCode } from "./fenced-code"
import { CodeStepsPlayer } from "./lazy"

type StepProps = { title: string; children?: ReactNode }

// Un paso de `<CodeSteps>`: título, una explicación corta, el código tal como queda en ese paso y, si se quiere,
// su diagrama en un bloque ```uml. No se pinta solo: lo lee `CodeSteps`.
export function CodeStep(_props: StepProps): ReactNode {
  throw new Error("<CodeStep> va dentro de <CodeSteps>")
}

function readStep({ title, children }: StepProps) {
  const { blocks, rest } = splitFencedCode(children)
  const source = blocks.find((block) => block.lang !== "uml")
  if (!source) throw new Error(`Al paso «${title}» le falta el bloque de código`)
  return { title, note: rest, ...source, uml: blocks.find((block) => block.lang === "uml")?.code }
}

// Código que se transforma de un paso a otro (#632), con las líneas que cambian marcadas y, si algún paso trae
// bloque ```uml, el diagrama de clases al lado (#638). Es de servidor: Shiki colorea y dagre coloca aquí, y al
// navegador solo llega el resultado.
export async function CodeSteps({ title, file, source, large, children }: { title: string; file?: string; source?: string; large?: boolean; children: ReactNode }) {
  const steps = Children.toArray(children).flatMap((child) => (isValidElement<StepProps>(child) && child.props.title ? [readStep(child.props)] : []))
  if (steps.length === 0) throw new Error("<CodeSteps> no tiene ningún <CodeStep title=\"…\">")

  const themes = { light: "github-light", dark: "github-dark" } as const
  const langs = [...new Set(steps.map((step) => step.lang))]
  const highlighter = await getSingletonHighlighter({ themes: Object.values(themes), langs })
  const tokens = steps.map((step) => codeToKeyedTokens(highlighter, step.code, { lang: step.lang as BundledLanguage, themes, defaultColor: false }))

  // Un paso sin bloque ```uml conserva el diagrama del anterior.
  const diagrams: UmlDiagram[] = []
  for (const step of steps) diagrams.push(step.uml ? parseUml(step.uml) : (diagrams.at(-1) ?? { classes: [], relations: [] }))

  return (
    <CodeStepsPlayer
      title={title}
      href={source ? `/animacion/${source}/${animationId(title)}` : null}
      large={large}
      file={file ?? steps[0].lang}
      tokens={tokens}
      steps={steps.map((step, i) => ({ title: step.title, note: step.note, diff: diffLines(steps[i - 1]?.code ?? null, step.code) }))}
      uml={steps.some((step) => step.uml) ? animateUml(diagrams) : null}
    />
  )
}
