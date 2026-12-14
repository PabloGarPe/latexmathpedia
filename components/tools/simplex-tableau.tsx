import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fractionText } from "@/lib/tools/algebra/fraction"
import { costText, prettyName, type SimplexResult, type SimplexStep } from "@/lib/tools/optimization/simplex"
import { cn } from "@/lib/utils"

const phaseTitle = (step: SimplexStep) => (step.phase === 1 ? "Fase 1" : step.phase === 2 ? "Fase 2" : null)
const minus = (text: string) => text.replace(/-/g, "−")
// «a2 ha salido…» → «a₂ ha salido…»
const pretty = (text: string) => text.replace(/\b([xsa])(\d+)\b/g, (_, letter: string, digits: string) => prettyName(`${letter}${digits}`))

// Una tabla del símplex: base, columnas, término independiente y cociente, con la columna que entra, la fila
// que sale y el pivote resaltados, y la fila de costes reducidos al final.
export function SimplexTableau({ step }: { step: SimplexStep }) {
  const showRatios = step.entering !== null
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="sticky left-0 z-10 bg-card">
              Base
            </TableHead>
            {step.columns.map((name, j) => (
              <TableHead key={name} scope="col" className={cn("text-right", j === step.entering && "bg-primary/15 text-foreground")}>
                {prettyName(name)}
                {j === step.entering && <span className="sr-only"> (entra)</span>}
              </TableHead>
            ))}
            <TableHead scope="col" className="text-right">
              b
            </TableHead>
            {showRatios && (
              <TableHead scope="col" className="text-right">
                Cociente
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {step.rows.map((row, i) => (
            <TableRow key={i} className={cn(i === step.leavingRow && "bg-destructive/5")}>
              <TableCell className={cn("sticky left-0 z-10 font-medium", i === step.leavingRow ? "bg-[color-mix(in_oklab,var(--destructive)_5%,var(--card))]" : "bg-card")}>
                {prettyName(step.basis[i])}
                {i === step.leavingRow && <span className="sr-only"> (sale)</span>}
              </TableCell>
              {row.map((value, j) => {
                const pivot = i === step.leavingRow && j === step.entering
                return (
                  <TableCell key={j} className={cn("text-right tabular-nums", j === step.entering && "bg-primary/10", pivot && "bg-primary/30 font-semibold ring-2 ring-primary ring-inset")}>
                    {minus(fractionText(value))}
                  </TableCell>
                )
              })}
              <TableCell className="text-right tabular-nums">{minus(fractionText(step.rhs[i]))}</TableCell>
              {showRatios && <TableCell className="text-right tabular-nums">{step.ratios[i] ? minus(fractionText(step.ratios[i]!)) : "—"}</TableCell>}
            </TableRow>
          ))}
          <TableRow className="border-t-2 bg-muted/40 font-medium">
            <TableCell className="sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))]">
              {step.reducedName.replace(/_j/g, "ⱼ")}
            </TableCell>
            {step.reduced.map((value, j) => (
              <TableCell key={j} className={cn("text-right tabular-nums", j === step.entering && "bg-primary/10")}>
                {minus(costText(value))}
              </TableCell>
            ))}
            <TableCell className="text-right tabular-nums">
              {step.valueName} = {minus(costText(step.value))}
            </TableCell>
            {showRatios && <TableCell />}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

function stepHeading(step: SimplexStep, index: number, result: SimplexResult) {
  const phase = phaseTitle(step)
  const last = index === result.steps.length - 1
  const parts: string[] = []
  if (step.entering !== null && step.leavingRow !== null) {
    parts.push(`entra ${prettyName(step.columns[step.entering])}, sale ${prettyName(step.basis[step.leavingRow])}, pivote ${minus(fractionText(step.rows[step.leavingRow][step.entering]))}`)
  } else if (step.entering !== null) {
    parts.push(`entra ${prettyName(step.columns[step.entering])}: no hay cociente`)
  } else if (last) {
    parts.push(result.status === "optimal" ? "tabla final" : "fin")
  } else {
    parts.push("óptimo de la fase")
  }
  return `${phase ? `${phase} · ` : ""}Tabla ${index + 1} — ${parts.join("; ")}`
}

// Todas las tablas del método, una tras otra, con los avisos de cada paso.
export function SimplexTables({ result }: { result: SimplexResult }) {
  return (
    <div className="space-y-4">
      {result.steps.map((step, index) => (
        <section key={index} className="space-y-2" aria-label={`Tabla ${index + 1}`}>
          <h3 className="text-sm font-semibold">{stepHeading(step, index, result)}</h3>
          {step.notes.map((note) => (
            <p key={note} className={cn("rounded-lg border p-2.5 text-sm", step.degenerate || /degenerad|Empate|cicla|límite/.test(note) ? "border-amber-500/50 bg-amber-500/10" : "bg-muted/40")}>
              {pretty(note)}
            </p>
          ))}
          <SimplexTableau step={step} />
        </section>
      ))}
    </div>
  )
}
