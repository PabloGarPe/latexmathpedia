"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DirectionField, type Curve } from "@/components/tools/direction-field"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionTex, isOne, isZero, neg as negF, parseFraction, sign, sub as subF, ONE, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { compileField, compileOfX, fieldFromNode, type Node } from "@/lib/tools/numeric/expression"
import { mul, num, pow, sub, variable } from "@/lib/tools/numeric/symbolic"
import { checkFactor, checkPotential, exactField, exactness, factorTex, homogeneity, linearField, nodeTex, riccati, riccatiField, separate } from "@/lib/tools/ode/first-order"
import { solutionFamily, type Agreement, type Window } from "@/lib/tools/ode/integrate"
import { parseReal } from "@/lib/tools/stats/inputs"

const KINDS = [
  { value: "separable", label: "Variables separadas" },
  { value: "homogenea", label: "Homogénea" },
  { value: "exacta", label: "Exacta / factor integrante" },
  { value: "lineal", label: "Lineal" },
  { value: "bernoulli", label: "Bernoulli" },
  { value: "riccati", label: "Riccati" },
] as const
type Kind = (typeof KINDS)[number]["value"]

const DEFAULTS = {
  tipo: "exacta",
  f: "x*y^2 / (1 + x^2)",
  M: "3x*y + y^2",
  N: "x^2 + x*y",
  mu: "",
  F: "",
  p: "1/x",
  q: "x^2",
  exp: "2",
  ra: "1",
  rb: "-2x",
  rc: "x^2 + 1",
  y1: "x",
  xa: "-3",
  xb: "3",
  ya: "-3",
  yb: "3",
}

type Values = typeof DEFAULTS

const VERDICT: Record<Agreement["verdict"], string> = { yes: "Sí", no: "No", unknown: "No se puede decidir" }

function Verdict({ check, yes, no }: { check: Agreement; yes: React.ReactNode; no: React.ReactNode }) {
  return <p className="text-sm">{check.verdict === "yes" ? yes : check.verdict === "no" ? no : "No hay suficientes puntos de la ventana donde la expresión esté definida para decidirlo."}</p>
}

export function FirstOrderTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const kind: Kind = KINDS.some((item) => item.value === values.tipo) ? (values.tipo as Kind) : "exacta"
  const xa = parseReal(values.xa, "x mín.")
  const xb = parseReal(values.xb, "x máx.")
  const ya = parseReal(values.ya, "y mín.")
  const yb = parseReal(values.yb, "y máx.")
  const xOrder = xa.ok && xb.ok && xa.value >= xb.value ? "Tiene que ser mayor que x mín." : null
  const yOrder = ya.ok && yb.ok && ya.value >= yb.value ? "Tiene que ser mayor que y mín." : null
  const window = useMemo<Window | null>(
    () => (xa.ok && xb.ok && ya.ok && yb.ok && !xOrder && !yOrder ? { x: [xa.value, xb.value], y: [ya.value, yb.value] } : null),
    // Los números salen de estos textos: así la ventana no cambia de identidad en cada render.
    [values.xa, values.xb, values.ya, values.yb],
  )

  const field = (key: keyof Values, label: string, hint?: string, ofX = false) => {
    const parsed = ofX ? compileOfX(values[key], `Escribe ${label}.`) : compileField(values[key], `Escribe ${label}.`)
    return { parsed, input: <TextField key={key} label={label} value={values[key]} onChange={(v) => setValue(key, v)} error={parsed.ok ? null : parsed.error} hint={hint} /> }
  }

  const inputs: React.ReactNode[] = []
  let results: React.ReactNode = null
  if (kind === "separable" || kind === "homogenea") {
    const f = field("f", "f(x, y) en y′ = f(x, y)", kind === "separable" ? "Ej.: x*y^2/(1 + x^2), -2x*y, y*cos(x)." : "Ej.: (x^2 + y^2)/(x*y), (y - x)/(y + x).")
    inputs.push(f.input)
    if (f.parsed.ok && window) results = kind === "separable" ? <SeparableResults f={f.parsed.value.node} window={window} /> : <HomogeneousResults f={f.parsed.value.node} window={window} />
  } else if (kind === "exacta") {
    const M = field("M", "M(x, y)")
    const N = field("N", "N(x, y)")
    // Opcionales: solo se interpretan si se escriben.
    const mu = values.mu.trim() ? compileField(values.mu) : null
    const F = values.F.trim() ? compileField(values.F) : null
    inputs.push(
      <p key="eq" className="text-sm text-muted-foreground">M(x, y) dx + N(x, y) dy = 0</p>,
      M.input,
      N.input,
      <TextField key="mu" label="Factor integrante μ (opcional)" value={values.mu} onChange={(v) => setValue("mu", v)} error={mu && !mu.ok ? mu.error : null} hint="Para comprobar el que hayas encontrado, p. ej. x." />,
      <TextField key="F" label="Función potencial F (opcional)" value={values.F} onChange={(v) => setValue("F", v)} error={F && !F.ok ? F.error : null} hint="Comprueba que F_x = μM y F_y = μN." />,
    )
    if (M.parsed.ok && N.parsed.ok && window && (!mu || mu.ok) && (!F || F.ok))
      results = <ExactResults M={M.parsed.value.node} N={N.parsed.value.node} mu={mu?.ok ? mu.value.node : null} F={F?.ok ? F.value.node : null} window={window} />
  } else if (kind === "lineal" || kind === "bernoulli") {
    const p = field("p", "p(x)", undefined, true)
    const q = field("q", "q(x)", undefined, true)
    const n = parseFraction(values.exp)
    const nError = kind !== "bernoulli" ? null : !n ? "n tiene que ser un número." : isZero(n) || isOne(n) ? "Con n = 0 o n = 1 la ecuación ya es lineal." : null
    inputs.push(<p key="eq" className="text-sm text-muted-foreground">{kind === "lineal" ? "y′ + p(x)·y = q(x)" : "y′ + p(x)·y = q(x)·yⁿ"}</p>, p.input, q.input)
    if (kind === "bernoulli") inputs.push(<NumberField key="exp" label="n" value={values.exp} onChange={(v) => setValue("exp", v)} error={nError} />)
    if (p.parsed.ok && q.parsed.ok && window && !nError)
      results = kind === "lineal" ? <LinearResults p={p.parsed.value.node} q={q.parsed.value.node} window={window} /> : <BernoulliResults p={p.parsed.value.node} q={q.parsed.value.node} n={n!} window={window} />
  } else {
    const a = field("ra", "a(x)", undefined, true)
    const b = field("rb", "b(x)", undefined, true)
    const c = field("rc", "c(x)", undefined, true)
    const y1 = field("y1", "Solución particular y₁(x)", "La que dé el enunciado o hayas encontrado probando.", true)
    inputs.push(<p key="eq" className="text-sm text-muted-foreground">y′ = a(x)·y² + b(x)·y + c(x)</p>, a.input, b.input, c.input, y1.input)
    if (a.parsed.ok && b.parsed.ok && c.parsed.ok && y1.parsed.ok && window) results = <RiccatiResults a={a.parsed.value.node} b={b.parsed.value.node} c={c.parsed.value.node} y1={y1.parsed.value.node} window={window} />
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Tipo de ecuación" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
          {inputs}
          <p className="text-sm font-medium">Ventana del dibujo y de las comprobaciones</p>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="x mín." value={values.xa} onChange={(v) => setValue("xa", v)} error={xa.ok ? null : xa.error} />
            <NumberField label="x máx." value={values.xb} onChange={(v) => setValue("xb", v)} error={xb.ok ? xOrder : xb.error} />
            <NumberField label="y mín." value={values.ya} onChange={(v) => setValue("ya", v)} error={ya.ok ? null : ya.error} />
            <NumberField label="y máx." value={values.yb} onChange={(v) => setValue("yb", v)} error={yb.ok ? yOrder : yb.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {results ?? <InvalidNotice />}
    </ToolLayout>
  )
}

// Campo de direcciones de y′ = F(x, y) con una familia de soluciones numéricas (y, si se da, una curva
// destacada).
function Family({ slope, window, highlight }: { slope: Node; window: Window; highlight?: { label: string; points: { x: number; y: number }[] } }) {
  const compiled = useMemo(() => fieldFromNode(slope), [slope])
  const curves: Curve[] = useMemo(() => {
    const family = solutionFamily(compiled.value, window).map((points, i) => ({ label: i === 0 ? "Soluciones (RK4)" : `s${i}`, points, className: "stroke-primary/70", legend: i === 0 }))
    return highlight ? [...family, { label: highlight.label, points: highlight.points, className: "stroke-emerald-600", dash: "6 4" }] : family
  }, [compiled, window, highlight])
  return <DirectionField field={compiled.value} curves={curves} window={window} label="Campo de direcciones con una familia de soluciones calculadas numéricamente" />
}

function ExactResults({ M, N, mu, F, window }: { M: Node; N: Node; mu: Node | null; F: Node | null; window: Window }) {
  const result = useMemo(() => exactness(M, N, window), [M, N, window])
  const factorCheck = useMemo(() => (mu ? checkFactor(mu, M, N, window) : null), [mu, M, N, window])
  const P = mu ? mul(mu, M) : M
  const Q = mu ? mul(mu, N) : N
  const potential = useMemo(() => (F ? checkPotential(F, P, Q, window) : null), [F, P, Q, window])
  const slope = useMemo(() => exactField(M, N), [M, N])
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\left(${nodeTex(M)}\\right)dx+\\left(${nodeTex(N)}\\right)dy=0`} />}
        label="¿Es exacta?"
        value={VERDICT[result.exact.verdict]}
        detail={result.exact.verdict === "yes" ? "∂M/∂y = ∂N/∂x: existe F con F_x = M y F_y = N, y la solución general es F(x, y) = C." : "∂M/∂y y ∂N/∂x no coinciden: hace falta un factor integrante."}
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Derivadas cruzadas</h2>
        <MathBlock tex={`\\frac{\\partial M}{\\partial y}=${nodeTex(result.My)},\\qquad \\frac{\\partial N}{\\partial x}=${nodeTex(result.Nx)}`} />
      </div>
      {result.exact.verdict !== "yes" && (
        <div className="space-y-2 rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Factor integrante</h2>
          <MathBlock tex={`\\frac{M_y-N_x}{N}=${nodeTex(result.factorX.g)}`} />
          <Verdict
            check={result.factorX.works}
            yes={<>Depende solo de x: hay un factor integrante <MathBlock tex="\mu(x)=e^{\int \frac{M_y-N_x}{N}\,dx}" display={false} />. Simplifica la fracción e integra.</>}
            no="Depende de y: no hay factor integrante que dependa solo de x."
          />
          <MathBlock tex={`\\frac{N_x-M_y}{M}=${nodeTex(result.factorY.g)}`} />
          <Verdict
            check={result.factorY.works}
            yes={<>Depende solo de y: hay un factor integrante <MathBlock tex="\mu(y)=e^{\int \frac{N_x-M_y}{M}\,dy}" display={false} />. Simplifica la fracción e integra.</>}
            no="Depende de x: no hay factor integrante que dependa solo de y."
          />
        </div>
      )}
      {factorCheck && (
        <p className="rounded-lg border p-3 text-sm">
          Con μ = <MathBlock tex={nodeTex(mu!)} display={false} />: {factorCheck.verdict === "yes" ? "μM dx + μN dy = 0 es exacta, así que μ es un factor integrante." : factorCheck.verdict === "no" ? "μM dx + μN dy = 0 no es exacta: ese μ no sirve." : "no se puede decidir en esta ventana."}
        </p>
      )}
      {potential && (
        <p className="rounded-lg border p-3 text-sm">
          Con F = <MathBlock tex={nodeTex(F!)} display={false} />:{" "}
          {potential.verdict === "yes" ? (
            <>
              F_x = {mu ? "μM" : "M"} y F_y = {mu ? "μN" : "N"}, así que la solución general es <MathBlock tex={`${nodeTex(F!)}=C`} display={false} />.
            </>
          ) : potential.verdict === "no" ? (
            `sus derivadas no coinciden con ${mu ? "μM y μN" : "M y N"}.`
          ) : (
            "no se puede decidir en esta ventana."
          )}
        </p>
      )}
      <Family slope={slope} window={window} />
      <Steps>
        <p>1. Se deriva M respecto de y y N respecto de x (derivación exacta, sin aproximar).</p>
        <p>2. La ecuación es exacta si las dos derivadas son iguales; se comprueba en 49 puntos de la ventana.</p>
        <p>3. Si no, se prueba si (M_y − N_x)/N depende solo de x o (N_x − M_y)/M solo de y: entonces hay un factor integrante de una sola variable.</p>
        <p>4. El dibujo es el campo y′ = −M/N con soluciones calculadas con Runge-Kutta: son las curvas de nivel F(x, y) = C.</p>
      </Steps>
    </>
  )
}

function SeparableResults({ f, window }: { f: Node; window: Window }) {
  const result = useMemo(() => separate(f, window), [f, window])
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${nodeTex(f)}`} />}
        label="¿Es de variables separadas?"
        value={VERDICT[result.numeric.verdict]}
        detail={result.numeric.verdict === "yes" ? "f(x, y) = g(x)·h(y): se pasa h(y) dividiendo y se integra cada lado." : result.numeric.verdict === "no" ? "f(x, y) no se puede escribir como g(x)·h(y)." : undefined}
      />
      {result.numeric.verdict === "yes" && result.split && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Separación</h2>
          <MathBlock tex={`g(x)=${nodeTex(result.split.g)},\\qquad h(y)=${nodeTex(result.split.h)}`} />
          <MathBlock tex={`\\int\\frac{dy}{${nodeTex(result.split.h)}}=\\int ${factorTex(result.split.g)}\\,dx+C`} />
          <p className="text-xs text-muted-foreground">Las rectas y = y₀ con h(y₀) = 0 también son soluciones (se pierden al dividir).</p>
        </div>
      )}
      {result.numeric.verdict === "yes" && !result.split && <p className="rounded-lg border p-3 text-sm">Es separable, pero tal como está escrita no se ve el producto: prueba a reescribirla (por ejemplo, e^(x+y) = e^x·e^y).</p>}
      <Family slope={f} window={window} />
      <Steps>
        <p>1. Se comprueba en puntos de la ventana que f(x, y)·f(x₀, y₀) = f(x, y₀)·f(x₀, y), que es lo que pasa cuando f = g(x)·h(y).</p>
        <p>2. Se separan los factores que dependen solo de x de los que dependen solo de y.</p>
      </Steps>
    </>
  )
}

function HomogeneousResults({ f, window }: { f: Node; window: Window }) {
  const result = useMemo(() => homogeneity(f, window), [f, window])
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${nodeTex(f)}`} />}
        label="¿Es homogénea?"
        value={VERDICT[result.check.verdict]}
        detail={result.check.verdict === "yes" ? "f(λx, λy) = f(x, y): con y = ux pasa a ser de variables separadas." : result.check.verdict === "no" ? "f(λx, λy) ≠ f(x, y) para algún λ > 0." : undefined}
      />
      {result.check.verdict === "yes" && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Cambio y = ux</h2>
          <MathBlock tex={`y'=u+xu'\\ \\Rightarrow\\ xu'=f(1,u)-u=${nodeTex(result.separated)}`} />
          <MathBlock tex={`\\int\\frac{du}{${nodeTex(result.separated)}}=\\int\\frac{dx}{x}=\\ln|x|+C`} />
          <p className="text-xs text-muted-foreground">Al final se deshace el cambio con u = y/x. Los u₀ con f(1, u₀) = u₀ dan las rectas y = u₀x, que también son soluciones.</p>
        </div>
      )}
      <Family slope={f} window={window} />
      <Steps>
        <p>1. Se comprueba en puntos de la ventana que f(λx, λy) = f(x, y) para λ = 2, ½ y 3,7.</p>
        <MathBlock tex={`f(1,u)=${nodeTex(result.reduced)}`} />
      </Steps>
    </>
  )
}

function LinearResults({ p, q, window }: { p: Node; q: Node; window: Window }) {
  const slope = useMemo(() => linearField(p, q), [p, q])
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'+${factorTex(p)}\\,y=${nodeTex(q)}`} />}
        label="Factor integrante"
        value={<MathBlock tex={`\\mu(x)=e^{\\int ${factorTex(p)}\\,dx}`} display={false} />}
        detail="Al multiplicar por μ, el lado izquierdo es la derivada de μ·y."
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Ecuación resultante</h2>
        <MathBlock tex={`\\big(\\mu(x)\\,y\\big)'=\\mu(x)\\,${factorTex(q)}`} />
        <MathBlock tex={`y(x)=\\frac{1}{\\mu(x)}\\left(\\int \\mu(x)\\,${factorTex(q)}\\,dx+C\\right)`} />
      </div>
      <Family slope={slope} window={window} />
      <Steps>
        <p>1. μ′ = p·μ, así que (μy)′ = μy′ + μpy = μ(y′ + py) = μq.</p>
        <p>2. Se integra: μy = ∫μq dx + C, y se despeja y. Las primitivas quedan para ti.</p>
      </Steps>
    </>
  )
}

function coefficientTimes(c: Fraction, expression: string) {
  if (isOne(c)) return expression
  if (isOne(negF(c))) return `-${expression}`
  return `${fractionTex(c)}${expression}`
}

function BernoulliResults({ p, q, n, window }: { p: Node; q: Node; n: Fraction; window: Window }) {
  const k = subF(ONE, n)
  const slope = useMemo(() => sub(mul(q, pow(variable("y"), num(toNumber(n)))), mul(p, variable("y"))), [p, q, n])
  const nTex = fractionTex(n)
  const kTex = fractionTex(k)
  const zero = sign(n) > 0
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'+${factorTex(p)}\\,y=${factorTex(q)}\\,y^{${nTex}}`} />}
        label="Cambio de variable"
        value={<MathBlock tex={`z=y^{1-n}=y^{${kTex}}`} display={false} />}
        detail="Con él, la ecuación de Bernoulli pasa a ser lineal en z."
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Ecuación lineal resultante</h2>
        <MathBlock tex={`z'+${coefficientTimes(k, factorTex(p))}\\,z=${coefficientTimes(k, factorTex(q))}`} />
        <p className="text-xs text-muted-foreground">
          Se resuelve como lineal y se deshace el cambio: y = z^(1/(1−n)).{zero ? " Con n > 0, y = 0 también es solución." : ""}
        </p>
      </div>
      <Family slope={slope} window={window} />
      <Steps>
        <p>1. Se divide entre yⁿ: y⁻ⁿy′ + p·y¹⁻ⁿ = q.</p>
        <p>
          2. Con z = y¹⁻ⁿ, z′ = (1 − n)y⁻ⁿy′, así que z′/(1 − n) + p·z = q; al multiplicar por <MathBlock tex={`1-n=${kTex}`} display={false} />:
        </p>
        <MathBlock tex={`z'+(1-n)\\,p(x)\\,z=(1-n)\\,q(x)`} />
      </Steps>
    </>
  )
}

function RiccatiResults({ a, b, c, y1, window }: { a: Node; b: Node; c: Node; y1: Node; window: Window }) {
  const result = useMemo(() => riccati(a, b, c, y1, window), [a, b, c, y1, window])
  const slope = useMemo(() => riccatiField(a, b, c), [a, b, c])
  const particular = useMemo(() => {
    const compiled = fieldFromNode(y1)
    const [xa, xb] = window.x
    return { label: "y₁ (la particular)", points: Array.from({ length: 201 }, (_, i) => ({ x: xa + ((xb - xa) * i) / 200, y: compiled.value(xa + ((xb - xa) * i) / 200, 0) })) }
  }, [y1, window])
  const k = nodeTex(result.linearCoefficient)
  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${factorTex(a)}\\,y^2+${factorTex(b)}\\,y+${factorTex(c)},\\qquad y_1=${nodeTex(y1)}`} />}
        label="¿y₁ es solución?"
        value={VERDICT[result.isSolution.verdict]}
        detail={result.isSolution.verdict === "yes" ? "y₁′ = a·y₁² + b·y₁ + c en toda la ventana: se puede usar para reducir la ecuación." : result.isSolution.verdict === "no" ? "y₁ no cumple la ecuación: los cambios de abajo no sirven con ella." : undefined}
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Cambios de variable</h2>
        <p className="text-sm">
          Con <MathBlock tex="y=y_1+\frac{1}{z}" display={false} />, lineal:
        </p>
        <MathBlock tex={`z'=-\\left(${k}\\right)z-${factorTex(a)}`} />
        <p className="text-sm">
          Con <MathBlock tex="y=y_1+u" display={false} />, de Bernoulli con n = 2:
        </p>
        <MathBlock tex={`u'=\\left(${k}\\right)u+${factorTex(a)}\\,u^2`} />
      </div>
      <Family slope={slope} window={window} highlight={particular} />
      <Steps>
        <p>1. Se comprueba y₁ en puntos de la ventana, derivándola de forma exacta.</p>
        <MathBlock tex={`b+2ay_1=${k}`} />
        <p>2. Al sustituir y = y₁ + 1/z, los términos de y₁ se cancelan porque es solución y queda z′ = −(b + 2ay₁)z − a.</p>
      </Steps>
    </>
  )
}
