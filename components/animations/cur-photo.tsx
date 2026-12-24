"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { BLOCKS, blockAt, compress, firstWaves, fromWaves, HEIGHT, photo, pixelsOf, shrink, SIDE, stretch, TOTAL, toWaves, WIDTH, ZIGZAG, type BlockId, type Photo } from "@/lib/animations/jpeg"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"

const PHOTO = photo()
function Picture({ picture, label }: { picture: Photo; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    ref.current?.getContext("2d")?.putImageData(new ImageData(pixelsOf(picture), WIDTH, HEIGHT), 0, 0)
  }, [picture])
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} role="img" aria-label={label} className="block w-full rounded-lg border [image-rendering:pixelated]" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }} />
}

const gray = (value: number) => { const level = Math.round(Math.min(Math.max(value, 0), 255)); return `rgb(${level} ${level} ${level})` }
function Block({ values, label, mark }: { values: number[]; label: string; mark?: (i: number) => boolean }) {
  return (
    <div className="grid gap-1 text-center text-xs text-muted-foreground">
      <svg viewBox={`0 0 ${SIDE} ${SIDE}`} role="img" aria-label={label} shapeRendering="crispEdges" className="block w-full rounded border">
        {values.map((value, i) => <rect key={i} x={i % SIDE} y={Math.floor(i / SIDE)} width={1} height={1} fill={gray(value)} />)}
        {mark && values.map((_, i) => mark(i) && <rect key={i} x={(i % SIDE) + 0.12} y={Math.floor(i / SIDE) + 0.12} width={0.76} height={0.76} strokeWidth={0.14} className="fill-none stroke-orange-500" shapeRendering="auto" />)}
      </svg>
      {label}
    </div>
  )
}
// Un cuadradito de la foto, que se va dibujando sumando ondas de la más ancha a la más fina.
export function BlockWaves() {
  const [id, setId] = useState<BlockId>("ventana")
  const [count, setCount] = useState(3)
  const block = useMemo(() => { const [column, row] = BLOCKS.find((one) => one.id === id)!.at; return blockAt(PHOTO[0], column, row) }, [id])
  const waves = useMemo(() => toWaves(block), [block])
  const near = fromWaves(firstWaves(waves, count))
  const last = ZIGZAG[count - 1]
  const wave = fromWaves(Array.from({ length: SIDE ** 2 }, (_, i) => (i === last ? 480 : 0))).map((value) => (last === 0 ? 128 : 128 + value))
  const strongest = Math.max(...waves.slice(1).map(Math.abs))
  const off = Math.max(...near.map((value, i) => Math.abs(value - block[i])))
  const enough = off < 8
  return (
    <AnimationFrame title="Un cuadradito de 8 × 8, onda a onda">
      <Choices label="Trozo de la foto" options={BLOCKS.map(({ id, text }) => ({ id: id as BlockId, text }))} value={id} onChange={setId} />
      <div className="mx-auto grid max-w-md grid-cols-2 gap-3 sm:max-w-none sm:grid-cols-4">
        <Block values={block} label="Original" />
        <Block values={near} label="Con esas ondas" />
        <Block values={wave} label="La última que entra" />
        <Block values={waves.map((value, i) => (i === 0 ? 255 : (255 * Math.abs(value)) / strongest))} label="Cuánto pesa cada una" mark={(i) => ZIGZAG.indexOf(i) < count} />
      </div>
      <Slider label={<>Ondas: <strong>{count}</strong> de 64</>} value={count} range={[1, 64]} step={1} onChange={setCount} />
      <StepNotes
        index={count === 64 ? 2 : enough ? 1 : 0}
        steps={[
          { title: "Todavía se nota", note: "La primera onda es un gris liso, el tono medio. Las siguientes ponen lo grande, y las últimas, los detalles finos." },
          { title: "✓ A simple vista, ya es igual", note: "Las que faltan casi no aportan nada. En el cielo pasa enseguida; en la ventana y la hierba, mucho después." },
          { title: "Con las 64, exacto", note: "64 cuadraditos o 64 ondas: hasta aquí no se ha ahorrado nada. El ahorro viene de no guardar las que no se notan." },
        ]}
      />
    </AnimationFrame>
  )
}

// La misma foto con más o menos calidad, y cuántos números quedan por guardar.
export function QualityDial() {
  const [quality, setQuality] = useState(75)
  const { photo: picture, kept } = useMemo(() => compress(PHOTO, quality), [quality])
  return (
    <AnimationFrame title="Sube y baja la calidad">
      <Picture picture={picture} label={`Paisaje guardado con calidad ${quality}`} />
      <Slider label={<>Calidad: <strong>{quality}</strong></>} value={quality} range={[2, 98]} step={1} onChange={setQuality} />
      <Stats items={[{ label: "En la foto", value: `${TOTAL} números` }, { label: "Sin contar ceros", value: kept, className: "text-orange-700 dark:text-orange-400" }, { label: "Queda", value: `1 de cada ${Math.round(TOTAL / kept)}`, className: "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={quality >= 60 ? 0 : quality >= 25 ? 1 : 2}
        steps={[
          { title: "Casi no se nota", note: "Los píxeles se ven porque la foto es diminuta y está ampliada. Fíjate en los bordes de la casa mientras bajas la calidad." },
          { title: "Aparecen sombras junto a los bordes", note: "Un borde recto necesita muchas ondas finas. Al quitarlas queda un temblor alrededor del tejado y las ventanas." },
          { title: "Se ven los cuadraditos", note: "Cada bloque de 8 × 8 se ha quedado con dos o tres ondas, y ya no encaja con el de al lado. Es la foto que alguien ha reenviado cien veces." },
        ]}
      />
    </AnimationFrame>
  )
}

const FACTORS = [1, 2, 4, 8]
type Part = "color" | "brillo"
// Lo mismo, encogiendo solo el color o solo el brillo.
export function ColourShrink() {
  const [part, setPart] = useState<Part>("color")
  const [power, setPower] = useState(2)
  const factor = FACTORS[power]
  const picture = useMemo(() => {
    const blur = (plane: Photo[number]) => (factor === 1 ? plane : stretch(shrink(plane, factor), factor))
    return (part === "color" ? [PHOTO[0], blur(PHOTO[1]), blur(PHOTO[2])] : [blur(PHOTO[0]), PHOTO[1], PHOTO[2]]) as Photo
  }, [part, factor])
  return (
    <AnimationFrame title="Borrar el color o borrar el brillo">
      <Choices label="Qué se encoge" options={[{ id: "color", text: "Encoger el color" }, { id: "brillo", text: "Encoger el brillo" }]} value={part} onChange={setPart} />
      <Picture picture={picture} label={`Paisaje con el ${part} en cuadros de ${factor} por ${factor}`} />
      <Slider label={<>Un {part} por cada cuadro de <strong>{factor} × {factor}</strong></>} value={power} range={[0, 3]} step={1} onChange={setPower} />
      <StepNotes
        index={factor === 1 ? 0 : part === "color" ? 1 : 2}
        steps={[
          { title: "La foto entera", note: "Cada píxel lleva tres números: uno dice cuánta luz tiene y dos, de qué color es." },
          { title: "Con el color a trozos, casi no se nota", note: "Solo se escapa un poco en el tejado. El ojo ve los contornos con la luz, y ahí siguen todos." },
          { title: "Con el brillo a trozos, se estropea enseguida", note: "Y eso que se han quitado la mitad de números que antes, porque el color son dos y el brillo, uno." },
        ]}
      />
    </AnimationFrame>
  )
}
