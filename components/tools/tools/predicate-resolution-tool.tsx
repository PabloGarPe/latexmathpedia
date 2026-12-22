"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { clauseText, MAX_FORMULAS, MAX_NODES, proveEntailment, type PredicateProblem, substText, type ResolutionNode, type SkolemResult, type Strategy } from "@/lib/tools/logic/predicate"

const STRATEGIES = [
  { value: "breadth", label: "A lo ancho (todas las parejas)" },
  { value: "support", label: "Conjunto soporte (parte de ¬ conclusión)" },
] as const

const DEFAULTS = {
  p: "forall X (hombre(X) -> mortal(X))\nhombre(socrates)",
  c: "mortal(socrates)",
  e: "breadth",
}

const SYMBOLS = [
  { symbol: "∀", title: "Para todo" },
  { symbol: "∃", title: "Existe" },
  { symbol: "¬", title: "Negación" },
  { symbol: "∧", title: "Conjunción (y)" },
  { symbol: "∨", title: "Disyunción (o)" },
  { symbol: "→", title: "Implicación" },
  { symbol: "↔", title: "Doble implicación" },
] as const

const mono = (text: string) => <span className="block text-left font-mono">{text}</span>

function originText(node: ResolutionNode) {
  switch (node.origin.kind) {
    case "input":
      return node.origin.label
    case "factor":
      return `Factor de ${node.origin.from}, ${substText(node.origin.mgu)}`
    default:
      return `Resolución de ${node.origin.from[0]} y ${node.origin.from[1]} (${node.origin.on}), ${substText(node.origin.mgu)}`
  }
}

export function PredicateResolutionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const strategy: Strategy = values.e === "support" ? "support" : "breadth"
  const outcome = useMemo(() => {
    const premises = values.p.split("\n").filter((line) => line.trim())
    return proveEntailment(premises, values.c, strategy)
  }, [values.p, values.c, strategy])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Premisas (una por línea)"
            value={values.p}
            onChange={(v) => setValue("p", v)}
            rows={6}
            hint={`Variables en mayúscula, el resto en minúscula. Cuantificadores: ∀ ∃ o forall, exists. Conectivas: ¬ ! · ∧ & · ∨ | · → -> · ↔ <->. Hasta ${MAX_FORMULAS} premisas; el cuantificador afecta a lo que le sigue inmediatamente (usa paréntesis).`}
          />
          <TextField label="Conclusión (opcional)" value={values.c} onChange={(v) => setValue("c", v)} hint="Vacía: se comprueba si las premisas son contradictorias." />
          <SymbolButtons label="Símbolos lógicos" symbols={SYMBOLS} onInsert={(symbol) => setValue("c", `${values.c}${symbol}`)} />
          <SelectField label="Estrategia" value={strategy} onChange={(v) => setValue("e", v)} options={STRATEGIES} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {outcome.ok ? <Results problem={outcome.value} hasConclusion={!!values.c.trim()} /> : <InvalidNotice>{outcome.error}</InvalidNotice>}
    </ToolLayout>
  )
}

function SkolemSteps({ title, skolem }: { title: string; skolem: SkolemResult }) {
  return (
    <Steps title={title}>
      <DataTable
        caption="De la fórmula a la forma de Skolem"
        columns={["Paso", "Fórmula"]}
        rows={skolem.steps.map((step, i) => ({ key: i, cells: [step.title, mono(step.text)] }))}
      />
      {skolem.skolem.length > 0 && (
        <p className="text-muted-foreground">
          {skolem.skolem.map((s) => `${s.replaces} ↦ ${s.arguments.length ? `${s.name}(${s.arguments.join(", ")})` : s.name}`).join(";  ")}
        </p>
      )}
      <p>
        Cláusulas: <span className="font-mono">{skolem.clauses.length ? skolem.clauses.map((clause) => `{${clauseText(clause)}}`).join(", ") : "ninguna (es una tautología)"}</span>
      </p>
    </Steps>
  )
}

function Results({ problem, hasConclusion }: { problem: PredicateProblem; hasConclusion: boolean }) {
  const { result } = problem
  const refutable = result.refutable
  const label = hasConclusion ? "¿Se sigue la conclusión?" : "¿Son contradictorias las premisas?"
  const value = refutable === true ? "Sí" : refutable === false ? "No" : "Sin decidir"
  const detail =
    refutable === true
      ? `Se llega a la cláusula vacía ☐ en ${result.proof!.length} cláusulas (se generaron ${result.generated}).`
      : refutable === false
        ? `Se saturó el conjunto con ${result.generated} cláusulas sin llegar a ☐: no es refutable${hasConclusion ? ", luego la conclusión no se sigue" : ""}.`
        : `Se cortó a las ${MAX_NODES} cláusulas sin llegar a ☐. La resolución en lógica de predicados puede no terminar: no se puede decidir.`
  return (
    <>
      <ResultCard label={label} value={value} detail={detail} />
      {refutable === null && <Callout tone="warning">Es el comportamiento esperado de una lógica semidecidible: si la conclusión se sigue, la resolución acaba por demostrarlo; si no, puede seguir generando cláusulas para siempre.</Callout>}
      <DataTable
        caption="Cláusulas de partida (premisas y negación de la conclusión, en forma clausal)"
        columns={["Nº", "Cláusula", "Procede de"]}
        rows={result.inputs.map((node) => ({ key: node.id, cells: [String(node.id), mono(clauseText(node.clause)), node.origin.kind === "input" ? node.origin.label : ""] }))}
      />
      {result.proof && (
        <DataTable
          caption="Refutación (numeración propia): solo las cláusulas que llevan a ☐, con sus unificadores"
          columns={["N.º", "Resolvente", "Cómo se obtiene"]}
          rows={result.proof.map((node) => ({ key: node.id, cells: [String(node.id), mono(clauseText(node.clause)), mono(originText(node))] }))}
        />
      )}
      {problem.premises.map((premise, i) => (
        <SkolemSteps key={i} title={`Forma de Skolem de la premisa ${i + 1}`} skolem={premise.skolem} />
      ))}
      {problem.negatedConclusion && <SkolemSteps title="Forma de Skolem de ¬ conclusión" skolem={problem.negatedConclusion.skolem} />}
    </>
  )
}
