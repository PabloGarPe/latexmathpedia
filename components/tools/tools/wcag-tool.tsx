"use client"

import { useId, useMemo } from "react"
import { ArrowLeftRight, Check, X } from "lucide-react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { checks, contrastRatio, DEFICIENCIES, flatten, hex, nearestPassing, parseColor, simulate, type ParsedColor, type Rgb } from "@/lib/tools/color/wcag"
import { formatNumber } from "@/lib/tools/format"
import { cn } from "@/lib/utils"

const DEFAULTS = { fg: "#767676", bg: "#ffffff", meta: "4.5" }
const TARGETS = [
  { value: "4.5", label: "AA texto normal (4,5)" },
  { value: "3", label: "AA texto grande y componentes (3)" },
  { value: "7", label: "AAA texto normal (7)" },
]

const ratioText = (ratio: number) => `${formatNumber(Math.floor(ratio * 100) / 100, 2)}:1`

function ColorField({ label, value, onChange, error, resolved }: { label: string; value: string; onChange: (value: string) => void; error: string | null; resolved: Rgb | null }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-msg` : undefined}
        />
        <input
          type="color"
          aria-label={`Elegir ${label.toLowerCase()} con el selector de color`}
          value={resolved ? hex(resolved) : "#000000"}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5"
        />
      </div>
      {error && (
        <p id={`${id}-msg`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function WcagTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const fg = useMemo(() => parseColor(values.fg), [values.fg])
  const bg = useMemo(() => parseColor(values.bg), [values.bg])
  const target = values.meta === "3" ? 3 : values.meta === "7" ? 7 : 4.5

  // El fondo con transparencia se pinta sobre blanco y el texto sobre el fondo.
  const colors = useMemo(() => {
    if (!fg.ok || !bg.ok) return null
    const background = flatten(bg.value, { r: 255, g: 255, b: 255 })
    return { fg: flatten(fg.value, background), bg: background, translucent: fg.value.alpha < 1 || bg.value.alpha < 1 }
  }, [fg, bg])

  const swap = () => {
    setValue("fg", values.bg)
    setValue("bg", values.fg)
  }

  return (
    <ToolLayout
      inputs={
        <>
          <ColorField label="Color del texto" value={values.fg} onChange={(v) => setValue("fg", v)} error={fg.ok ? null : fg.error} resolved={colors?.fg ?? (fg.ok ? fg.value.rgb : null)} />
          <ColorField label="Color del fondo" value={values.bg} onChange={(v) => setValue("bg", v)} error={bg.ok ? null : bg.error} resolved={colors?.bg ?? (bg.ok ? bg.value.rgb : null)} />
          <Button type="button" variant="outline" size="sm" onClick={swap} className="cursor-pointer">
            <ArrowLeftRight aria-hidden="true" />
            Intercambiar
          </Button>
          <SelectField label="Nivel que quieres alcanzar" value={target === 3 ? "3" : target === 7 ? "7" : "4.5"} onChange={(v) => setValue("meta", v)} options={TARGETS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {colors ? <Results fg={colors.fg} bg={colors.bg} target={target} translucent={colors.translucent} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Sample({ fg, bg, className, children }: { fg: Rgb; bg: Rgb; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-lg border p-3", className)} style={{ color: hex(fg), backgroundColor: hex(bg) }}>
      {children}
    </div>
  )
}

function Results({ fg, bg, target, translucent }: { fg: Rgb; bg: Rgb; target: number; translucent: boolean }) {
  const ratio = contrastRatio(fg, bg)
  const rows = checks(ratio)
  const forText = useMemo(() => nearestPassing(fg, bg, target), [fg, bg, target])
  const forBackground = useMemo(() => nearestPassing(bg, fg, target), [fg, bg, target])
  const passes = ratio >= target
  const targetText = String(target).replace(".", ",")
  const simulations = useMemo(
    () =>
      DEFICIENCIES.map((kind) => {
        const f = simulate(fg, kind.value)
        const b = simulate(bg, kind.value)
        return { ...kind, fg: f, bg: b, ratio: contrastRatio(f, b) }
      }),
    [fg, bg],
  )

  return (
    <>
      <ResultCard
        label="Relación de contraste"
        value={ratioText(ratio)}
        statement={
          <span className="font-mono text-sm">
            {hex(fg)} sobre {hex(bg)}
          </span>
        }
        detail={translucent ? "Los colores con transparencia se han pintado sobre el fondo (y el fondo sobre blanco)." : "La razón se trunca a dos decimales: 4,499 se muestra como 4,49 y no llega al 4,5."}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Sample fg={fg} bg={bg}>
          <p className="text-base">Texto normal de 16 px: la rápida zorra marrón salta.</p>
        </Sample>
        <Sample fg={fg} bg={bg}>
          <p className="text-2xl font-bold">Texto grande de 24 px</p>
        </Sample>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2" aria-label="Veredictos">
        {rows.map((row) => (
          <li key={row.id} className={cn("flex items-center gap-2.5 rounded-lg border p-2.5 text-sm", row.pass ? "border-emerald-500/40 bg-emerald-500/8" : "border-destructive/40 bg-destructive/6")}>
            {row.pass ? <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> : <X className="size-4 shrink-0 text-destructive" aria-hidden="true" />}
            <span className="min-w-0 flex-1">{row.label}</span>
            <span className="text-xs text-muted-foreground tabular-nums">≥ {formatNumber(row.threshold, 2)}</span>
            <span className="font-medium">{row.pass ? "Cumple" : "No cumple"}</span>
          </li>
        ))}
      </ul>
      <section className="space-y-2.5" aria-label="Colores cercanos que cumplen">
        <h3 className="text-sm font-medium">{passes ? "Ya cumple el nivel elegido" : `El color más cercano que cumple (${targetText}:1)`}</h3>
        {passes ? (
          <p className="text-sm text-muted-foreground">No hace falta cambiar nada para llegar a {targetText}.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Suggestion title="Cambiando el texto" suggestion={forText} fg={forText?.rgb ?? fg} bg={bg} />
            <Suggestion title="Cambiando el fondo" suggestion={forBackground} fg={fg} bg={forBackground?.rgb ?? bg} />
          </div>
        )}
        {!passes && <p className="text-xs text-muted-foreground">Se conserva el tono y la saturación y solo se mueve la luminosidad (en OKLCH), lo mínimo para llegar al umbral.</p>}
      </section>
      <section className="space-y-2.5" aria-label="Simulación de daltonismo">
        <h3 className="text-sm font-medium">Cómo lo verían con daltonismo</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {simulations.map((item) => (
            <div key={item.value} className="space-y-1.5">
              <Sample fg={item.fg} bg={item.bg} className="text-center">
                <span className="text-lg font-semibold">Aa</span>
              </Sample>
              <div className="text-xs">
                <span className="font-medium">{item.label}</span> <span className="text-muted-foreground">({item.description})</span>
                <div className="tabular-nums">
                  Contraste {ratioText(item.ratio)}
                  {item.ratio < ratio - 0.5 && <span className="text-destructive"> · baja respecto a {ratioText(ratio)}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function Suggestion({ title, suggestion, fg, bg }: { title: string; suggestion: { rgb: Rgb; ratio: number } | null; fg: Rgb; bg: Rgb }) {
  return (
    <div className="space-y-1.5">
      <Sample fg={fg} bg={bg}>
        {suggestion ? <p className="text-base">Así quedaría el texto.</p> : <p className="text-sm">Ninguna luminosidad de este tono llega al umbral.</p>}
      </Sample>
      <div className="text-xs">
        <span className="font-medium">{title}</span>
        {suggestion && (
          <div className="tabular-nums">
            <code className="font-mono">{hex(suggestion.rgb)}</code> · contraste {ratioText(suggestion.ratio)}
          </div>
        )}
      </div>
    </div>
  )
}
