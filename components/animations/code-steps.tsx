import { Children, isValidElement, type ReactNode } from "react"
import { codeToKeyedTokens } from "@shikijs/magic-move/core"
import { getSingletonHighlighter, type BundledLanguage } from "shiki"
import { splitFencedCode } from "./fenced-code"
import { CodeStepsPlayer } from "./lazy"

type StepProps = { title: string; children?: ReactNode }

// Un paso de `<CodeSteps>`: título, una explicación corta y el código tal como queda en ese paso.
// No se pinta solo: lo lee `CodeSteps`.
export function CodeStep(_props: StepProps): ReactNode {
  throw new Error("<CodeStep> va dentro de <CodeSteps>")
}

// Código que se transforma de un paso a otro (#632). Es de servidor: Shiki colorea aquí y al navegador solo
// llegan los trozos ya coloreados, no el resaltador ni las gramáticas.
export async function CodeSteps({ title, children }: { title: string; children: ReactNode }) {
  const steps = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<StepProps>(child) || !child.props.title) return []
    return [{ title: child.props.title, ...splitFencedCode(child.props.children) }]
  })
  if (steps.length === 0) throw new Error("<CodeSteps> no tiene ningún <CodeStep title=\"…\">")

  const themes = { light: "github-light", dark: "github-dark" } as const
  const langs = [...new Set(steps.map((step) => step.lang))]
  const highlighter = await getSingletonHighlighter({ themes: Object.values(themes), langs })
  const tokens = steps.map((step) => codeToKeyedTokens(highlighter, step.code, { lang: step.lang as BundledLanguage, themes, defaultColor: false }))

  return (
    <CodeStepsPlayer
      title={title}
      tokens={tokens}
      steps={steps.map((step) => ({ title: step.title, note: step.rest, lines: step.code.split("\n").length }))}
    />
  )
}
