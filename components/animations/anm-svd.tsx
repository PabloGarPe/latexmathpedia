"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { angleBetween, apply, length, partialMatrix, pictureLayers, SIZE, stored, turn, turnStretchTurn, type Mat, type PictureId, type Vec } from "@/lib/animations/matrices"
import { lowRank } from "@/lib/tools/numeric/orthogonal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, DragPoint, format, pathOf, Plot, Readout, Slider, TimeControl, useClock, type Range, type Scale } from "./plot"

const CIRCLE = Array.from({ length: 121 }, (_, i): Vec => [Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)])
const GRID = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].flatMap((k): [Vec, Vec][] => { const end = Math.sqrt(1 - k * k); return [[[k, -end], [k, end]], [[-end, k], [end, k]]] })
const toPath = (points: Vec[], scale: Scale) => pathOf(points.map(([x, y]) => ({ x, y })), scale)
const MATRICES: { id: string; text: string; a: Mat; size: number }[] = [
  { id: "cizalla", text: "Una que inclina", a: [[1, 1.5], [0, 1]], size: 2.4 },
  { id: "apuntes", text: "La de los apuntes", a: [[3, 0], [4, 5]], size: 7.4 },
  { id: "rango", text: "De rango 1", a: [[1, 2], [0.5, 1]], size: 3 },
]
const square = (size: number): Range => [-size, size]

const STAGES = [
  { title: "El círculo unidad", note: "Las dos flechas son u₁ y u₂, las columnas de U. Son perpendiculares y miden 1." },
  { title: "Primer giro: U*", note: "Lleva u₁ y u₂ a los ejes. El círculo no cambia, solo da vueltas." },
  { title: "Estira: Σ", note: "Multiplica cada eje por su valor singular. Aquí, y solo aquí, cambian las longitudes." },
  { title: "Segundo giro: V", note: "Coloca la elipse en su sitio. Las flechas acaban en σ₁v₁ y σ₂v₂, que son sus semiejes." },
]
// A = VΣU* en tres movimientos: girar, estirar y girar.
export function TurnStretchTurn() {
  const [id, setId] = useState("cizalla")
  const clock = useClock(3, 6)
  const { a, size } = MATRICES.find((option) => option.id === id)!
  const { sigma, first } = turnStretchTurn(a)
  const now = partialMatrix(a, clock.t)
  const [u1, u2] = [apply(turn(-first), [1, 0]), apply(turn(-first), [0, 1])]
  const stage = clock.t === 0 ? 0 : Math.max(Math.ceil(clock.t - 0.02), 1)
  return (
    <AnimationFrame title="Tres movimientos seguidos">
      <Choices label="Matriz" options={MATRICES} value={id} onChange={setId} />
      <div className="mx-auto max-w-md">
        <Plot x={square(size)} y={square(size)} ratio={1} max={999} label={`${STAGES[stage].title}. Valores singulares: ${format(sigma[0])} y ${format(sigma[1])}`}>
          {(scale) => (
            <>
              <path d={`${toPath(CIRCLE, scale)}Z`} fill="none" strokeDasharray="4 4" strokeWidth={1.5} className="stroke-muted-foreground/70" />
              <path d={`${toPath(CIRCLE.map((p) => apply(now, p)), scale)}Z`} strokeWidth={2.5} className="fill-orange-500/20 stroke-orange-500" />
              <path d={GRID.map((segment) => toPath(segment.map((p) => apply(now, p)), scale)).join("")} fill="none" className="stroke-orange-500/50" />
              <Arrow scale={scale} from={[0, 0]} to={apply(now, u1)} className="stroke-blue-600 dark:stroke-blue-400" width={3.5} />
              <Arrow scale={scale} from={[0, 0]} to={apply(now, u2)} className="stroke-emerald-600 dark:stroke-emerald-400" width={3.5} />
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} label={() => ["Sin mover", "Girar", "Girar y estirar", "Girar, estirar y girar"][stage]} />
      <Readout items={[{ label: "σ₁ =", value: format(sigma[0]), tone: "exact" }, { label: "σ₂ =", value: format(sigma[1]), tone: "ok" }, { label: "Norma 2 de A:", value: format(sigma[0]) }]} />
      <StepNotes index={stage} steps={STAGES} />
    </AnimationFrame>
  )
}

// Dos vectores perpendiculares y sus imágenes: solo en las direcciones singulares siguen siéndolo.
export function StretchFinder() {
  const [id, setId] = useState("apuntes")
  const [angle, setAngle] = useState(10)
  const { a, size } = MATRICES.find((option) => option.id === id)!
  const { sigma } = turnStretchTurn(a)
  const radians = (angle * Math.PI) / 180
  const [u, w]: Vec[] = [[Math.cos(radians), Math.sin(radians)], [-Math.sin(radians), Math.cos(radians)]]
  const [au, aw] = [apply(a, u), apply(a, w)]
  const flat = length(au) < 0.02 || length(aw) < 0.02
  const between = flat ? 90 : angleBetween(au, aw)
  const found = Math.abs(between - 90) < 1.5
  return (
    <AnimationFrame title="Busca el mayor estiramiento">
      <Choices label="Matriz" options={MATRICES.slice(0, 2)} value={id} onChange={setId} />
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
        <Plot x={[-1.35, 1.35]} y={[-1.35, 1.35]} ratio={1} min={100} max={999} label={`Vector unitario u con ángulo ${format(angle, 0)} grados`}>
          {(scale) => (
            <>
              <path d={`${toPath(CIRCLE, scale)}Z`} fill="none" strokeWidth={1.5} className="stroke-muted-foreground/70" />
              <Arrow scale={scale} from={[0, 0]} to={w} className="stroke-emerald-600 dark:stroke-emerald-400" width={3} />
              <Arrow scale={scale} from={[0, 0]} to={[0.88 * u[0], 0.88 * u[1]]} className="stroke-blue-600 dark:stroke-blue-400" width={3} />
              <DragPoint scale={scale} at={u} within={{ x: [-1.3, 1.3], y: [-1.3, 1.3] }} label="Vector u" onMove={([x, y]) => (x || y) && setAngle((((Math.atan2(y, x) * 180) / Math.PI) % 360 + 360) % 360)} />
            </>
          )}
        </Plot>
        <Plot x={square(size)} y={square(size)} ratio={1} min={100} max={999} label={`Sus imágenes forman ${format(between, 0)} grados`}>
          {(scale) => (
            <>
              <path d={`${toPath(CIRCLE.map((p) => apply(a, p)), scale)}Z`} strokeWidth={1.5} className="fill-orange-500/15 stroke-orange-500" />
              <Arrow scale={scale} from={[0, 0]} to={aw} className="stroke-emerald-600 dark:stroke-emerald-400" width={3} />
              <Arrow scale={scale} from={[0, 0]} to={au} className="stroke-blue-600 dark:stroke-blue-400" width={3} />
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Ángulo de u: ${format(angle, 0)}°`} value={Math.round(angle)} range={[0, 360]} step={1} onChange={setAngle} />
      <Readout items={[{ label: "Au mide", value: format(length(au)), tone: "exact" }, { label: "Lo más que puede:", value: format(sigma[0]), tone: "moving" }, { label: "Ángulo entre las imágenes:", value: `${format(between, 0)}°`, tone: found ? "ok" : "neutral" }]} />
      <p className="text-sm text-muted-foreground">Gira hasta que las dos imágenes formen 90°. Ahí una de ellas es la más larga y la otra, la más corta.</p>
    </AnimationFrame>
  )
}

const PICTURES: { id: PictureId; text: string; title: string; note: string }[] = [
  { id: "gato", text: "Un gato", title: "Casi todo está en las primeras capas", note: "Con cuatro ya se ve qué es y con doce cuesta distinguirla. Las barras caen deprisa: lo que se tira pesa poco." },
  { id: "tablero", text: "Un tablero", title: "Con dos capas está entera", note: "Todas sus filas son una de dos, así que la matriz tiene rango 2. A partir de la tercera no hay nada que añadir." },
  { id: "ruido", text: "Solo ruido", title: "Aquí no hay nada que resumir", note: "Ninguna fila se parece a otra. Las barras bajan muy despacio, y quitar cualquier capa se nota." },
]
const SHOWN = 32

function Pixels({ rows, label }: { rows: number[][]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = ref.current?.getContext("2d")
    if (!context) return
    const image = context.createImageData(SIZE, SIZE)
    rows.flat().forEach((value, i) => {
      const gray = Math.round(255 * Math.min(Math.max(value, 0), 1))
      image.data.set([gray, gray, gray, 255], 4 * i)
    })
    context.putImageData(image, 0, 0)
  }, [rows])
  return (
    <div className="space-y-1 text-center text-sm text-muted-foreground">
      <canvas ref={ref} width={SIZE} height={SIZE} role="img" aria-label={label} className="block aspect-square w-full rounded-lg border [image-rendering:pixelated]" />
      <p>{label}</p>
    </div>
  )
}

// Aₖ: una imagen reconstruida con sus k primeros valores singulares.
export function RankPicture() {
  const [id, setId] = useState<PictureId>("gato")
  const [k, setK] = useState(4)
  const layers = pictureLayers(id)
  const [full, near] = useMemo(() => [lowRank(layers, SIZE), lowRank(layers, k)], [layers, k])
  const index = PICTURES.findIndex((option) => option.id === id)
  const top = layers.s[0]
  return (
    <AnimationFrame title="Una imagen es una matriz">
      <Choices label="Imagen" options={PICTURES} value={id} onChange={setId} />
      <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
        <Pixels rows={full} label="Original" />
        <Pixels rows={near} label={k === 1 ? "Con 1 capa" : `Con ${k} capas`} />
      </div>
      <Slider label={`Capas: k = ${k}`} value={k} range={[1, SHOWN]} step={1} onChange={setK} />
      <Plot x={[0, SHOWN]} y={[0, 0.3]} ratio={0.18} min={90} max={130} label={`Valores singulares; se usan los ${k} primeros`}>
        {(scale) => layers.s.slice(0, SHOWN).map((value, i) => {
          const y = scale.py(Math.min(value / top, 0.3))
          return <rect key={i} x={scale.px(i) + 1.5} width={Math.max(scale.px(1) - 3, 1)} y={y} height={scale.height - y} className={i < k ? "fill-orange-500" : "fill-muted-foreground/40"} />
        })}
      </Plot>
      <Readout items={[{ label: "Hay que guardar:", value: `${stored(k)} números de ${SIZE * SIZE}`, tone: "moving" }, { label: "Primera barra que se tira:", value: `${format((100 * layers.s[k]) / top, 1)} % de la mayor` }]} />
      <StepNotes index={index} steps={PICTURES} />
    </AnimationFrame>
  )
}
