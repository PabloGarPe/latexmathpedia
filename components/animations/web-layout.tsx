"use client"

import { useState } from "react"
import { boxSizes, BREAKPOINT, halvesFit, pageLayout, type PageMode, type Sizing } from "@/lib/animations/web"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"
import { Code } from "./tpp-parts"

const SIZINGS: { id: Sizing; text: string }[] = [{ id: "content-box", text: "content-box" }, { id: "border-box", text: "border-box" }]
const WIDEST = 200 + 2 * (40 + 20 + 40)
const TINTS = [
  { name: "margen", className: "fill-orange-500/25" },
  { name: "borde", className: "fill-amber-600" },
  { name: "relleno", className: "fill-emerald-500/40" },
  { name: "contenido", className: "fill-sky-500/50" },
]
// Las cuatro capas de una caja, a escala, y lo que ocupa de verdad.
export function BoxModel() {
  const [sizing, setSizing] = useState<Sizing>("content-box")
  const [padding, setPadding] = useState(20)
  const [border, setBorder] = useState(6)
  const [margin, setMargin] = useState(16)
  const width = 200
  const { content, visible, total } = boxSizes({ width, padding, border, margin, sizing })
  const core = 56
  const middle = { x: WIDEST / 2, y: 140 }
  const layers = [[total, core + 2 * (padding + border + margin)], [visible, core + 2 * (padding + border)], [content + 2 * padding, core + 2 * padding], [content, core]]
  const ruler = (value: number, y: number, label: string, tone: string) => (
    <g className={tone}>
      <path d={`M${middle.x - value / 2} ${y - 5}v10M${middle.x + value / 2} ${y - 5}v10M${middle.x - value / 2} ${y}h${value}`} fill="none" strokeWidth={1.5} className="stroke-current" />
      <text x={middle.x} y={y + 16} textAnchor="middle" fontSize={13} className="fill-current font-semibold">{label}</text>
    </g>
  )
  return (
    <AnimationFrame title="Una caja con width: 200px">
      <Choices label="box-sizing" options={SIZINGS} value={sizing} onChange={setSizing} />
      <svg viewBox={`0 0 ${WIDEST} 330`} className="mx-auto block w-full max-w-[30rem]" role="img" aria-label={`La caja se ve de ${visible} píxeles y ocupa ${total}`}>
        {/* Cada capa tapa a la de fuera: si no, los colores se mezclarían y no serían los de la leyenda. */}
        {layers.flatMap(([w, h], i) => ["fill-card", TINTS[i].className].map((className) => <rect key={`${TINTS[i].name}-${className}`} x={middle.x - w / 2} y={middle.y - h / 2} width={w} height={h} className={className} />))}
        <text x={middle.x} y={middle.y + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">{content} px</text>
        {ruler(visible, 282, `se ve: ${visible}`, "text-foreground")}
        {ruler(total, 308, `ocupa: ${total}`, "text-orange-700 dark:text-orange-400")}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {TINTS.map((tint) => <span key={tint.name} className="flex items-center gap-1.5"><svg width={12} height={12} aria-hidden="true"><rect width={12} height={12} rx={2} className={tint.className} /></svg>{tint.name}</span>)}
      </div>
      <Slider label={<>Relleno (padding): {padding} px</>} value={padding} range={[0, 40]} step={1} onChange={setPadding} />
      <Slider label={<>Borde (border): {border} px</>} value={border} range={[0, 20]} step={1} onChange={setBorder} />
      <Slider label={<>Margen (margin): {margin} px</>} value={margin} range={[0, 40]} step={1} onChange={setMargin} />
      <StepNotes
        index={padding + border === 0 ? 0 : sizing === "content-box" ? 1 : 2}
        steps={[
          { title: "Sin relleno ni borde, no hay duda", note: "Los 200 píxeles son los de la caja. El margen aparta a las demás, pero no es parte de ella." },
          { title: `Has pedido 200 y se ven ${visible}`, note: "width mide solo el contenido. El relleno y el borde se suman por fuera, uno por cada lado." },
          { title: "Has pedido 200 y se ven 200", note: "Ahora width llega hasta el borde. Si el relleno crece, es el contenido el que cede sitio." },
        ]}
      />
    </AnimationFrame>
  )
}

const CONTAINER = 400
// Dos cajas al 50 %: con content-box basta un píxel de relleno para que la segunda se caiga.
export function TwoHalves() {
  const [sizing, setSizing] = useState<Sizing>("content-box")
  const [padding, setPadding] = useState(0)
  const { visible } = boxSizes({ width: CONTAINER / 2, padding, border: 0, margin: 0, sizing })
  const fits = halvesFit(CONTAINER, padding, 0, sizing)
  const [w, h] = [visible, 78]
  const box = (x: number, y: number, name: string, tone: string) => (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="transition-transform duration-500 motion-reduce:transition-none">
      <rect width={w} height={h} className={cn("stroke-2", tone)} />
      <rect x={padding} y={Math.min(padding, 28)} width={w - 2 * padding} height={h - 2 * Math.min(padding, 28)} className="fill-background/70" />
      <text x={w / 2} y={h / 2 + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">{name}</text>
    </g>
  )
  return (
    <AnimationFrame title="Dos columnas de width: 50%">
      <Choices label="box-sizing" options={SIZINGS} value={sizing} onChange={setSizing} />
      <svg viewBox="-4 -4 408 176" className="mx-auto block w-full max-w-[34rem]" role="img" aria-label={fits ? "Las dos columnas caben en la misma línea" : "La segunda columna ha caído a la línea de abajo"}>
        <rect width={CONTAINER} height={168} rx={4} strokeDasharray="6 5" className="fill-none stroke-muted-foreground/60" />
        {box(0, 0, "A", "fill-sky-500/40 stroke-sky-600")}
        {box(fits ? w : 0, fits ? 0 : h + 6, "B", "fill-orange-500/40 stroke-orange-600")}
      </svg>
      <Slider label={`Relleno: ${padding} px`} value={padding} range={[0, 40]} step={1} onChange={setPadding} />
      <Stats items={[{ label: "Hay sitio para", value: `${CONTAINER} px` }, { label: "Piden entre las dos", value: `${2 * visible} px`, className: fits ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={!fits ? 1 : padding === 0 ? 0 : 2}
        steps={[
          { title: "Justas, pero caben", note: "La mitad y la mitad. Sube el relleno un solo píxel." },
          { title: "✗ La segunda se ha caído", note: "Cada una mide la mitad más su relleno. No caben en la línea, y la que sobra baja." },
          { title: "✓ Caben con cualquier relleno", note: "El 50 % ya incluye el relleno. Por eso casi todas las hojas de estilo empiezan poniendo border-box a todo." },
        ]}
      />
    </AnimationFrame>
  )
}

const MODES: Record<PageMode, { text: string; code: string[] }> = {
  fijo: { text: "Ancho fijo", code: ["body {", "  width: 960px;", "}"] },
  media: { text: "Con @media", code: ["@media (max-width: 600px) {", "  main { display: block; }", "}"] },
  rejilla: { text: "Con una rejilla", code: ["grid-template-columns:", "  repeat(auto-fit,", "    minmax(200px, 1fr));"] },
}
const [NARROW, WIDE] = [280, 1000]
const TONES: Record<string, string> = { Cabecera: "bg-foreground/80 text-background", Menú: "bg-violet-600 text-white", Contenido: "bg-sky-600 text-white", Noticias: "bg-emerald-700 text-white" }
// Una pantalla cuyo ancho se arrastra, dibujada a escala.
export function ResponsiveFrame() {
  const [mode, setMode] = useState<PageMode>("media")
  const [width, setWidth] = useState(760)
  const page = pageLayout(mode, width)
  const tallest = Math.max(...[NARROW, BREAKPOINT + 1].map((w) => pageLayout("media", w).height))
  const hidden = Math.max(0, page.width - width)
  const across = (value: number) => `${((value / WIDE) * 100).toFixed(3)}%`
  const down = (value: number) => `${((value / tallest) * 100).toFixed(3)}%`
  const { code, text } = MODES[mode]
  return (
    <AnimationFrame title="Estrecha la pantalla">
      <Choices label="Cómo está hecha" options={(Object.keys(MODES) as PageMode[]).map((id) => ({ id, text: MODES[id].text }))} value={mode} onChange={setMode} />
      <Code lines={code} active={mode === "media" ? (width <= BREAKPOINT ? [1] : []) : mode === "fijo" ? [1] : [0, 1, 2]} />
      <Slider label={`Pantalla de ${width} px`} value={width} range={[NARROW, WIDE]} step={10} onChange={setWidth} />
      <div role="img" aria-label={`${text}: ${page.columns === 1 ? "todo en una columna" : `${page.columns} columnas`}`} style={{ aspectRatio: `${WIDE} / ${tallest}` }} className="relative">
        <div style={{ width: across(width) }} className="absolute inset-y-0 left-0 rounded-lg border-2 border-foreground/70 bg-background" />
        {page.blocks.map((block) => (
          <div key={block.name} style={{ left: across(block.x), top: down(block.y), width: across(block.w), height: down(block.h) }} className={cn("@container absolute grid place-items-center overflow-hidden rounded text-[11px] font-medium transition-[left,top,width,height] duration-300 motion-reduce:transition-none sm:text-xs", TONES[block.name])}>
            <span className="hidden @[4rem]:inline">{block.name}</span>
          </div>
        ))}
        {hidden > 0 && <div style={{ left: across(width), width: across(hidden) }} className="absolute inset-y-0 bg-background/75" />}
      </div>
      <Stats items={[{ label: "Columnas", value: page.columns }, { label: "Se queda fuera", value: `${hidden} px`, className: hidden ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={mode === "fijo" ? (hidden ? 1 : 0) : mode === "media" ? (width <= BREAKPOINT ? 3 : 2) : page.columns === 3 ? 4 : 5}
        steps={[
          { title: "Cabe", note: "Está hecha para una pantalla de 960 píxeles, y esta los tiene. Prueba con un móvil." },
          { title: "✗ Hay que moverse a los lados", note: "La página no sabe en qué pantalla está. Mide siempre lo mismo, y lo que no cabe se queda fuera." },
          { title: "La regla está dormida", note: "Con más de 600 píxeles la condición no se cumple y es como si no estuviera escrita. Las columnas se estrechan con la pantalla." },
          { title: "✓ La regla ha despertado", note: "Con 600 píxeles o menos se aplica, y los bloques pasan a ir uno debajo de otro." },
          { title: "Caben tres de al menos 200", note: "No hay ningún número de pantalla escrito. Solo lo mínimo que necesita cada columna." },
          { title: page.columns === 2 ? "Caben dos, y la tercera baja" : "Solo cabe una", note: "Nadie ha dicho cuándo cambiar: cambia cuando ya no caben." },
        ]}
      />
    </AnimationFrame>
  )
}
