import { headerHeight, UML, type UmlAnimation, type UmlBox, type UmlEdge, type UmlRelationKind } from "@/lib/animations/uml"
import { cn } from "@/lib/utils"

const MOVE = "transition-[transform,opacity] duration-700 ease-in-out motion-reduce:transition-none"
const RESIZE = "transition-[width,height] duration-700 ease-in-out motion-reduce:transition-none"
const APPEAR = "animate-in fade-in fill-mode-both delay-500 duration-300 motion-reduce:animate-none"

const DASHED: UmlRelationKind[] = ["implements", "dependency"]

// Punta de cada relación, dibujada mirando hacia la derecha con el vértice en (0, 0).
const HEADS: Record<UmlRelationKind, { path: string; className: string; atStart?: boolean }> = {
  extends: { path: "M0 0L-12 -6.5V6.5Z", className: "fill-background" },
  implements: { path: "M0 0L-12 -6.5V6.5Z", className: "fill-background" },
  dependency: { path: "M-8 -5L0 0L-8 5", className: "fill-none" },
  association: { path: "M-8 -5L0 0L-8 5", className: "fill-none" },
  composition: { path: "M0 0L-8 -5L-16 0L-8 5Z", className: "fill-current", atStart: true },
  aggregation: { path: "M0 0L-8 -5L-16 0L-8 5Z", className: "fill-background", atStart: true },
}

function Edge({ edge }: { edge: UmlEdge }) {
  const head = HEADS[edge.kind]
  const points = head.atStart ? [...edge.points].reverse() : edge.points
  const [tip, before] = [points[points.length - 1], points[points.length - 2]]
  const angle = (Math.atan2(tip[1] - before[1], tip[0] - before[0]) * 180) / Math.PI
  return (
    <g className={cn(APPEAR, edge.fresh ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
      <polyline points={edge.points.map((point) => point.join(",")).join(" ")} fill="none" className="stroke-current" strokeWidth={edge.fresh ? 1.8 : 1.2} strokeDasharray={DASHED.includes(edge.kind) ? "5 4" : undefined} strokeLinejoin="round" />
      <path d={head.path} transform={`translate(${tip[0]} ${tip[1]}) rotate(${angle})`} className={cn("stroke-current", head.className)} strokeWidth={1.2} />
      {edge.labelAt && (
        <text x={edge.labelAt[0]} y={edge.labelAt[1] + 4} textAnchor="middle" fontSize={11} strokeWidth={4} strokeLinejoin="round" className="fill-current stroke-background [paint-order:stroke]">
          {edge.label}
        </text>
      )}
    </g>
  )
}

function Box({ box, visible }: { box: UmlBox; visible: boolean }) {
  const header = headerHeight(box.kind)
  const stereotype = box.kind === "interface" || box.kind === "enum"
  return (
    <g className={cn(MOVE, visible ? "opacity-100" : "opacity-0")} style={{ transform: `translate(${box.x}px, ${box.y}px)` }}>
      <rect
        width={box.width}
        height={box.height}
        rx={4}
        strokeWidth={box.state ? 2 : 1.2}
        className={cn("fill-card", RESIZE, box.state === "new" ? "stroke-emerald-500" : box.state === "changed" ? "stroke-amber-500" : "stroke-muted-foreground")}
      />
      {stereotype && (
        <text x={box.width / 2} y={14} textAnchor="middle" fontSize={11} className="fill-muted-foreground">
          «{box.kind}»
        </text>
      )}
      <text x={box.width / 2} y={header - 8} textAnchor="middle" fontSize={12} className={cn("fill-foreground font-semibold", box.kind === "abstract" && "italic")}>
        {box.name}
      </text>
      {box.members.length > 0 && <line x2={box.width} y1={header} y2={header} className="stroke-muted-foreground/60" />}
      {box.members.map((member, i) => (
        <text
          key={member.text}
          x={UML.paddingX}
          y={header + 15 + i * UML.member}
          fontSize={12}
          className={cn(member.fresh ? "fill-amber-700 dark:fill-amber-400" : "fill-foreground", member.abstract && "italic", member.static && "underline")}
        >
          {member.text}
        </text>
      ))}
    </g>
  )
}

// Diagrama de clases que se recoloca de un paso a otro. Las cajas de todos los pasos están siempre en el dibujo (las
// que no tocan, transparentes): así cada una viaja a su sitio nuevo en vez de desaparecer y volver a salir.
export function UmlFigure({ uml, index, large }: { uml: UmlAnimation; index: number; large: boolean }) {
  const { frames, width, height } = uml
  const names = [...new Set(frames.flatMap((frame) => frame.boxes.map((box) => box.name)))]
  const at = (step: number, name: string) => frames[step].boxes.find((box) => box.name === name)
  // Dónde espera una caja que en este paso no está: donde estuvo la última vez o, si aún no ha salido, donde saldrá.
  const resting = (name: string) => {
    for (let step = index - 1; step >= 0; step--) if (at(step, name)) return at(step, name)
    return frames.slice(index + 1).flatMap((frame) => frame.boxes).find((box) => box.name === name)
  }
  const boxes = frames[index].boxes

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-background">
      <div className="flex flex-1 items-center overflow-x-auto p-3">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={frames[index].description} className="mx-auto block h-auto w-full font-mono" style={{ maxWidth: large ? width * 1.5 : width, minWidth: width * 0.75 }}>
          <g key={index}>
            {frames[index].edges.map((edge, i) => (
              <Edge key={i} edge={edge} />
            ))}
          </g>
          {names.map((name) => {
            const current = at(index, name)
            const box = current ?? resting(name)
            return box && <Box key={name} box={box} visible={!!current} />
          })}
        </svg>
      </div>
      <div className="flex min-h-7 flex-wrap items-center gap-x-4 border-t bg-muted/60 px-3 py-1 text-xs text-muted-foreground">
        <span>UML</span>
        {boxes.some((box) => box.state === "new") && <span className="text-emerald-700 dark:text-emerald-400">▢ clase nueva</span>}
        {boxes.some((box) => box.state === "changed") && <span className="text-amber-700 dark:text-amber-400">▢ clase que cambia</span>}
      </div>
    </div>
  )
}
