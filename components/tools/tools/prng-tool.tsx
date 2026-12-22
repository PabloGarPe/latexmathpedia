"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Bytes, Mono, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { factorize, gcdN, isPrime } from "@/lib/tools/algebra/zn"
import { bytesToBits, parseHex } from "@/lib/tools/crypto/bytes"
import { inverseMod } from "@/lib/tools/crypto/classical"
import { berlekampMassey, type Bit } from "@/lib/tools/crypto/lfsr"
import { bbs, chacha20, chachaBlock, crackLcg, lcg, MAX_MODULUS, rc4, recurrence, statisticalTests } from "@/lib/tools/crypto/prng"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const GENERATORS = [
  { value: "lcg", label: "Congruencia lineal" },
  { value: "bbs", label: "Blum-Blum-Shub" },
  { value: "rc4", label: "RC4" },
  { value: "chacha", label: "ChaCha20" },
] as const

const DEFAULTS = {
  gen: "chacha", a: "17", c: "43", n: "101", x0: "27", pq: "209", s: "3", bits: "512",
  rc4: "4b 65 79", clave: "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f", nonce: "000000090000004a00000000", contador: "1",
}

export function PrngTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const gen = GENERATORS.find((g) => g.value === values.gen)?.value ?? "chacha"
  const n = parseIntegerIn(values.n, "N", 2, MAX_MODULUS)
  const a = parseIntegerIn(values.a, "a", 0, MAX_MODULUS)
  const c = parseIntegerIn(values.c, "c", 0, MAX_MODULUS)
  const x0 = parseIntegerIn(values.x0, "La semilla", 0, MAX_MODULUS)
  const pq = parseIntegerIn(values.pq, "N", 6, MAX_MODULUS)
  const s = parseIntegerIn(values.s, "La semilla", 1, MAX_MODULUS)
  const length = parseIntegerIn(values.bits, "Los bits", 16, 4096)
  const rcKey = parseHex(values.rc4, "La clave", undefined, 256)
  const key = parseHex(values.clave, "La clave", [32])
  const nonce = parseHex(values.nonce, "El nonce", [12])
  const counter = parseIntegerIn(values.contador, "El contador", 0, 2 ** 32 - 1)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Generador" value={gen} onChange={(v) => setValue("gen", v)} options={GENERATORS} />
          {gen === "lcg" && (
            <>
              <NumberField label="Multiplicador a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
              <NumberField label="Incremento c" value={values.c} onChange={(v) => setValue("c", v)} error={c.ok ? null : c.error} />
              <NumberField label="Módulo N" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
              <NumberField label="Semilla x₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
            </>
          )}
          {gen === "bbs" && (
            <>
              <NumberField label="N = p·q" value={values.pq} onChange={(v) => setValue("pq", v)} error={pq.ok ? null : pq.error} hint="p y q primos que den resto 3 al dividir entre 4: 209 = 11 · 19." />
              <NumberField label="Semilla x₀" value={values.s} onChange={(v) => setValue("s", v)} error={s.ok ? null : s.error} />
            </>
          )}
          {gen === "rc4" && <TextField label="Clave (hexadecimal)" value={values.rc4} onChange={(v) => setValue("rc4", v)} error={rcKey.ok ? null : rcKey.error} hint="4b 65 79 es «Key». Entre 5 y 256 bytes en la práctica." />}
          {gen === "chacha" && (
            <>
              <TextField label="Clave de 32 bytes" value={values.clave} onChange={(v) => setValue("clave", v)} error={key.ok ? null : key.error} />
              <TextField label="Nonce de 12 bytes" value={values.nonce} onChange={(v) => setValue("nonce", v)} error={nonce.ok ? null : nonce.error} />
              <NumberField label="Contador" value={values.contador} onChange={(v) => setValue("contador", v)} error={counter.ok ? null : counter.error} />
            </>
          )}
          <NumberField label="Bits que se generan" value={values.bits} onChange={(v) => setValue("bits", v)} error={length.ok ? null : length.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!length.ok ? (
        <InvalidNotice />
      ) : gen === "lcg" ? (
        a.ok && c.ok && n.ok && x0.ok ? <LcgResults a={a.value} c={c.value} n={n.value} seed={x0.value % n.value} length={length.value} /> : <InvalidNotice />
      ) : gen === "bbs" ? (
        pq.ok && s.ok ? <BbsResults n={pq.value} seed={s.value % pq.value} length={length.value} /> : <InvalidNotice />
      ) : gen === "rc4" ? (
        rcKey.ok ? <Rc4Results secret={rcKey.value} length={length.value} /> : <InvalidNotice />
      ) : key.ok && nonce.ok && counter.ok ? (
        <ChaChaResults secret={key.value} nonce={nonce.value} counter={counter.value} length={length.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function BitTests({ bits }: { bits: Bit[] }) {
  const sample = bits.slice(0, 1024)
  const complexity = useMemo(() => berlekampMassey(sample).complexity, [sample.join("")]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <DataTable
      caption={`Pruebas estadísticas con ${bits.length} bits`}
      columns={["Prueba", "Valor", "Límite", "¿Pasa?"]}
      rows={[
        ...statisticalTests(bits).map((t) => ({ key: t.label, cells: [t.label, `${t.count}${t.expected ? ` (se esperan ${formatNumber(t.expected, 4)})` : ""}`, `± ${formatNumber(t.margin, 4)}`, t.passes ? "Sí" : "No"] })),
        { key: "L", cells: [`Complejidad lineal${bits.length > 1024 ? " (1024 primeros bits)" : ""}`, complexity, `≈ ${sample.length / 2}`, complexity > 0.4 * sample.length ? "Sí" : "No"] },
      ]}
    />
  )
}

const Sequence = ({ bits }: { bits: Bit[] }) => (
  <Panel title="Bits generados">
    <Mono>{bits.slice(0, 512).join("")}{bits.length > 512 ? "…" : ""}</Mono>
  </Panel>
)

function LcgResults({ a, c, n, seed, length }: { a: number; c: number; n: number; seed: number; length: number }) {
  const result = useMemo(() => recurrence(lcg(a, c, n), seed, length), [a, c, n, seed, length])
  const [x1, x2, x3] = result.states
  const broken = isPrime(n) ? crackLcg([x1, x2, x3], n, inverseMod) : null
  const primes = factorize(n).map((f) => f.p)
  const full = gcdN(c, n) === 1 && primes.every((p) => (a - 1) % p === 0) && (n % 4 !== 0 || (a - 1) % 4 === 0)
  return (
    <>
      <ResultCard statement={<MathBlock tex={`x_{i+1}=${a}\\,x_i+${c}\\bmod ${n}`} />} label="Período" value={result.period ?? "Más de dos millones"} detail={full ? `Es el máximo, N = ${n}: se cumplen las condiciones de Hull-Dobell.` : `No llega a N = ${n}: para eso c tiene que ser primo con N y a − 1 múltiplo de sus factores primos (y de 4, si N lo es).`} />
      <DataTable caption="Estados y bit que sale (el menos significativo)" columns={["i", "xᵢ", "Bit"]} rows={result.states.slice(0, 40).map((x, i) => ({ key: i, cells: [i + 1, x, x % 2] }))} moreLabel="Ver 40 estados" />
      <Sequence bits={result.bits} />
      <BitTests bits={result.bits} />
      <Callout tone="warning">
        {broken ? `Con tres salidas seguidas (${x1}, ${x2} y ${x3}) y sabiendo N se despejan a = ${broken.a} y c = ${broken.c}: el generador queda roto.` : "Con unas pocas salidas completas seguidas se despejan a y c resolviendo un sistema lineal módulo N."} Vale para simular, nunca para cifrar.
      </Callout>
    </>
  )
}

function BbsResults({ n, seed, length }: { n: number; seed: number; length: number }) {
  const result = useMemo(() => recurrence(bbs(n), seed, length), [n, seed, length])
  const factors = factorize(n)
  const blum = factors.length === 2 && factors.every((f) => f.e === 1 && f.p % 4 === 3)
  const coprime = gcdN(seed, n) === 1
  return (
    <>
      <ResultCard statement={<MathBlock tex={`x_{i+1}=x_i^2\\bmod ${n}`} />} label="Período" value={result.period ?? "Más de dos millones"} detail={result.preperiod ? `Tras ${result.preperiod} valores que no se repiten.` : "Con la semilla en el ciclo desde el principio."} />
      {(!blum || !coprime) && <Callout tone="warning">{!blum ? `${n} no es producto de dos primos distintos que den resto 3 módulo 4, que es lo que pide el generador.` : `La semilla y N tienen un factor común (${gcdN(seed, n)}): hay que cambiarla.`}</Callout>}
      <DataTable caption="Estados y bit que sale (el menos significativo)" columns={["i", "xᵢ", "Bit"]} rows={result.states.slice(0, 40).map((x, i) => ({ key: i, cells: [i + 1, x, x % 2] }))} moreLabel="Ver 40 estados" />
      <Sequence bits={result.bits} />
      <BitTests bits={result.bits} />
      <Steps title="Seguro, pero lento">
        <p>Predecir el siguiente bit con ventaja apreciable permitiría factorizar N, así que es seguro si factorizar es difícil. A cambio hace un cuadrado módulo un número de miles de bits por cada bit de salida. Con un N pequeño como este el período es muy corto.</p>
      </Steps>
    </>
  )
}

function Rc4Results({ secret, length }: { secret: number[]; length: number }) {
  const id = secret.join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo(() => rc4(secret, Math.ceil(length / 8)), [id, length])
  const bits = Array.from(bytesToBits(result.keystream), Number) as Bit[]
  const hex = (x: number) => x.toString(16).padStart(2, "0")
  return (
    <>
      <ResultCard label="Primeros bytes de la clave en flujo" value={<Bytes bytes={result.keystream.slice(0, 16)} />} detail="Se suma con XOR al mensaje, byte a byte." />
      <Panel title="La caja S tras mezclar la clave (256 bytes)">
        <Mono className="text-xs">{result.box.map(hex).join(" ")}</Mono>
      </Panel>
      <DataTable
        caption="Generación: i avanza de uno en uno, j ← j + S[i], se intercambian S[i] y S[j] y sale S[S[i] + S[j]]"
        columns={["Paso", "i", "j", "S[i], S[j]", "Índice", "Sale"]}
        rows={result.trace.map((t, k) => ({ key: k, cells: [k + 1, t.i, t.j, `${hex(t.swapped[0])}, ${hex(t.swapped[1])}`, t.index, <Mono key="b">{hex(t.byte)}</Mono>] }))}
        moreLabel={`Ver ${result.trace.length} pasos`}
      />
      <BitTests bits={bits} />
      <Callout tone="warning">Las pruebas no ven sus defectos, pero los tiene: el segundo byte vale 0 el doble de veces de lo que debería, y con claves relacionadas (como en WEP) se recupera la clave. Está prohibido en TLS desde 2015.</Callout>
    </>
  )
}

function ChaChaResults({ secret, nonce, counter, length }: { secret: number[]; nonce: number[]; counter: number; length: number }) {
  const id = [...secret, ...nonce, counter, length].join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { block, bits } = useMemo(() => ({ block: chachaBlock(secret, counter, nonce), bits: Array.from(bytesToBits(chacha20(secret, nonce, Math.ceil(length / 8), counter)), Number) as Bit[] }), [id])
  const word = (x: number) => x.toString(16).padStart(8, "0")
  const state = (words: number[], label: string) => (
    <div className="overflow-x-auto" role="group" aria-label={label}>
      <table className="font-mono text-xs sm:text-sm">
        <tbody>
          {[0, 1, 2, 3].map((r) => (
            <tr key={r}>
              {words.slice(4 * r, 4 * r + 4).map((w, c) => (
                <td key={c} className="border px-2 py-1">{word(w)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <>
      <ResultCard label={`Clave en flujo del bloque ${counter}`} value={<Mono className="block text-base font-semibold"><Bytes bytes={block.keystream} /></Mono>} detail="64 bytes por bloque. El siguiente se obtiene sumando 1 al contador." />
      <Panel title="Estado inicial (16 palabras de 32 bits)">
        {state(block.initial, "Estado inicial")}
        <p className="text-sm text-muted-foreground">Primera fila, constantes; segunda y tercera, la clave; cuarta, el contador y el nonce.</p>
      </Panel>
      <Panel title="Tras las 20 rondas">{state(block.mixed, "Estado tras las 20 rondas")}</Panel>
      <Panel title="Salida: rondas + estado inicial">{state(block.output, "Estado de salida")}</Panel>
      <BitTests bits={bits} />
      <Steps title="Cómo mezcla">
        <p>Diez veces se aplica el cuarto de ronda a las cuatro columnas y luego a las cuatro diagonales. Cada cuarto de ronda solo suma módulo 2³², hace XOR y rota (16, 12, 8 y 7 posiciones), así que va rápido sin tablas y tarda siempre lo mismo.</p>
        <p>Sumar al final el estado inicial impide deshacer las rondas. La pareja (clave, nonce) no se puede repetir: daría la misma clave en flujo, como en el OTP usado dos veces.</p>
      </Steps>
    </>
  )
}
