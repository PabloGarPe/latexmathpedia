"use client"

import { layoutNet, LEAF_HEIGHT, type Net } from "@/lib/tools/electronics/cmos"

// Esquema de una etapa CMOS: la red PUN (PMOS, entre V_DD y la salida) arriba y la PDN (NMOS, entre la salida y
// tierra) abajo. Cada transistor es un símbolo MOS con su señal de puerta a la izquierda y su nombre a la derecha.
// Se dibuja a su tamaño natural (no se escala: el texto mide 12 px en cualquier pantalla) y, si no cabe, se desplaza.

const GAP = 22
const PAD = 16
const SYMBOL = "stroke-foreground"

function Transistor({ x, y, p, gate, name }: { x: number; y: number; p: boolean; gate: string; name: string }) {
  const channel = x + 10
  return (
    <g className={SYMBOL} fill="none" strokeWidth="1.6">
      {/* terminales */}
      <path d={`M${x} ${y}V${y + 16}H${channel}M${x} ${y + LEAF_HEIGHT}V${y + LEAF_HEIGHT - 16}H${channel}`} />
      {/* canal y placa de puerta */}
      <path d={`M${channel} ${y + 12}V${y + LEAF_HEIGHT - 12}`} />
      <path d={`M${x + 4} ${y + 18}V${y + LEAF_HEIGHT - 18}`} />
      {/* cable de puerta (con burbuja en el PMOS) */}
      {p ? (
        <>
          <circle cx={x + 1} cy={y + LEAF_HEIGHT / 2} r="3" className="fill-background" />
          <path d={`M${x - 2} ${y + LEAF_HEIGHT / 2}H${x - 22}`} />
        </>
      ) : (
        <path d={`M${x + 4} ${y + LEAF_HEIGHT / 2}H${x - 22}`} />
      )}
      <text x={x - 26} y={y + LEAF_HEIGHT / 2 + 4} textAnchor="end" fontSize="12" className="fill-foreground stroke-none font-medium">
        {gate}
      </text>
      <text x={x + 16} y={y + LEAF_HEIGHT / 2 + 4} fontSize="12" className="fill-muted-foreground stroke-none">
        {name}
      </text>
    </g>
  )
}

export function CmosFigure({ pun, pdn, punNames, pdnNames, output, label }: { pun: Net; pdn: Net; punNames: string[]; pdnNames: string[]; output: string; label: string }) {
  const up = layoutNet(pun)
  const down = layoutNet(pdn)
  const inner = Math.max(up.width, down.width)
  const width = inner + 2 * PAD + 70
  const cx = PAD + inner / 2
  const upX = cx - up.width / 2
  const downX = cx - down.width / 2
  const topY = 26
  const upY = topY + GAP
  const outY = upY + up.height + GAP
  const downY = outY + GAP
  const bottomY = downY + down.height + GAP
  const height = bottomY + 26
  return (
    <svg width={width} height={height} role="img" aria-label={label} className="block max-w-none">
      <title>{label}</title>
      <g className="stroke-foreground" fill="none" strokeWidth="1.6">
        {/* V_DD */}
        <path d={`M${cx - 22} ${topY}H${cx + 22}M${cx} ${topY}V${upY}`} />
        {/* PUN */}
        {up.segments.map(([x1, y1, x2, y2], i) => (
          <path key={`u${i}`} d={`M${upX + x1} ${upY + y1}L${upX + x2} ${upY + y2}`} />
        ))}
        {/* salida */}
        <path d={`M${cx} ${upY + up.height}V${outY}M${cx} ${outY}H${cx + 40}M${cx} ${outY}V${downY}`} />
        {/* PDN */}
        {down.segments.map(([x1, y1, x2, y2], i) => (
          <path key={`d${i}`} d={`M${downX + x1} ${downY + y1}L${downX + x2} ${downY + y2}`} />
        ))}
        {/* tierra */}
        <path d={`M${cx} ${downY + down.height}V${bottomY}M${cx - 22} ${bottomY}H${cx + 22}M${cx - 14} ${bottomY + 5}H${cx + 14}M${cx - 6} ${bottomY + 10}H${cx + 6}`} />
        <circle cx={cx} cy={outY} r="3.5" className="fill-foreground" />
      </g>
      <text x={cx + 30} y={topY - 6} fontSize="12" className="fill-muted-foreground">V_DD</text>
      <text x={cx + 30} y={bottomY + 4} fontSize="12" className="fill-muted-foreground">GND</text>
      <text x={cx + 46} y={outY + 4} fontSize="13" className="fill-foreground font-semibold">{output}</text>
      {up.leaves.map((leaf, i) => (
        <Transistor key={`pu${i}`} x={upX + leaf.x} y={upY + leaf.y} p gate={leaf.signal} name={punNames[i] ?? ""} />
      ))}
      {down.leaves.map((leaf, i) => (
        <Transistor key={`pd${i}`} x={downX + leaf.x} y={downY + leaf.y} p={false} gate={leaf.signal} name={pdnNames[i] ?? ""} />
      ))}
      <text x={PAD} y={upY + 12} fontSize="12" className="fill-primary font-semibold">PUN</text>
      <text x={PAD} y={downY + 12} fontSize="12" className="fill-primary font-semibold">PDN</text>
    </svg>
  )
}
