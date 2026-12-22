"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { SpanTex, vecTex } from "@/components/tools/tools/linalg-parts"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { affinePosition } from "@/lib/tools/algebra/subspaces"

const DEFAULTS = { p: "0 0 0", dv: "1 0 0", q: "0 1 0", dw: "0 0 1" }

export function AffineVarietiesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const p = parseMatrix(values.p, 6)
  const q = parseMatrix(values.q, 6)
  const dv = parseMatrix(values.dv, 6)
  const dw = parseMatrix(values.dw, 6)
  const sizes = [p, q, dv, dw].every((m) => m.ok) ? [p, q, dv, dw].map((m) => (m.ok ? m.value[0].length : 0)) : null
  const error = !p.ok ? p.error : !q.ok ? q.error : !dv.ok ? dv.error : !dw.ok ? dw.error : sizes && new Set(sizes).size !== 1 ? "Los puntos y las direcciones tienen que estar en el mismo ℝⁿ." : p.ok && p.value.length !== 1 ? "El punto de V es una sola fila." : q.ok && q.value.length !== 1 ? "El punto de W es una sola fila." : null
  const r = !error && p.ok && q.ok && dv.ok && dw.ok ? affinePosition(p.value[0], dv.value, q.value[0], dw.value) : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Punto de V" value={values.p} onChange={(x) => setValue("p", x)} error={p.ok ? null : p.error} hint="V = p + ⟨direcciones⟩, en ℝⁿ con n ≤ 6." />
          <TextAreaField label="Direcciones de V (una por línea)" value={values.dv} onChange={(x) => setValue("dv", x)} rows={3} error={dv.ok ? null : dv.error} />
          <TextField label="Punto de W" value={values.q} onChange={(x) => setValue("q", x)} error={q.ok ? null : q.error} />
          <TextAreaField label="Direcciones de W (una por línea)" value={values.dw} onChange={(x) => setValue("dw", x)} rows={3} error={dw.ok ? null : dw.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!r ? (
        <InvalidNotice>{error ?? ""}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label="Posición relativa de V y W"
            value={r.position === "una dentro de la otra" ? `Una contenida en la otra (${r.containment})` : r.position[0].toUpperCase() + r.position.slice(1)}
            detail={r.intersects ? `V ∩ W es ${r.dimIntersection === 0 ? "un punto" : `una variedad de dimensión ${r.dimIntersection}`}.` : r.position === "paralelas" ? "No se cortan y la dirección de una está contenida en la de la otra." : "No se cortan y ninguna dirección está contenida en la otra."}
          />
          {r.point && <MathBlock tex={`\\text{Punto de la intersección: }${vecTex(r.point)}`} />}
          {r.intersects && r.direction.length > 0 && <SpanTex vectors={r.direction} label="\\text{Dirección de }V\\cap W" />}
        </>
      )}
    </ToolLayout>
  )
}
