"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Cells, Mono, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { factorize, gcdN, modN, primePowerTex } from "@/lib/tools/algebra/zn"
import { MAX_UNITS_MODULUS, orderOf, powerMod, powersOf, unitGroup } from "@/lib/tools/crypto/units"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { n: "13", g: "7" }

export function UnitGroupTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const n = parseIntegerIn(values.n, "n", 2, MAX_UNITS_MODULUS)
  const g = parseIntegerIn(values.g, "g", -1e6, 1e6)
  const common = n.ok && g.ok ? gcdN(modN(g.value, n.value), n.value) : 1
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Módulo n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <NumberField label="Elemento g" value={values.g} onChange={(v) => setValue("g", v)} error={!g.ok ? g.error : common !== 1 ? `g no es una unidad: mcd(g, n) = ${common}.` : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && g.ok && common === 1 ? <Results n={n.value} g={modN(g.value, n.value)} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ n, g }: { n: number; g: number }) {
  const group = useMemo(() => unitGroup(n), [n])
  const order = orderOf(g, n, group.phi)
  const powers = useMemo(() => powersOf(g, n), [g, n])
  const generates = order === group.phi
  const some = powers.slice(0, 200)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\langle ${g}\\rangle\\subseteq(\\mathbb{Z}/${n}\\mathbb{Z})^*`} />}
        label={`Orden de ${g} módulo ${n}`}
        value={order}
        detail={generates ? `Es una raíz primitiva: sus potencias dan las ${group.phi} unidades.` : `Genera un subgrupo de ${order} de las ${group.phi} unidades (el orden divide a φ(n), por el teorema de Lagrange).`}
      />
      <StatGrid>
        <Stat label="Unidades: φ(n)" value={group.phi} />
        <Stat label="¿Grupo cíclico?" value={group.cyclic ? "Sí" : "No"} />
        <Stat label="Raíces primitivas" value={group.generators.length} />
        <Stat label="Mayor orden: λ(n)" value={group.exponent} />
      </StatGrid>
      <Panel title={`Potencias de ${g}: g, g², g³… hasta llegar a 1`}>
        <Cells label={`Potencias de ${g} módulo ${n}`} values={some} />
        {powers.length > some.length && <p className="text-sm text-muted-foreground">Y {powers.length - some.length} más.</p>}
      </Panel>
      {group.phiFactors.length > 0 && (
        <DataTable
          caption={`Criterio sin calcular todas las potencias: g genera si g^(φ/q) ≠ 1 para cada primo q que divide a φ(n) = ${group.phi}`}
          columns={["Primo q", "Exponente φ/q", "g^(φ/q) mod n", "¿Es 1?"]}
          rows={group.phiFactors.map(({ p }) => {
            const value = powerMod(g, group.phi / p, n)
            return { key: p, highlighted: value === 1, cells: [p, group.phi / p, value, value === 1 ? "Sí: no genera" : "No"] }
          })}
        />
      )}
      <DataTable caption="Cuántos elementos hay de cada orden" columns={["Orden", "Elementos"]} rows={group.orders.map((o) => ({ key: o.order, highlighted: o.order === order, cells: [o.order, o.count] }))} moreLabel={`Ver los ${group.orders.length} órdenes`} />
      <DataTable caption="Orden de cada unidad" columns={["a", "Orden", "¿Genera?"]} rows={group.elements.map((e) => ({ key: e.a, highlighted: e.a === g, cells: [e.a, e.order, e.order === group.phi ? "Sí" : "No"] }))} moreLabel={`Ver las ${group.elements.length} unidades`} />
      {group.generators.length > 0 && (
        <Panel title="Raíces primitivas">
          <Mono>{group.generators.slice(0, 300).join(", ")}{group.generators.length > 300 ? "…" : ""}</Mono>
        </Panel>
      )}
      <Steps title="Por qué basta mirar los divisores primos">
        <MathBlock tex={`\\varphi(${n})=${group.phi}${group.phi > 1 ? `=${primePowerTex(factorize(group.phi))}` : ""}`} />
        <p>El orden de g divide a φ(n). Si no es φ(n), divide a φ(n)/q para algún primo q, y entonces g^(φ(n)/q) = 1. Con comprobar esos pocos exponentes se sabe si g genera.</p>
        <p>
          {group.cyclic ? `Al ser cíclico hay φ(φ(n)) = ${group.generators.length} raíces primitivas.` : `No hay raíces primitivas: ningún elemento pasa de orden ${group.exponent}.`} El grupo es cíclico solo si n es 2, 4, una potencia de un primo impar o el doble de una. Las bases se operan módulo n y los exponentes, módulo el orden.
        </p>
      </Steps>
    </>
  )
}
