"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyze, candidateKeys, closure, decomposeBcnf, formatFd, formatSet, minimalCover, parseSchema, projectFds, synthesize3nf, type Schema } from "@/lib/tools/db/normalization"

const DEFAULTS = { attrs: "A B C D E", fds: "A -> B C\nC D -> E\nB -> D\nE -> A", cierre: "A", desc: "3nf" }
const METHODS = [
  { value: "3nf", label: "Síntesis en 3FN (conserva dependencias)" },
  { value: "bcnf", label: "Descomposición en BCNF (sin pérdida de datos)" },
] as const
const FORM_LABEL = { "1FN": "1FN", "2FN": "2FN", "3FN": "3FN", BCNF: "BCNF" } as const

export function NormalizationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const schema = parseSchema(values.attrs, values.fds)
  const method = values.desc === "bcnf" ? "bcnf" : "3nf"
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Atributos de la relación" value={values.attrs} onChange={(v) => setValue("attrs", v)} error={!schema.ok && schema.field === "attrs" ? schema.error : null} hint="Separados por espacios, o pegados si son de una letra («ABCDE»)." />
          <TextAreaField label="Dependencias funcionales" value={values.fds} onChange={(v) => setValue("fds", v)} error={!schema.ok && schema.field !== "attrs" ? schema.error : null} hint="Una por línea: «A B -> C D»." rows={6} />
          <TextField label="Calcular el cierre de" value={values.cierre} onChange={(v) => setValue("cierre", v)} hint="Atributos separados por espacios (opcional)." />
          <SelectField label="Descomponer con" value={method} onChange={(v) => setValue("desc", v)} options={METHODS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {schema.ok ? <Results schema={schema.value} closureText={values.cierre} method={method} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ schema, closureText, method }: { schema: Schema; closureText: string; method: "3nf" | "bcnf" }) {
  const { attrs, fds } = schema
  const n = attrs.length
  const analysis = analyze(n, fds, attrs)
  const { cover, steps } = minimalCover(fds, n)
  const keys = candidateKeys(n, fds)
  const decomposition = method === "3nf" ? synthesize3nf(n, fds, attrs) : decomposeBcnf(n, fds, attrs)

  // Cierre pedido: se aceptan nombres separados por espacios o letras pegadas.
  const tokens = closureText.split(/[\s,;]+/).filter(Boolean)
  const names = tokens.length === 1 && !attrs.includes(tokens[0]) ? tokens[0].split("") : tokens
  const unknown = names.find((name) => !attrs.includes(name))
  const query = names.reduce((mask, name) => (attrs.includes(name) ? mask | (1 << attrs.indexOf(name)) : mask), 0)

  const badFds = analysis.form === "BCNF" ? [] : analysis.form === "3FN" ? analysis.violatesBcnf : analysis.form === "2FN" ? analysis.violates3nf : analysis.violates2nf
  const next = { "1FN": "2FN", "2FN": "3FN", "3FN": "BCNF", BCNF: "" }[analysis.form]

  return (
    <>
      <ResultCard
        label="Forma normal más alta"
        value={FORM_LABEL[analysis.form]}
        detail={`${keys.length === 1 ? "Clave candidata" : "Claves candidatas"}: ${keys.map((k) => formatSet(k, attrs)).join(" · ")}`}
      />
      {badFds.length > 0 && (
        <Callout tone="warning">
          <strong>No está en {next}.</strong> {badFds.map((v) => `${formatFd(v.fd, attrs)}: ${v.reason}`).join(". ")}.
        </Callout>
      )}
      <StatGrid>
        <Stat label="Atributos primos" value={analysis.prime ? formatSet(analysis.prime, attrs) : "—"} />
        <Stat label="No primos" value={formatSet(analysis.closureOfKeys & ~analysis.prime, attrs) || "—"} />
        <Stat label="Dependencias" value={`${fds.length} dadas · ${cover.length} en el recubrimiento`} />
      </StatGrid>
      {names.length > 0 && !unknown && (
        <Callout>
          Cierre de {formatSet(query, attrs)}: <strong>{formatSet(closure(query, fds), attrs)}</strong>
          {closure(query, fds) === analysis.closureOfKeys ? " (es superclave)" : ""}.
        </Callout>
      )}
      {unknown && <Callout tone="warning">«{unknown}» no es un atributo de la relación.</Callout>}
      <DataTable
        caption="Claves candidatas y su cierre"
        columns={["Clave", "Cierre", "Tamaño"]}
        rows={keys.map((k) => ({ key: k, cells: [formatSet(k, attrs), formatSet(closure(k, fds), attrs), String(attrs.filter((_, i) => k & (1 << i)).length)] }))}
      />
      <Steps title="Recubrimiento mínimo, paso a paso">
        {steps.map((step) => (
          <div key={step.description}>
            <p className="font-medium">{step.description}</p>
            <p className="text-muted-foreground">{step.fds.map((fd) => formatFd(fd, attrs)).join(" · ") || "(vacío)"}</p>
          </div>
        ))}
      </Steps>
      <DataTable
        caption={method === "3nf" ? "Síntesis en 3FN: relaciones resultantes y las dependencias que valen en cada una" : "Descomposición en BCNF: relaciones resultantes y las dependencias que valen en cada una"}
        columns={["Relación", "Atributos", "Dependencias proyectadas"]}
        rows={decomposition.schemas.map((r, i) => ({
          key: r,
          cells: [`R${i + 1}`, formatSet(r, attrs), minimalCover(projectFds(fds, r), n).cover.map((fd) => formatFd(fd, attrs)).join(" · ") || "—"],
        }))}
      />
      <Steps title="Cómo se ha obtenido">
        {decomposition.description.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </Steps>
      <Callout tone={decomposition.preservesDependencies ? "info" : "warning"}>
        {decomposition.preservesDependencies ? "Conserva todas las dependencias funcionales." : `No conserva: ${decomposition.lostFds.map((fd) => formatFd(fd, attrs)).join(", ")}.`} No pierde datos al reunir las relaciones con la reunión natural.
      </Callout>
    </>
  )
}
