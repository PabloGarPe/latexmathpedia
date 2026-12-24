// Portadas de las ideas del blog (#696): un dibujo quieto de 320 × 150 por entrada, hecho con las mismas funciones
// que el artículo y los colores de las animaciones (azul, lo exacto; naranja, lo que se calcula o se mueve). Cada
// capa es el `d` de un `<path>`; el color lo pone `BlogCover`. Solo lo importa el servidor.

import { apply, bestLine, iteration, turn, turnStretchTurn, type Mat, type System } from "../animations/matrices.ts"
import { newtonPath, runge, rungeFit, toyFloats, wave } from "../animations/numeric.ts"
import { eigen, quadratic, ZOOMED, type Hessian } from "../animations/analysis1.ts"
import { project } from "../animations/topology.ts"
import { inCorner, qrMatrix, QR_SIZE, stickerCells } from "../animations/secrets.ts"
import { PLACES, ranks, WEB } from "../animations/surfer.ts"
import { blockAt, firstWaves, fromWaves, photo, toWaves } from "../animations/jpeg.ts"
import { BEST_LINE, CURVE, learn } from "../animations/learning.ts"
import { LAND, SHAPES } from "../animations/world.ts"
import { moveShape, PROJECTIONS, type Flat } from "../animations/maps.ts"
import { KEYS, press } from "../animations/fixed-points.ts"
import { FIRST_LIST, missing } from "../animations/infinity.ts"
import { GROUPS } from "../animations/neurons.ts"
import { treeOf } from "../animations/words.ts"
import { stairs as interestSteps, wave as sirWave } from "../animations/society.ts"
import { snowflake } from "../animations/pictures.ts"
import { bitsOf, printOf, typeOn } from "../animations/locks.ts"
import { FILMS } from "../animations/taste.ts"
import { SIGNAL, waveOf } from "../animations/tones.ts"
import { darboux as darbouxSums, evenCuts, rearrange } from "../animations/analysis2.ts"
import { COLUMNS, PUSHED, regionOf, type Vec } from "../animations/linear-programs.ts"
import { KRUSKAL, TOWNS } from "../animations/networks.ts"
import { masterRun, pipeline, type PipeEvent } from "../animations/paradigms.ts"
import { sumLaw } from "../animations/probability.ts"
import { fourierStep, radius } from "../animations/measure.ts"
import { dyadicSquares } from "../tools/analysis/lebesgue.ts"

export type CoverLayer = "line" | "soft" | "blue" | "bluefill" | "orange" | "orangefill" | "dots"
export type Cover = Partial<Record<CoverLayer, string>>

type Point = [number, number]
type Scale = (value: number) => number

const n = (value: number) => value.toFixed(1)
const path = (points: Point[], close = false) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${close ? "Z" : ""}`
const line = (x1: number, y1: number, x2: number, y2: number) => `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`
const circle = (x: number, y: number, r = 5.5) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const rect = (x: number, y: number, w: number, h: number, r = 4) => {
  const [a, b] = [n(w - 2 * r), n(h - 2 * r)]
  return `M${n(x + r)} ${n(y)}h${a}a${r} ${r} 0 0 1 ${r} ${r}v${b}a${r} ${r} 0 0 1 ${-r} ${r}h-${a}a${r} ${r} 0 0 1 ${-r} ${-r}v-${b}a${r} ${r} 0 0 1 ${r} ${-r}Z`
}
const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const graph = (f: (x: number) => number, from: number, to: number, sx: Scale, sy: Scale, steps = 60) =>
  path(range(steps + 1).map((i): Point => { const x = from + ((to - from) * i) / steps; return [sx(x), sy(f(x))] }))

// Dos nodos de Gauss sobre e^x: la recta que pasa por ellos encierra el área exacta.
function gauss(): Cover {
  const sx = (x: number) => 160 + x * 118
  const sy = (y: number) => 128 - y * 38
  const node = 1 / Math.sqrt(3)
  const slope = (Math.exp(node) - Math.exp(-node)) / (2 * node)
  const chord = (x: number) => Math.exp(node) + slope * (x - node)
  const ends: Point[] = [[sx(-1), sy(chord(-1))], [sx(1), sy(chord(1))]]
  return {
    line: line(24, 128, 296, 128),
    blue: graph(Math.exp, -1, 1, sx, sy),
    orange: path(ends),
    orangefill: path([[sx(-1), 128], ...ends, [sx(1), 128]], true),
    dots: circle(sx(-node), sy(Math.exp(-node))) + circle(sx(node), sy(Math.exp(node))),
  }
}

// Campo de direcciones de x' = x·cos t y dos soluciones, x = c·e^{sen t}.
function directionField(): Cover {
  const sx = (t: number) => 26 + t * 43
  const sy = (y: number) => 75 - y * 24
  const ticks = range(13).flatMap((i) =>
    range(6).map((j) => {
      const [t, y] = [0.25 + i * 0.5, -2.5 + j]
      const [vx, vy] = [43, -24 * y * Math.cos(t)]
      const size = 7 / Math.hypot(vx, vy)
      return line(sx(t) - vx * size, sy(y) - vy * size, sx(t) + vx * size, sy(y) + vy * size)
    }),
  )
  const solution = (c: number) => graph((t) => c * Math.exp(Math.sin(t)), 0, 6.25, sx, sy)
  return { line: ticks.join(""), orange: solution(0.95), blue: solution(-0.6), dots: circle(sx(0), sy(0.95)) }
}

// Niveles de la energía del péndulo, y²/2 − cos x, y un punto que no se sale del suyo.
function pendulum(): Cover {
  const sx = (x: number) => 160 + x * 42
  const sy = (y: number) => 75 - y * 28
  const height = (energy: number, x: number) => Math.sqrt(Math.max(0, 2 * (energy + Math.cos(x))))
  const level = (energy: number) => {
    const end = Math.acos(-energy)
    const xs = range(61).map((i) => end * Math.cos(Math.PI - (Math.PI * i) / 60))
    const top = xs.map((x): Point => [sx(x), sy(height(energy, x))])
    const bottom = xs.map((x): Point => [sx(x), sy(-height(energy, x))]).reverse()
    return path([...top, ...bottom], true)
  }
  const separatrix = (sign: number) => graph((x) => sign * 2 * Math.cos(x / 2), -Math.PI, Math.PI, sx, sy)
  return {
    line: line(18, 75, 302, 75) + line(160, 12, 160, 138),
    blue: level(-0.75) + level(-0.25) + separatrix(1) + separatrix(-1),
    orange: level(0.35),
    dots: circle(sx(0.9), sy(height(0.35, 0.9))),
  }
}

// El cuadrado que un sistema lineal convierte en paralelogramo.
function parallelogram(): Cover {
  const square = path([[60, 122], [116, 122], [116, 66], [60, 66]], true)
  const image = path([[60, 122], [190, 98], [270, 34], [140, 58]], true)
  return { line: line(40, 122, 296, 122) + line(60, 14, 60, 138), blue: square, bluefill: square, orange: image, orangefill: image, dots: circle(270, 34) }
}

// Binomial(16, 1/2) y la normal que la aproxima.
function binomial(): Cover {
  const sx = (k: number) => 32 + k * 16
  const sy = (p: number) => 128 - p * 540
  let choose = 1
  const bars = range(17).map((k) => {
    if (k > 0) choose = (choose * (17 - k)) / k
    const p = choose / 2 ** 16
    return p > 0.004 ? rect(sx(k) - 6, sy(p), 12, Math.max(4, 128 - sy(p)), 1.5) : ""
  })
  return { line: line(24, 128, 296, 128), bluefill: bars.join(""), orange: graph((x) => Math.exp(-((x - 8) ** 2) / 8) / Math.sqrt(8 * Math.PI), 0, 16, sx, sy) }
}

// Las bolas unidad de tres distancias.
function balls(): Cover {
  const r = 54
  const diamond = path([[160 - r, 75], [160, 75 - r], [160 + r, 75], [160, 75 + r]], true)
  return { line: line(80, 75, 240, 75) + line(160, 8, 160, 142), soft: rect(160 - r, 75 - r, 2 * r, 2 * r, 0), blue: circle(160, 75, r), orange: diamond, orangefill: diamond, dots: circle(160, 75, 4) }
}

// Derivada de x²·sen(1/x): no es continua en 0, pero pasa por todos los valores intermedios.
function darboux(): Cover {
  const derivative = (x: number) => 2 * x * Math.sin(1 / x) - Math.cos(1 / x)
  const [near, far] = [1 / 26, 0.42]
  const half = (sign: number) =>
    path(range(261).map((i): Point => { const x = sign / (1 / far + ((1 / near - 1 / far) * i) / 260); return [160 + x * 320, 75 - derivative(x) * 42] }))
  return { line: line(20, 75, 300, 75) + line(160, 12, 160, 138), blue: half(1) + half(-1), orange: line(26, 52, 294, 52) }
}

// El tablero sin dos esquinas opuestas, con sus colores y dos fichas.
function cornerlessBoard(): Cover {
  const cell = 16
  const [x, y] = [160 - 4 * cell, 75 - 4 * cell]
  const cells = range(64).filter((i) => i !== 0 && i !== 63)
  const at = (i: number) => rect(x + (i % 8) * cell, y + Math.floor(i / 8) * cell, cell, cell, 0)
  const dominoes = rect(x + 2 * cell + 2, y + 2 * cell + 2, 2 * cell - 4, cell - 4, 3) + rect(x + 5 * cell + 2, y + 4 * cell + 2, cell - 4, 2 * cell - 4, 3)
  return { line: cells.map(at).join(""), soft: cells.filter((i) => (Math.floor(i / 8) + (i % 8)) % 2 === 0).map(at).join(""), orange: dominoes, orangefill: dominoes }
}

// El QR del artículo, con dos pegatinas.
function stickeredQr(): Cover {
  const cell = 4
  const [x, y] = [160 - (QR_SIZE * cell) / 2, 75 - (QR_SIZE * cell) / 2]
  const hidden = new Set([18 * QR_SIZE + 19, 12 * QR_SIZE + 12].flatMap(stickerCells))
  const dark = qrMatrix("high").flatMap((row, r) => row.flatMap((on, c) => (on && !inCorner(r, c) && !hidden.has(r * QR_SIZE + c) ? [[r, c]] : [])))
  const block = (r: number, c: number, size: number) => rect(x + c * cell, y + r * cell, size * cell, size * cell, 2)
  const corners = [[0, 0], [0, 26], [26, 0]]
  const stickers = block(10, 10, 5) + block(16, 17, 5)
  return {
    blue: dark.map(([r, c]) => line(x + c * cell + 1, y + r * cell + 2, x + c * cell + 3, y + r * cell + 2)).join("") + corners.map(([r, c]) => block(r + 0.5, c + 0.5, 6)).join(""),
    bluefill: corners.map(([r, c]) => block(r + 2, c + 2, 3)).join(""),
    orange: stickers,
    orangefill: stickers,
  }
}

// Dos secretos que no se cruzan y lo que viaja en medio.
function twoSecrets(): Cover {
  const pot = (cx: number, cy: number, w = 40, h = 34) => path([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2 - 6, cy + h / 2], [cx - w / 2 + 6, cy + h / 2]], true)
  return {
    line: line(112, 14, 112, 136) + line(208, 14, 208, 136),
    blue: pot(62, 38) + pot(258, 38) + line(90, 62, 222, 96) + line(230, 62, 98, 96),
    bluefill: pot(62, 38) + pot(258, 38),
    orange: pot(62, 112) + pot(258, 112),
    orangefill: pot(62, 112) + pot(258, 112),
    dots: circle(136, 74) + circle(184, 74),
  }
}

// Tres puertas: la elegida, la abierta y la otra.
function threeDoors(): Cover {
  const door = (x: number) => rect(x, 26, 58, 104, 6)
  return {
    line: line(30, 130, 290, 130) + door(131),
    soft: path([[131, 26], [160, 40], [160, 130], [131, 130]], true),
    blue: door(217),
    bluefill: door(217),
    orange: door(45),
    orangefill: door(45),
    dots: circle(92, 80, 3.5) + circle(264, 80, 3.5),
  }
}

// Doce personas en corro, todas sus parejas y la que coincide.
function everyPair(): Cover {
  const at = (i: number): Point => [160 + 62 * Math.sin((Math.PI * i) / 6), 75 - 62 * Math.cos((Math.PI * i) / 6)]
  const chord = (i: number, j: number) => line(...at(i), ...at(j))
  return {
    line: range(12).flatMap((i) => range(i).map((j) => chord(i, j))).join(""),
    orange: chord(2, 7),
    dots: range(12).map((i) => circle(...at(i), 5)).join(""),
  }
}

// La red de seis páginas, cada una del tamaño que le toca.
function rankedPages(): Cover {
  const shares = ranks(WEB)
  const at = (i: number): Point => [160 + (PLACES[i][0] - 5) * 30, 75 - (PLACES[i][1] - 3.1) * 22]
  const radius = (i: number) => 5 + 34 * Math.sqrt(shares[i] - 0.02)
  const disc = (i: number) => circle(...at(i), Number(radius(i).toFixed(1)))
  const link = ([from, to]: [number, number]) => {
    const [[x1, y1], [x2, y2]] = [at(from), at(to)]
    const d = Math.hypot(x2 - x1, y2 - y1)
    const [ux, uy] = [(x2 - x1) / d, (y2 - y1) / d]
    const [ex, ey] = [x2 - ux * (radius(to) + 4), y2 - uy * (radius(to) + 4)]
    return line(x1 + ux * (radius(from) + 2), y1 + uy * (radius(from) + 2), ex, ey) + path([[ex - ux * 6 - uy * 4, ey - uy * 6 + ux * 4], [ex, ey], [ex - ux * 6 + uy * 4, ey - uy * 6 - ux * 4]])
  }
  return { line: WEB.map(link).join(""), blue: range(6).filter((i) => i !== 0).map(disc).join(""), bluefill: range(6).filter((i) => i !== 0).map(disc).join(""), orange: disc(0), orangefill: disc(0) }
}

// Un bloque de la foto y el mismo con unas pocas ondas. El tamaño de cada cuadro es lo oscuro que es.
function fewWaves(): Cover {
  const block = blockAt(photo()[0], 3, 8)
  const near = fromWaves(firstWaves(toWaves(block), 10))
  const grid = (values: number[], x: number) => values.map((value, i) => { const size = Math.min(Math.max(2 + (255 - value) / 15, 2), 13); return rect(x + (i % 8) * 14 + 7 - size / 2, 19 + Math.floor(i / 8) * 14 + 7 - size / 2, size, size, 1) }).join("")
  return { blue: grid(block, 32), orangefill: grid(near, 176), orange: grid(near, 176) }
}

// Las curvas de nivel del error y el camino de la recta que aprende.
function downTheValley(): Cover {
  const at = ([a, b]: number[]): Point => [205 + (a - BEST_LINE[0]) * 62, 72 - (b - BEST_LINE[1]) * 32]
  const ring = (level: number) => path(range(49).map((i): Point => at([BEST_LINE[0] + Math.sqrt(level) * Math.cos((Math.PI * i) / 24), BEST_LINE[1] + Math.sqrt(level / CURVE) * Math.sin((Math.PI * i) / 24)])))
  const steps = learn(0.1, 14).map(at)
  return { line: [0.12, 0.5, 1.2, 2.2].map(ring).join(""), orange: path(steps), dots: steps.map(([x, y]) => circle(x, y, 4)).join("") }
}

// Groenlandia en su sitio y con su tamaño de verdad, en el ecuador.
function shrinkingGreenland(): Cover {
  const at = ([x, y]: Flat): Point => [160 + x * 42, 116 - y * 38]
  const shape = (points: [number, number][]) => path(points.map((one) => at(PROJECTIONS.mercator(one))), true)
  const moved = moveShape(SHAPES.groenlandia, [-41, 74], [18, 4])
  return { soft: LAND.map(shape).join(""), blue: shape(SHAPES.groenlandia), bluefill: shape(SHAPES.groenlandia), orange: shape(moved), orangefill: shape(moved) }
}

// La telaraña de pulsar el coseno.
function cosineWeb(): Cover {
  const sx = (x: number) => 70 + x * 122
  const sy = (y: number) => 138 - y * 118
  const list = press(KEYS.cos.f, 0.1, 9)
  return {
    line: line(sx(0), sy(0), sx(1.08), sy(1.08)),
    blue: graph(Math.cos, 0, 1.5, sx, sy),
    orange: path(list.flatMap((x, i): Point[] => (i < 9 ? [[sx(x), sy(i ? x : 0)], [sx(x), sy(list[i + 1])], [sx(list[i + 1]), sy(list[i + 1])]] : []))),
    dots: circle(sx(0.739), sy(0.739)),
  }
}

// Una lista, su diagonal y el número que no está.
function brokenDiagonal(): Cover {
  const cell = (row: number, column: number, y0 = 14) => rect(85 + column * 19, y0 + row * 15, 15, 11, 2)
  const rows = range(7)
  const [diagonal, fresh] = [rows.map((i) => cell(i, i)).join(""), missing(FIRST_LIST).map((_, k) => cell(7, k, 20)).join("")]
  return { line: rows.flatMap((r) => range(8).filter((c) => c !== r).map((c) => cell(r, c))).join(""), blue: diagonal, bluefill: diagonal, orange: fresh, orangefill: fresh }
}

// Simpson: cada tramo de A es más empinado, y su suma, menos. Con las diferencias exageradas para que se vean.
function simpsonArrows(): Cover {
  const at = ([x, y]: Point): Point => [65 + x, 132 - y]
  const [a, b]: Point[][] = [[[0, 0], [40, 50], [190, 80]], [[0, 0], [150, 108], [190, 114]]].map((route) => route.map((one) => at(one as Point)))
  return { line: path([a[0], a[2]]) + path([b[0], b[2]]), blue: path(a), orange: path(b), dots: [...a.slice(1), ...b.slice(1)].map(([x, y]) => circle(x, y)).join("") }
}

// Una línea de tiempo con los autobuses mal repartidos y el hueco en el que se cae.
function unevenBuses(): Cover {
  const stops = [40, 58, 72, 164, 178, 190, 268, 282]
  const wait = rect(104, 62, 60, 42, 2)
  return { line: line(20, 104, 300, 104), blue: stops.map((x) => rect(x - 4, 66, 8, 38, 2)).join(""), bluefill: stops.map((x) => rect(x - 4, 66, 8, 38, 2)).join(""), orange: wait, orangefill: wait, dots: circle(104, 104) }
}

function benfordBars(): Cover {
  const bars = range(9).map((i) => { const height = 330 * Math.log10(1 + 1 / (i + 1)); return rect(62 + i * 22, 128 - height, 16, height, 2) })
  return { line: line(50, 128, 270, 128), blue: bars.slice(1).join(""), bluefill: bars.slice(1).join(""), orange: bars[0], orangefill: bars[0] }
}

// Los tres círculos del código de Hamming, con el cruce de los tres.
function threeCircles(): Cover {
  const centers: Point[] = [[136, 58], [184, 58], [160, 98]]
  return { soft: centers.map(([x, y]) => circle(x, y, 42)).join(""), blue: centers.map(([x, y]) => circle(x, y, 42)).join(""), orange: circle(160, 72, 9), orangefill: circle(160, 72, 9), dots: ([[160, 42], [130, 82], [190, 82], [108, 46], [212, 46], [160, 122]] as Point[]).map(([x, y]) => circle(x, y)).join("") }
}

// Un carnet inventado, con la casilla de la letra aparte.
function idCard(): Cover {
  const cells = range(8).map((i) => rect(120 + i * 15, 98, 11, 17, 2)).join("")
  return { line: rect(52, 22, 216, 108, 10) + line(120, 46, 220, 46) + line(120, 60, 196, 60), blue: cells + circle(84, 52, 11) + rect(66, 70, 36, 45, 8), bluefill: cells, orange: rect(241, 96, 14, 21, 2), orangefill: rect(241, 96, 14, 21, 2) }
}

// La tabla de la distancia entre dos palabras, con el camino.
function editGrid(): Cover {
  const cell = (row: number, column: number) => rect(98 + column * 21, 14 + row * 21, 17, 17, 3)
  const way = [[0, 0], [1, 1], [2, 2], [2, 3], [3, 4], [4, 5]]
  const on = way.map(([r, c]) => cell(r, c)).join("")
  return { line: range(6).flatMap((r) => range(6).filter((c) => !way.some(([a, b]) => a === r && b === c)).map((c) => cell(r, c))).join(""), orange: on, orangefill: on }
}

function huffmanTree(): Cover {
  const { nodes, depth, leaves } = treeOf("abracadabra")
  const at = (node: { x: number; depth: number }): Point => [80 + (node.x * 160) / (leaves - 1), 22 + (node.depth * 104) / depth]
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const tips = nodes.filter((node) => node.symbol).map((node) => circle(...at(node), 6 + node.weight * 1.6)).join("")
  return { line: nodes.flatMap((node) => (node.children ?? []).map((id) => line(...at(node), ...at(byId.get(id)!)))).join(""), blue: tips, bluefill: tips, dots: nodes.filter((node) => !node.symbol).map((node) => circle(...at(node))).join("") }
}

// Una raya entre dos grupos de puntos.
function oneLine(): Cover {
  const at = ({ x, y }: { x: number; y: number }): Point => [160 + x * 32, 75 - y * 19]
  const group = (warm: boolean) => GROUPS.dos.filter((dot) => dot.warm === warm).map((dot) => circle(...at(dot), 4)).join("")
  return { line: line(...at({ x: -4, y: 4 }), ...at({ x: 4, y: -4 })), blue: group(false), bluefill: group(false), orange: group(true), orangefill: group(true) }
}

// Una frase a medias y las barras de lo que puede venir detrás.
function nextWordBars(): Cover {
  const typed = [[40, 34], [82, 52], [142, 26]].map(([x, width]) => rect(x, 20, width, 14, 4)).join("")
  const bars = [92, 58, 36, 16].map((width, i) => rect(176, 48 + i * 23, width, 14, 4))
  return { line: typed + line(174, 42, 174, 136), blue: bars.slice(1).join(""), bluefill: bars.slice(1).join(""), orange: bars[0] + rect(176, 20, 40, 14, 4), orangefill: bars[0] }
}

// Tres papeletas con las mismas opciones en distinto orden.
function threeBallots(): Cover {
  const card = (k: number) => rect(66 + k * 68, 18, 52, 114, 6)
  const slot = (k: number, place: number) => rect(74 + k * 68, 28 + place * 34, 36, 24, 4)
  const orders = [[0, 1, 2], [2, 1, 0], [1, 2, 0]]
  const at = (option: number) => orders.map((order, k) => slot(k, order.indexOf(option))).join("")
  return { line: range(3).map(card).join("") + at(2), blue: at(1), bluefill: at(1), orange: at(0), orangefill: at(0) }
}

// Un hemiciclo de cuatro filas, con un bando a cada lado.
function hemicycle(): Cover {
  const seats = range(4).flatMap((row) => { const count = 7 + row * 3; return range(count).map((i) => { const angle = Math.PI * (1 - i / (count - 1)); return { x: 160 + (44 + row * 21) * Math.cos(angle), y: 126 - (44 + row * 21) * Math.sin(angle), share: i / (count - 1) } }) })
  const part = (from: number, to: number) => seats.filter(({ share }) => share >= from && share < to).map(({ x, y }) => circle(x, y, 6)).join("")
  return { line: part(0.42, 0.7), blue: part(0, 0.42), bluefill: part(0, 0.42), orange: part(0.7, 2), orangefill: part(0.7, 2) }
}

// Los escalones de los intereses bajo la curva a la que se acercan.
function interestStairs(): Cover {
  const [sx, sy] = [(x: number) => 60 + x * 200, (y: number) => 176 - y * 56]
  const list = interestSteps(6)
  return { line: line(50, sy(Math.E), 270, sy(Math.E)) + line(50, 128, 270, 128), blue: graph(Math.exp, 0, 1, sx, sy), orange: path(list.flatMap((y, k): Point[] => (k ? [[sx(k / 6), sy(list[k - 1])], [sx(k / 6), sy(y)]] : [[sx(0), sy(y)]]))) }
}

// La ola de una epidemia, y la misma aplanada.
function epidemicWave(): Cover {
  const curve = (reach: number) => sirWave(reach).filter((_, i) => i % 12 === 0).map(({ t, ill }): Point => [40 + t * 1.5, 128 - ill * 300])
  const tall = path(curve(3.4))
  return { line: line(30, 128, 290, 128), blue: path(curve(1.8)), orange: tall, orangefill: tall }
}

// El pasillo del hotel: cada huésped pasa a la puerta de número doble y quedan libres las impares.
function infiniteHotel(): Cover {
  const x = (room: number) => 28 + room * 29
  const door = (room: number) => rect(x(room) - 11, 84, 22, 36, 3)
  const rooms = range(9).map((i) => i + 1)
  const odd = rooms.filter((room) => room % 2).map(door).join("")
  const hops = [1, 2, 3, 4].map((seat) => path(range(13).map((k): Point => [x(seat) + ((x(2 * seat) - x(seat)) * k) / 12, 78 - (14 + seat * 11) * Math.sin((Math.PI * k) / 12)]))).join("")
  return { line: rooms.filter((room) => room % 2 === 0).map(door).join(""), orange: odd, orangefill: odd, blue: hops, dots: [2, 4, 6, 8].map((room) => circle(x(room), 78)).join("") }
}

// El segmento que se rellena de nueve en nueve décimas partes, con tres lupas.
function nineSegment(): Cover {
  const bar = (row: number) => rect(50, 24 + row * 40, 198, 20, 3)
  const cone = [0, 1].map((row) => line(248, 44 + row * 40, 50, 64 + row * 40) + line(270, 44 + row * 40, 270, 64 + row * 40)).join("")
  const all = range(3).map(bar).join("")
  return { line: range(3).map((row) => rect(50, 24 + row * 40, 220, 20, 3)).join("") + cone, blue: all, bluefill: all, dots: range(3).map((row) => circle(270, 34 + row * 40)).join("") }
}

// Dos cuadrados de lado 12 dentro de uno de 17.
function squaresInSquare(): Cover {
  const at = (x: number, y: number, side: number) => rect(102 + x * 6.8, 17 + y * 6.8, side * 6.8, side * 6.8)
  const two = at(0, 5, 12) + at(5, 0, 12)
  return { soft: at(0, 0, 17), blue: two, bluefill: two, orange: at(5, 5, 7), orangefill: at(5, 5, 7) }
}

function kochFlake(): Cover {
  const flake = path(snowflake(3).map(({ x, y }): Point => [160 + x * 112, 75 - y * 112]), true)
  const start = path(snowflake(0).map(({ x, y }): Point => [160 + x * 112, 75 - y * 112]), true)
  return { line: start, orange: flake, bluefill: flake }
}

// Un candado abierto que viaja, y el mismo candado cerrado.
function travellingPadlock(): Cover {
  const arch = (x: number, foot: number) => path([[x - 15, 72], [x - 15, 50], ...range(13).map((k): Point => [x - 15 * Math.cos((Math.PI * k) / 12), 50 - 15 * Math.sin((Math.PI * k) / 12)]), [x + 15, foot]])
  const body = (x: number) => rect(x - 24, 72, 48, 38, 6)
  return { line: line(122, 91, 198, 91), blue: arch(90, 58) + body(90), bluefill: body(90), orange: arch(230, 72) + body(230), orangefill: body(230), dots: circle(90, 91) + circle(230, 91) }
}

// Las huellas de dos textos que se diferencian en una letra: en naranja, lo que cambia.
function changedPrint(): Cover {
  const [a, b] = ["gatito", "gatita"].map((text) => bitsOf(printOf(text)))
  const cell = (i: number) => rect(53 + (i % 18) * 12, 15 + Math.floor(i / 18) * 12, 9, 9, 2)
  const cells = range(180)
  return { line: cells.filter((i) => a[i] === b[i]).map(cell).join(""), orange: cells.filter((i) => a[i] !== b[i]).map(cell).join(""), orangefill: cells.filter((i) => a[i] !== b[i]).map(cell).join("") }
}

// La corriente de una tecla: entra, rebota en el espejo y vuelve por otro camino.
function enigmaCurrent(): Cover {
  const [step] = typeOn("A")
  const y = (letter: string) => 18 + (letter.charCodeAt(0) - 65) * 4.5
  const x = (k: number) => 50 + k * 44
  const bounce: Point = [x(4.7), (y(step.path[3]) + y(step.path[4])) / 2]
  const go: Point[] = [[x(0), y(step.input)], ...step.path.slice(0, 4).map((letter, i): Point => [x(i + 1), y(letter)]), bounce]
  const back: Point[] = [bounce, ...step.path.slice(4).map((letter, i): Point => [x(4 - i), y(letter)])]
  return { line: range(5).map((i) => rect(x(i) + 6, 10, 32, 130, 5)).join(""), orange: path(go), blue: path(back), dots: circle(x(0), y(step.input)) }
}

// Una red pequeña y la culpa que vuelve desde la salida.
function blameNetwork(): Cover {
  const layers: Point[][] = [[[70, 45], [70, 105]], [[140, 28], [140, 75], [140, 122]], [[210, 45], [210, 105]], [[268, 75]]]
  const wires = layers.slice(1).flatMap((layer, k) => layer.flatMap(([x, y]) => layers[k].map(([a, b]) => line(a, b, x, y)))).join("")
  const back = path([[268, 75], [210, 105], [140, 75], [70, 45]])
  return { line: wires, blue: layers.flat().map(([x, y]) => circle(x, y, 9)).join(""), bluefill: layers.flat().map(([x, y]) => circle(x, y, 9)).join(""), orange: back, dots: circle(268, 75, 5) }
}

// Personas y películas en el mismo plano: la que está en tu dirección.
function tastePlane(): Cover {
  const at = ({ x, y }: { x: number; y: number }): Point => [160 + x * 105, 75 - y * 56]
  const films = FILMS.map(at)
  const [bx, by] = films[1]
  return { line: line(30, 75, 290, 75) + line(160, 8, 160, 142), blue: films.map(([x, y]) => circle(x, y, 9)).join(""), bluefill: films.map(([x, y]) => circle(x, y, 9)).join(""), orange: line(160, 75, 160 + (bx - 160) * 0.72, 75 + (by - 75) * 0.72), dots: circle(160 + (bx - 160) * 0.72, 75 + (by - 75) * 0.72) }
}

// Una onda enredada arriba y sus tonos en barras abajo.
function toneBars(): Cover {
  const mixed = path(range(241).map((k): Point => [30 + (k * 260) / 240, 42 - 14 * waveOf(SIGNAL, k / 240)]))
  const bars = SIGNAL.map((amount, i) => rect(32 + i * 22, 136 - Math.max(amount * 46, 3), 16, Math.max(amount * 46, 3), 2))
  const loud = bars.filter((_, i) => SIGNAL[i] > 0).join("")
  return { orange: mixed, line: bars.filter((_, i) => SIGNAL[i] === 0).join(""), blue: loud, bluefill: loud }
}

// Una curva y, en la lupa, la recta en que se convierte.
function closeUp(): Cover {
  const f = (x: number) => 112 - 78 * Math.sin((x - 20) / 62) * Math.exp(-(x - 20) / 420)
  const [x, y] = [92, f(92)]
  return { blue: path(range(100).map((k): Point => [20 + k * 1.65, f(20 + k * 1.65)])), line: line(x + 4, y - 12, 224, 25) + line(x + 4, y + 12, 224, 125) + circle(x, y, 12), soft: circle(240, 75, 52), orange: line(191, 91, 289, 59), dots: circle(240, 75) }
}

function droppedShadow(): Cover {
  const foot: Point = [178, 83]
  const top: Point = [147, 20]
  const u: Point = [0.9, -0.44]
  const v: Point = [-0.44, -0.9]
  const corner = path([[foot[0] + 12 * u[0], foot[1] + 12 * u[1]], [foot[0] + 12 * (u[0] + v[0]), foot[1] + 12 * (u[1] + v[1])], [foot[0] + 12 * v[0], foot[1] + 12 * v[1]]])
  return { blue: line(40, 150.5, 300, 23.4), line: line(top[0], top[1], 100, 121.2) + line(top[0], top[1], 250, 47.8) + corner, orange: line(top[0], top[1], foot[0], foot[1]), dots: circle(top[0], top[1], 5) + circle(foot[0], foot[1], 5) }
}

// Dos tablas con la misma diagonal.
function twoDiagonals(): Cover {
  const cell = (left: number, i: number, j: number) => rect(left + j * 17, 12 + i * 17, 13, 13, 2)
  const both = [38, 184]
  const all = both.map((left) => range(6).map((i) => range(6).map((j) => (i === j ? "" : cell(left, i, j))).join("")).join("")).join("")
  const diagonal = both.map((left) => range(6).map((i) => cell(left, i, i)).join("")).join("")
  const made = both.map((left) => range(6).map((j) => rect(left + j * 17, 122, 13, 13, 2)).join("")).join("")
  return { line: all, blue: diagonal, bluefill: diagonal, orange: made, orangefill: made }
}

// Los pasos de una demostración y lo que se apoya en cada uno.
function proofSteps(): Cover {
  const row = (i: number) => rect(110, 14 + i * 32, 170, 22, 4)
  const given = [[38, 14], [38, 46], [38, 78]].map(([x, y]) => rect(x, y, 30, 22, 4)).join("")
  return { line: row(0) + row(1) + row(3), blue: given + line(68, 25, 110, 25) + line(68, 57, 110, 57) + line(195, 36, 195, 46) + line(195, 68, 195, 78) + line(195, 100, 195, 110), bluefill: given, orange: row(2) + line(68, 89, 110, 89), orangefill: row(2) }
}

// El código a un lado y la fórmula al otro.
function codeToFormula(): Cover {
  const code = [[0, 60], [14, 44], [14, 66], [0, 38]].map(([x, wide], i) => rect(36 + x, 34 + i * 24, wide, 9, 3)).join("")
  return { line: rect(22, 16, 118, 118, 6) + rect(180, 16, 118, 118, 6), blue: code, bluefill: code, orange: line(210, 76, 268, 76) + path([[222, 58], [230, 46], [238, 58]]) + circle(250, 52, 6) + rect(229, 90, 20, 20, 3), dots: circle(152, 75, 3) + circle(160, 75, 3) + circle(168, 75, 3) }
}

function pythagoras(): Cover {
  const [a, b] = [44, 70]
  const side = a + b
  const [x, y] = [160 - side / 2, 75 - side / 2]
  const inner = path([[x + a, y], [x + side, y + a], [x + b, y + side], [x, y + b]], true)
  const triangle = path([[x, y], [x + a, y], [x, y + b]], true)
  return { line: rect(x, y, side, side, 0), orange: inner, orangefill: inner, blue: triangle, bluefill: triangle }
}

// x′ = x² desde tres puntos: cada solución tiene su pared.
function walls(): Cover {
  const sx = (t: number) => 30 + t * 62
  const sy = (x: number) => 128 - x * 26
  const solution = (x0: number) => graph((t) => x0 / (1 - x0 * t), 0, 1 / x0 - 1 / 4.4, sx, sy)
  return { line: line(24, 128, 296, 128) + line(30, 12, 30, 138), blue: solution(0.7) + solution(0.27), orange: solution(0.38), soft: line(sx(1 / 0.38), 10, sx(1 / 0.38), 128), dots: circle(sx(0), sy(0.38)) }
}

// Embudo de la desigualdad fundamental alrededor de una solución.
function funnel(): Cover {
  const sx = (t: number) => 34 + t * 126
  const sy = (x: number) => 112 - x * 13
  const at = (c: number) => range(41).map((i): Point => [sx(i / 20), sy(c * Math.exp(i / 20))])
  return { line: line(24, 125, 296, 125), blue: path(at(0.5)), bluefill: path([...at(0.95), ...at(0.05).reverse()], true), orange: path(at(0.95)), dots: circle(sx(0), sy(0.95)) }
}

// La parábola del plano traza-determinante, con un foco y una silla.
function planarMap(): Cover {
  const spiral = range(90).map((i): Point => { const r = 2 + i * 0.27; return [160 + r * Math.cos(i / 6), 48 + r * Math.sin(i / 6)] })
  const branch = (sign: number) => graph((x) => sign * (90 / x), 4.2, 22, (x) => 160 + sign * x, (y) => 124 + y)
  return {
    line: line(20, 100, 300, 100) + line(160, 12, 160, 142),
    blue: graph((t) => (t * t) / 4, -4, 4, (t) => 160 + t * 34, (d) => 100 - d * 22),
    bluefill: `${graph((t) => (t * t) / 4, -4, 4, (t) => 160 + t * 34, (d) => 100 - d * 22)}Z`,
    orange: path(spiral) + branch(1) + branch(-1),
    dots: circle(262, 82, 6),
  }
}

// Órbitas torcidas a la izquierda y las mismas, rectas, a la derecha.
function straightened(): Cover {
  const rows = range(5).map((i) => 30 + i * 22)
  const bent = (y: number) => graph((x) => y + 16 * Math.sin(x / 26) + (x - 60) * 0.08, 0, 118, (x) => 22 + x, (v) => v)
  return { blue: rows.map(bent).join(""), line: line(150, 75, 172, 75) + line(172, 75, 165, 69) + line(172, 75, 165, 81), orange: rows.map((y) => line(184, y, 298, y)).join(""), dots: circle(80, 74 + 16 * Math.sin(58 / 26)) + circle(241, 74) }
}

// Resonancia: t·sen t entre las dos rectas que la envuelven.
function resonance(): Cover {
  const sx = (t: number) => 24 + t * 7
  const sy = (x: number) => 75 - x * 1.65
  return { line: line(18, 75, 302, 75), blue: line(24, 75, sx(38), sy(38)) + line(24, 75, sx(38), sy(-38)), orange: graph((t) => t * Math.sin(t), 0, 38, sx, sy, 320) }
}

const replicas = range(5).map((i) => 44 + 58 * i)
const sprintBars = rect(127, 96, 66, 28) + rect(127, 62, 66, 30) + rect(218, 86, 66, 38)
const readSet = rect(134, 30, 168, 90, 42)
const writeSet = rect(18, 38, 168, 74, 37)

const bell = (center: number, width: number) => (x: number) => Math.exp(-0.5 * ((x - center) / width) ** 2)

// Intervalos alrededor de μ, y uno que no la contiene.
function confidence(): Cover {
  const centers = [170, 146, 163, 214, 152, 175, 158]
  const bars = (pick: (i: number) => boolean) => centers.map((x, i) => (pick(i) ? line(x - 38, 24 + i * 17, x + 38, 24 + i * 17) : "")).join("")
  return { blue: line(160, 10, 160, 140), line: bars((i) => i !== 3), orange: bars((i) => i === 3), dots: circle(214, 75, 5) }
}

// La campana sobre los datos y la altura que da a cada uno.
function likelihoodSticks(): Cover {
  const f = bell(160, 48)
  const y = (value: number) => 122 - value * 96
  const data = [92, 128, 146, 182, 218]
  const curve = graph(f, 20, 300, (x) => x, y)
  return { line: line(16, 122, 304, 122), orange: curve, orangefill: curve, blue: data.map((x) => line(x, 122, x, y(f(x)))).join(""), dots: data.map((x) => circle(x, 122, 4.5)).join("") }
}

// Las dos hipótesis, la raya y los dos errores.
function twoBells(): Cover {
  const y = (value: number) => 122 - value * 96
  const cut = 168
  const area = (f: (x: number) => number, from: number, to: number) => `${path([[from, 122]])}${graph(f, from, to, (x) => x, y).replace("M", "L")}L${n(to)} 122Z`
  const [first, second] = [bell(118, 34), bell(206, 34)]
  return { line: line(16, 122, 304, 122) + line(cut, 14, cut, 136), blue: graph(first, 16, 304, (x) => x, y), bluefill: area(first, cut, 240), orange: graph(second, 16, 304, (x) => x, y), orangefill: area(second, 90, cut) }
}

// La ojiva empírica pegada a F.
function staircase(): Cover {
  const y = (value: number) => 128 - value * 106
  const F = (x: number) => 1 / (1 + Math.exp(-(x - 160) / 24))
  const data = [84, 126, 138, 151, 176, 184, 203, 236]
  return { line: line(16, 128, 304, 128), blue: graph(F, 16, 304, (x) => x, y), orange: path([[16, 128], ...data.flatMap((x, i): Point[] => [[x, y(i / data.length)], [x, y((i + 1) / data.length)]]), [304, y(1)]]) }
}

// Tres grupos con su media, y la media de todos.
function threeGroups(): Cover {
  const groups = [[96, 34], [178, 75], [204, 116]]
  const spread = [-30, -12, 4, 15, 23]
  return {
    line: range(15).map((i) => line(160, 6 + i * 10, 160, 11 + i * 10)).join(""),
    orange: groups.map(([x, y]) => spread.map((d, i) => line(x, y - 12 + i * 6, x + d, y - 12 + i * 6)).join("")).join(""),
    blue: groups.map(([x, y]) => line(x, y - 17, x, y + 17)).join(""),
    dots: groups.map(([x, y]) => spread.map((d, i) => circle(x + d, y - 12 + i * 6, 2.6)).join("")).join(""),
  }
}

// El área en columnas (Riemann) y, encima, las franjas de altura de Lebesgue.
function twoCuts(): Cover {
  const f = (x: number) => 1.35 + 0.8 * Math.sin(1.6 * x) + 0.4 * Math.sin(3.7 * x + 0.6)
  const sx = (x: number) => 26 + x * 67
  const sy = (y: number) => 128 - y * 48
  const level = (x: number) => Math.floor(f(x) / 0.45) * 0.45
  const xs = range(134).map((i) => (i + 0.5) / 33.5)
  const steps: Point[] = [[sx(0), 128], ...xs.flatMap((x): Point[] => [[sx(x - 0.0149), sy(level(x))], [sx(x + 0.0149), sy(level(x))]]), [sx(4), 128]]
  return {
    line: line(24, 128, 296, 128) + [1, 2, 3, 4].map((i) => line(26, sy(i * 0.45), 294, sy(i * 0.45))).join(""),
    orangefill: path(steps, true),
    orange: path(steps),
    blue: graph(f, 0, 4, sx, sy, 90),
  }
}

// Un disco con cuadrados diádicos por dentro.
function dyadicDisc(): Cover {
  const squares = dyadicSquares("disco", 3).map(({ order, i, j }) => {
    const side = 62 / 2 ** order
    const [x, y] = [160 + i * side, 75 - (j + 1) * side]
    return path([[x, y], [x + side, y], [x + side, y + side], [x, y + side]], true)
  })
  return { orange: squares.join(""), orangefill: squares.join(""), blue: circle(160, 75, 62) }
}

// Bloques de la misma área que se van, y el techo que no los deja.
function escaping(): Cover {
  const blocks = [0, 1, 2].map((i) => rect(96 + i * 68, 74, 44, 54, 2))
  return {
    line: line(24, 128, 296, 128),
    orange: blocks.join(""),
    orangefill: blocks.join(""),
    blue: graph((x) => 110 / (1 + x) ** 2, 0, 4, (x) => 28 + x * 67, (y) => 126 - y),
  }
}

// Tres círculos encadenados y la suma parcial que dibujan.
function epicycles(): Cover {
  const at = 5.1
  const unit = 62
  const joints: Point[] = [[70, 75]]
  for (const k of [1, 3, 5]) {
    const [x, y] = joints[joints.length - 1]
    joints.push([x + radius(k) * unit * Math.cos(k * at), y + radius(k) * unit * Math.sin(k * at)])
  }
  const sx = (x: number) => 160 + x * 22
  const sy = (y: number) => 75 - (y - 0.5) * unit
  const tip = joints[3]
  return {
    line: joints.slice(0, 3).map(([x, y], i) => circle(x, y, radius(2 * i + 1) * unit)).join("") + path(joints) + line(tip[0], tip[1], sx(at), tip[1]),
    blue: line(sx(0), sy(0), sx(Math.PI), sy(0)) + line(sx(Math.PI), sy(1), sx(2 * Math.PI), sy(1)),
    orange: graph((x) => fourierStep(5, x), 0, at, sx, sy, 120),
    dots: circle(tip[0], tip[1], 4.5) + circle(sx(at), tip[1], 4.5),
  }
}

// El círculo unidad y la elipse en la que lo convierte una matriz, con sus semiejes.
function circleToEllipse(): Cover {
  const a: Mat = [[1.5, 0], [0.7, 1]]
  const { sigma, last } = turnStretchTurn(a)
  const [cx, cy, unit] = [215, 75, 34]
  const at = ([x, y]: Point): Point => [cx + x * unit, cy - y * unit]
  const ring = range(60).map((i): Point => [Math.cos((i * Math.PI) / 30), Math.sin((i * Math.PI) / 30)])
  const ellipse = path(ring.map((p) => at(apply(a, p))), true)
  const [one, two] = [at(apply(turn(last), [sigma[0], 0])), at(apply(turn(last), [0, sigma[1]]))]
  return {
    line: circle(72, 75, unit) + line(120, 75, 142, 75) + line(142, 75, 134, 69) + line(142, 75, 134, 81),
    orange: ellipse,
    orangefill: ellipse,
    blue: line(72, 75, 72 + unit, 75) + line(72, 75, 72, 75 - unit) + line(cx, cy, ...one) + line(cx, cy, ...two),
  }
}

// Dos rectas casi paralelas: el corte salta de un punto a otro al mover una un pelo.
function nearlyParallel(): Cover {
  return {
    blue: line(24, 118, 296, 32),
    soft: line(24, 102, 296, 48),
    orange: line(24, 94.2, 296, 40.2),
    dots: circle(160, 75, 4) + circle(226.3, 54),
  }
}

// Los tres puntos del ejemplo, su recta y los cuadrados de los errores.
function errorSquares(): Cover {
  const points: Point[] = [[0, 0], [1, 2], [2, 1]]
  const { slope, intercept } = bestLine(points)
  const [sx, sy] = [(x: number) => 105 + x * 50, (y: number) => 126 - y * 50]
  const at = (x: number) => slope * x + intercept
  const sides = points.map(([x, y]) => {
    const side = Math.abs(y - at(x)) * 50
    return rect(y > at(x) ? sx(x) - side : sx(x), sy(Math.max(y, at(x))), side, side, 1)
  }).join("")
  return { line: line(24, 138, 296, 138), orange: sides, orangefill: sides, blue: graph(at, -1.4, 3.6, sx, sy, 1), dots: points.map(([x, y]) => circle(sx(x), sy(y))).join("") }
}

// La escalera de Gauss-Seidel entre dos rectas.
function stairs(): Cover {
  const system: System = { a: [[3, -2], [-2, 3]], b: [1, 1] }
  const [sx, sy] = [(x: number) => 214 + (x - 1) * 62, (y: number) => 46 - (y - 1) * 42]
  const steps = iteration(system, "gauss-seidel", [-1.9, -1.2], 5)
  const walk = steps.flatMap(({ x, corner }): Point[] => [corner, x]).map(([x, y]): Point => [sx(x), sy(y)])
  return {
    blue: graph((x) => (3 * x - 1) / 2, -0.6, 1.5, sx, sy, 1) + graph((x) => (1 + 2 * x) / 3, -2, 2.2, sx, sy, 1),
    orange: path(walk),
    dots: circle(...walk[0]) + circle(sx(1), sy(1)),
  }
}

// El salto y su preimagen, que se queda con un extremo.
function jumpPreimage(): Cover {
  return {
    line: line(24, 128, 296, 128),
    soft: rect(24, 38, 272, 26) + line(160, 24, 160, 128),
    blue: line(40, 112, 156, 86) + line(160, 60, 288, 26),
    orange: line(160, 128, 238, 128) + line(24, 38, 24, 64),
    orangefill: circle(160, 60, 4.5) + circle(160, 128, 4.5),
    dots: circle(156, 86, 4),
  }
}

// Intervalos que se solapan sobre [0, 1] y los cuatro que bastan.
function fewIntervals(): Cover {
  const bar = (from: number, to: number, y: number) => rect(from, y, to - from, 9)
  return {
    line: line(40, 128, 280, 128) + line(40, 121, 40, 135) + line(280, 121, 280, 135),
    soft: bar(70, 140, 38) + bar(150, 206, 54) + bar(120, 170, 86) + bar(212, 262, 102) + bar(30, 76, 102),
    orange: bar(24, 104, 22) + bar(94, 166, 70) + bar(158, 232, 22) + bar(222, 296, 70),
    orangefill: bar(24, 104, 22) + bar(94, 166, 70) + bar(158, 232, 22) + bar(222, 296, 70),
  }
}

// Un cuadrado con las flechas de un toro y el toro que sale.
function squareToTorus(): Cover {
  const ellipse = (rx: number, ry: number) => `${path(range(73).map((i) => [230 + rx * Math.cos((i * Math.PI) / 36), 75 + ry * Math.sin((i * Math.PI) / 36)]))}Z`
  const arc = (from: number, to: number, y: number, rx: number, ry: number) => path(range(25).map((i) => { const a = from + ((to - from) * i) / 24; return [230 + rx * Math.cos(a), y + ry * Math.sin(a)] }))
  return {
    line: line(134, 75, 152, 75) + line(146, 69, 152, 75) + line(146, 81, 152, 75),
    soft: rect(32, 35, 80, 80),
    blue: ellipse(64, 40) + arc(0.15 * Math.PI, 0.85 * Math.PI, 64, 34, 18) + arc(1.12 * Math.PI, 1.88 * Math.PI, 82, 27, 15),
    bluefill: ellipse(64, 40),
    orange: line(32, 35, 32, 115) + line(112, 35, 112, 115) + [32, 112].map((x) => line(x - 6, 79, x, 71) + line(x + 6, 79, x, 71)).join("") + [35, 115].map((y) => line(32, y, 112, y) + [70, 77].map((x) => line(x - 6, y - 6, x, y) + line(x - 6, y + 6, x, y)).join("")).join(""),
  }
}

// Tres procesos que se turnan la CPU.
function turns(): Cover {
  const rows = [30, 66, 102]
  const x = (slot: number) => 34 + slot * 28
  const own = (slots: number[], y: number) => slots.map((slot) => rect(x(slot), y, 26, 22)).join("")
  return {
    line: rows.map((y) => line(30, y + 28, 292, y + 28)).join(""),
    blue: own([0, 3, 6, 8], rows[0]),
    bluefill: own([0, 3, 6, 8], rows[0]),
    orange: own([1, 4, 7], rows[1]),
    orangefill: own([1, 4, 7], rows[1]),
    soft: own([2, 5], rows[2]),
  }
}

// Cada proceso (redondo) espera el recurso (cuadrado) que tiene el otro.
function waitingCycle(): Cover {
  const [left, right, top, bottom] = [[84, 75], [236, 75], [160, 32], [160, 118]]
  const arrow = ([x1, y1]: number[], [x2, y2]: number[]) => {
    const [dx, dy] = [(x2 - x1) / Math.hypot(x2 - x1, y2 - y1), (y2 - y1) / Math.hypot(x2 - x1, y2 - y1)]
    const [ax, ay, bx, by] = [x1 + 27 * dx, y1 + 27 * dy, x2 - 29 * dx, y2 - 29 * dy]
    return line(ax, ay, bx, by) + path([[bx - 9 * dx - 6 * dy, by - 9 * dy + 6 * dx], [bx, by], [bx - 9 * dx + 6 * dy, by - 9 * dy - 6 * dx]])
  }
  const boxes = [top, bottom].map(([x, y]) => rect(x - 20, y - 16, 40, 32, 5)).join("")
  const people = [left, right].map(([x, y]) => circle(x, y, 20)).join("")
  return { line: boxes, blue: people, bluefill: people, orange: arrow(left, top) + arrow(top, right) + arrow(right, bottom) + arrow(bottom, left) }
}

// Las páginas de un proceso, en orden, repartidas por los marcos de la RAM.
function pagesToFrames(): Cover {
  const pages = range(4).map((i) => 14 + 31 * i)
  const frames = range(6).map((i) => 8 + 22.5 * i)
  const target = [3, 0, 4, 1]
  return {
    line: frames.map((y) => rect(206, y, 74, 20, 3)).join(""),
    blue: pages.map((y) => rect(40, y, 74, 28, 3)).join(""),
    bluefill: pages.map((y) => rect(40, y, 74, 28, 3)).join(""),
    orange: pages.map((y, i) => line(114, y + 14, 206, frames[target[i]] + 10)).join(""),
    orangefill: target.map((i) => rect(206, frames[i], 74, 20, 3)).join(""),
  }
}

// Una ficha con las direcciones de unos bloques desperdigados por el disco.
function scatteredBlocks(): Cover {
  const cell = (i: number) => [150 + 25 * (i % 6), 14 + 25 * Math.floor(i / 6)]
  const blocks = [3, 13, 10, 25]
  const box = (i: number) => rect(cell(i)[0], cell(i)[1], 21, 21, 3)
  return {
    line: rect(24, 20, 66, 110, 6),
    soft: range(30).filter((i) => !blocks.includes(i)).map(box).join(""),
    blue: blocks.map((_, i) => line(34, 38 + 25 * i, 80, 38 + 25 * i)).join(""),
    orange: blocks.map(box).join("") + blocks.map((block, i) => line(80, 38 + 25 * i, cell(block)[0], cell(block)[1] + 10)).join(""),
    orangefill: blocks.map(box).join(""),
  }
}

// Cinco instrucciones por cinco etapas: cada una empieza un ciclo después.
function pipelineStairs(): Cover {
  const cell = (row: number, stage: number) => rect(26 + 30 * (row + stage), 14 + 25 * row, 27, 21, 3)
  const rows = range(5)
  const all = (stages: number[]) => rows.flatMap((row) => stages.map((stage) => cell(row, stage))).join("")
  return { soft: all([0, 4]), blue: all([1, 3]), bluefill: all([1, 3]), orange: all([2]), orangefill: all([2]) }
}

// Una matriz recorrida en zigzag por filas, con las líneas de caché que se traen.
function rowsWalk(): Cover {
  const y = (row: number) => 27 + 24 * row
  return {
    soft: range(5).flatMap((row) => range(8).map((i) => rect(66 + 24 * i, y(row) - 10, 21, 21, 2))).join(""),
    bluefill: [0, 1].flatMap((half) => rect(64 + 96 * half, y(0) - 12, 94, 25, 4)).join("") + rect(64, y(1) - 12, 94, 25, 4),
    blue: [0, 1].flatMap((half) => rect(64 + 96 * half, y(0) - 12, 94, 25, 4)).join("") + rect(64, y(1) - 12, 94, 25, 4),
    orange: line(76, y(0), 244, y(0)) + line(244, y(0), 76, y(1)) + line(76, y(1), 124, y(1)),
    dots: circle(124, y(1), 6),
  }
}

// La parte que se reparte entre 1, 2, 4… núcleos y la que no baja nunca.
function amdahlBars(): Cover {
  const rows = range(5)
  const wide = (row: number) => 188 / 2 ** row
  const bars = rows.map((row) => rect(100, 16 + 25 * row, Math.max(wide(row), 9), 18, 2)).join("")
  const fixed = rows.map((row) => rect(32, 16 + 25 * row, 66, 18, 2)).join("")
  return { orange: fixed, orangefill: fixed, blue: bars, bluefill: bars, line: line(99, 6, 99, 144) }
}

// Los números de una coma flotante de juguete: apretados cerca del 0 y separados lejos.
function floatLine(): Cover {
  const sx = (x: number) => 18 + x * 40
  const stored = 5
  return {
    line: line(10, 92, 310, 92),
    blue: toyFloats(2).filter((x) => x !== stored).map((x) => line(sx(x), 74, sx(x), 110)).join(""),
    orange: line(sx(stored), 70, sx(stored), 114) + path([[sx(4.6), 34], [sx(stored), 60]]),
    dots: circle(sx(4.6), 34),
  }
}

// Tres tangentes de Newton sobre x³ − x.
function newtonTangents(): Cover {
  const sx = (x: number) => 160 + x * 92
  const sy = (y: number) => 88 - y * 42
  const { points } = newtonPath(-0.7)
  const jumps = points.slice(0, 3).map((x, i) => path([[sx(x), sy(0)], [sx(x), sy(wave(x))], [sx(points[i + 1]), sy(0)]])).join("")
  return { line: line(10, sy(0), 310, sy(0)), blue: graph(wave, -1.4, 1.5, sx, sy), orange: jumps, dots: circle(sx(points[0]), sy(0)) }
}

// Runge: once nodos iguales y un polinomio que se dispara en los bordes.
function rungeWiggle(): Cover {
  const sx = (x: number) => 160 + x * 28
  const sy = (y: number) => 112 - y * 47
  const { nodes, p } = rungeFit("equiespaciados", 11)
  return { line: line(10, sy(0), 310, sy(0)), blue: graph(runge, -5, 5, sx, sy), orange: graph(p, -5, 5, sx, sy, 160), dots: nodes.map((x) => circle(sx(x), sy(runge(x)), 3.5)).join("") }
}

// El error al derivar: baja con la fórmula, sube con el redondeo.
function errorValley(): Cover {
  const teeth = [0, 5, -4, 6, -6, 3, -5, 7, -3, 4, 0]
  const up = teeth.map((dy, i): Point => [150 + i * 14, 124 - i * 9.5 + dy])
  return { line: line(24, 140, 300, 140) + line(24, 14, 24, 140), blue: line(40, 24, 176, 146), orange: path([[40, 26], ...up]), dots: circle(150, 124) }
}

// El cuadrado de la población: pocos enfermos, casi todos positivos, y muchos sanos con una franja de positivos.
function positiveStrip(): Cover {
  const [x, y, size, thin] = [97, 12, 126, 16]
  return {
    line: rect(x, y, size, size, 2),
    soft: rect(x + thin, y, size - thin, size, 2),
    orange: rect(x, y + 8, thin, size - 8, 1),
    orangefill: rect(x, y + 8, thin, size - 8, 1),
    blue: rect(x + thin + 3, y + size - 26, size - thin - 3, 26, 1),
    bluefill: rect(x + thin + 3, y + size - 26, size - thin - 3, 26, 1),
  }
}

// La suma de cuatro dados en barras y la campana encima.
function bellBars(): Cover {
  const { from, p, mean, sd } = sumLaw([1, 1, 1, 1, 1, 1], 4)
  const sx = (z: number) => 160 + z * 44
  const sy = (density: number) => 130 - density * 260
  const wide = 44 / sd
  const bars = p.map((value, i) => rect(sx((from + i - mean) / sd) - wide / 2 + 1, sy(value * sd), wide - 2, 130 - sy(value * sd), 0.1)).join("")
  return { line: line(16, 130, 304, 130), orangefill: bars, orange: bars, blue: graph((z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI), -3.2, 3.2, sx, sy) }
}

// La normal de dos variables desde arriba, con un corte y su campana.
function tiltedRings(): Cover {
  const [rho, x] = [0.75, 0.8]
  const narrow = Math.sqrt(1 - rho * rho)
  const [sx, sy] = [(value: number) => 150 + value * 38, (value: number) => 75 - value * 27]
  const ring = (r: number) => path(range(72).map((k): Point => { const a = (k * Math.PI) / 36; return [sx(r * Math.cos(a)), sy(r * (rho * Math.cos(a) + narrow * Math.sin(a)))] }), true)
  const bell = path(range(61).map((i): Point => { const y = -2.4 + i * 0.09; return [sx(x + 1.5 * Math.exp(-(((y - rho * x) / narrow) ** 2) / 2)), sy(y)] }))
  return { blue: [2.4, 1.7, 1].map(ring).join(""), bluefill: ring(2.4), orange: bell, orangefill: bell, dots: circle(sx(x), sy(rho * x), 4) }
}

// Una campana, la misma del revés y cada valor unido con su contrario.
function mirroredBells(): Cover {
  const sx = (z: number) => 160 + z * 42
  const curve = (side: number) => graph((z) => side * Math.exp((-z * z) / 2), -3.2, 3.2, sx, (y) => 75 - side * 20 - y * 44)
  const values = [-1.9, -0.8, 1.2]
  return { line: values.map((z) => line(sx(z), 55, sx(-z), 95)).join(""), blue: curve(1), orange: curve(-1), dots: values.map((z) => circle(sx(z), 55, 4) + circle(sx(-z), 95, 4)).join("") }
}

// La circunferencia, las rectas de nivel y la que solo la toca, con los dos gradientes.
function touchingLines(): Cover {
  const [sx, sy] = [(x: number) => 150 + x * 46, (y: number) => 84 - y * 46]
  const level = (c: number) => line(sx(c / 2 - 1.15), sy(c / 2 + 1.15), sx(c / 2 + 1.15), sy(c / 2 - 1.15))
  const [x, y] = [sx(Math.SQRT1_2), sy(Math.SQRT1_2)]
  const arrow = (length: number) => line(x, y, x + length, y - length) + line(x + length, y - length, x + length - 9, y - length + 2) + line(x + length, y - length, x + length - 2, y - length + 9)
  return { line: [-1.4, -0.7, 0, 0.7].map(level).join(""), blue: circle(sx(0), sy(0), 46), orange: level(Math.SQRT2) + arrow(30), dots: circle(x, y) }
}

// La armónica alternada, reordenada para que sume 1,3.
function zigzag(): Cover {
  const [sx, sy] = [(i: number) => 20 + i * 9.4, (value: number) => 132 - value * 78]
  const sums: Point[] = [[sx(0), sy(0)], ...rearrange(1.3, 29).map(({ sum }, i): Point => [sx(i + 1), sy(sum)])]
  return { line: line(16, 132, 304, 132), blue: range(16).map((i) => line(20 + i * 18, sy(1.3), 30 + i * 18, sy(1.3))).join(""), orange: path(sums), dots: circle(...sums[29], 4.5) }
}

// La parábola entre la suma inferior y la superior.
function squeezed(): Cover {
  const [sx, sy] = [(x: number) => 40 + x * 240, (y: number) => 132 - y * 114]
  const { pieces } = darbouxSums("parabola", evenCuts(8))
  const boxes = pieces.map(({ from, to, min, max }) => rect(sx(from) + 0.5, sy(max), sx(to) - sx(from) - 1, sy(min) - sy(max), 0.1)).join("")
  return { line: line(24, 132, 296, 132), soft: pieces.slice(1).map(({ from, to, min }) => rect(sx(from) + 0.5, sy(min), sx(to) - sx(from) - 1, 132 - sy(min), 0.1)).join(""), orange: boxes, orangefill: boxes, blue: graph((x) => x * x, 0, 1, sx, sy) }
}

// xⁿ, la banda alrededor del 0 y el trozo que se escapa.
function epsilonBand(): Cover {
  const [sx, sy] = [(x: number) => 36 + x * 248, (y: number) => 106 - y * 86]
  return {
    line: [2, 4, 8].map((k) => graph((x) => x ** k, 0, 1, sx, sy)).join(""),
    bluefill: rect(36, sy(0.3), 248, sy(-0.3) - sy(0.3), 0.1),
    blue: line(36, sy(0), 284, sy(0)) + line(36, sy(0.3), 284, sy(0.3)) + line(36, sy(-0.3), 284, sy(-0.3)),
    orange: graph((x) => x ** 18, 0, 1, sx, sy, 120),
    dots: circle(sx(1), sy(1)),
  }
}

// El autómata que reconoce lo que acaba en 11, con la ficha en el estado de aceptación.
function machine(): Cover {
  const [y, r] = [88, 21]
  const spots = [66, 160, 254]
  const tip = (x: number, dy: number) => line(x - 9, y + dy - 6, x, y + dy) + line(x - 9, y + dy + 6, x, y + dy)
  const loop = (x: number) => path(range(17).map((i): Point => [x - 13 * Math.cos((Math.PI * (i * 1.5 - 4)) / 16), y - r - 14 - 15 * Math.sin((Math.PI * (i * 1.5 - 4)) / 16)]))
  return {
    line: line(24, y, 42, y) + tip(43, 0) + loop(66) + path(range(25).map((i): Point => [240 - (160 * i) / 24, y + 17 + 26 * Math.sin((Math.PI * i) / 24)])),
    blue: spots.map((x) => circle(x, y, r)).join("") + circle(254, y, r - 5),
    orange: line(66 + r, y, 160 - r - 2, y) + tip(160 - r - 1, 0) + line(160 + r, y, 254 - r - 2, y) + tip(254 - r - 1, 0),
    dots: circle(254, y, 7),
  }
}

// La pila de aaabbb y la montaña de su altura.
function stackMountain(): Cover {
  const [sx, sy] = [(x: number) => 122 + x * 28, (y: number) => 126 - y * 32]
  const boxes = range(3).map((k) => rect(42, 126 - (k + 1) * 32 + 3, 44, 27, 4)).join("")
  return {
    line: path([[36, 18], [36, 130], [92, 130], [92, 18]]) + range(4).map((k) => line(116, sy(k), 296, sy(k))).join(""),
    orangefill: boxes,
    orange: boxes + path([0, 1, 2, 3, 2, 1, 0].map((height, i): Point => [sx(i), sy(height)])),
    dots: circle(sx(6), sy(0)),
  }
}

// La casa que se dibuja de un trazo: lo que ya está hecho y lo que falta.
function pencilHouse(): Cover {
  const at: Point[] = [[118, 134], [202, 134], [202, 62], [118, 62], [160, 18]]
  const join = (pairs: Point[]) => pairs.map(([a, b]) => line(...at[a], ...at[b])).join("")
  return { line: join([[2, 4], [3, 4], [1, 3]]), orange: join([[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]), blue: at.map(([x, y]) => circle(x, y, 7)).join(""), bluefill: at.map(([x, y]) => circle(x, y, 7)).join(""), dots: circle(202, 62, 6) }
}

// El mismo reparto en un árbol torcido (gris) y en uno equilibrado.
function balancedTrees(): Cover {
  const fallen = range(5).map((i): Point => [36 + i * 21, 22 + i * 26])
  const spots: Point[] = [[232, 34], [192, 76], [272, 76], [172, 118], [212, 118], [252, 118], [292, 118]]
  const links = [1, 2, 3, 4, 5, 6].map((i) => line(...spots[(i - 1) >> 1], ...spots[i])).join("")
  const discs = spots.map(([x, y]) => circle(x, y, 10)).join("")
  return { line: path(fallen) + fallen.map(([x, y]) => circle(x, y, 8)).join(""), blue: links + discs, bluefill: discs, orangefill: circle(232, 34, 10), orange: circle(232, 34, 10) }
}

// Una tabla con sus casillas: dos claves quieren la misma y una salta.
function hashTable(): Cover {
  const x = (i: number) => 30 + i * 33
  const cells = range(8).map((i) => rect(x(i), 92, 29, 29, 4)).join("")
  const full = [1, 3, 4].map((i) => rect(x(i) + 3, 95, 23, 23, 3)).join("")
  const hop = (from: number, to: number) => path(range(17).map((i): Point => [x(from) + 14 + ((x(to) - x(from)) * i) / 16, 86 - 26 * Math.sin((Math.PI * i) / 16)]))
  return { line: cells, bluefill: full, blue: full, orange: line(x(3) + 14, 18, x(3) + 14, 80) + hop(3, 4) + hop(4, 5) + rect(x(5) + 3, 95, 23, 23, 3), orangefill: rect(x(5) + 3, 95, 23, 23, 3), dots: circle(x(3) + 14, 18, 6) }
}

// El montículo y su vector debajo, con el menor arriba.
function heapVector(): Cover {
  const spots: Point[] = [[160, 20], [106, 52], [214, 52], [79, 86], [133, 86], [187, 86], [241, 86]]
  const links = [1, 2, 3, 4, 5, 6].map((i) => line(...spots[(i - 1) >> 1], ...spots[i])).join("")
  const discs = spots.map(([x, y]) => circle(x, y, 9)).join("")
  const cells = range(7).map((i) => rect(69 + i * 26, 114, 26, 22, 2)).join("")
  return { line: links, blue: discs + cells, bluefill: discs, orange: circle(160, 20, 9) + rect(69, 114, 26, 22, 2), orangefill: circle(160, 20, 9) + rect(69, 114, 26, 22, 2) }
}

// Una superficie sobre un disco, como una malla de círculos y radios.
const disc = (f: (x: number, y: number) => number, tall: number, middle: number, size: number) => {
  const at = (x: number, y: number): Point => { const [a, b] = project([x, y, f(x, y) * tall], 0.55, 0.48); return [160 + a * size, middle - b * size] }
  const polar = (r: number, k: number, count: number) => at(r * Math.cos((2 * Math.PI * k) / count), r * Math.sin((2 * Math.PI * k) / count))
  const ring = (r: number) => path(range(48).map((k) => polar(r, k, 48)), true)
  const mesh = [0.25, 0.5, 0.75, 1].map(ring).join("") + range(12).map((k) => path(range(9).map((i) => polar(i / 8, k, 12)))).join("")
  return { at, ring, mesh }
}

// La superficie lisa del artículo y su plano tangente.
function tangentPlane(): Cover {
  const [a, b] = ZOOMED.lisa.slope
  const surface = disc(ZOOMED.lisa.f, 0.62, 75, 84)
  const plane = disc((x, y) => a * x + b * y, 0.62, 75, 84)
  return { blue: surface.mesh, bluefill: surface.ring(1), orange: plane.ring(1), orangefill: plane.ring(1), dots: circle(...plane.at(0, 0)) }
}

// Una silla con sus dos direcciones propias.
function saddle(): Cover {
  const form: Hessian = { a: 0.7, b: 0.25, c: -0.7 }
  const surface = disc((x, y) => quadratic(form, x, y), 0.62, 76, 86)
  const turn = (eigen(form).angle * Math.PI) / 180
  const along = (angle: number) => path(range(21).map((i) => surface.at((i / 10 - 1) * Math.cos(angle), (i / 10 - 1) * Math.sin(angle))))
  return { soft: surface.mesh, blue: along(turn), orange: along(turn + Math.PI / 2), dots: circle(...surface.at(0, 0)) }
}

// La circunferencia, una ventana que vale y otra que no.
function windowOnCircle(): Cover {
  const [cx, cy, r] = [150, 75, 56]
  const arc = path(range(33).map((i): Point => { const x = 0.25 + (0.6 * i) / 32; return [cx + r * x, cy - r * Math.sqrt(1 - x * x)] }))
  return {
    line: line(40, cy, 280, cy) + line(cx, 8, cx, 142),
    blue: circle(cx, cy, r),
    bluefill: rect(cx + 0.25 * r, 12, 0.6 * r, 40, 3),
    soft: rect(cx + 0.25 * r, 12, 0.6 * r, 40, 3),
    orange: arc + rect(cx + r - 15, cy - 20, 30, 40, 3),
    orangefill: rect(cx + r - 15, cy - 20, 30, 40, 3),
    dots: circle(cx + 0.6 * r, cy - 0.8 * r) + circle(cx + r, cy),
  }
}

// Cada cuadrado tiene el doble de lado que el anterior, y dentro lleva el de antes.
function doubledSquares(): Cover {
  const sides = [13, 26, 52, 104]
  const x = (i: number) => 30 + sides.slice(0, i).reduce((sum, side) => sum + side + 18, 0)
  const box = (i: number, side: number) => rect(x(i), 128 - side, side, side, 2)
  return { line: line(18, 129, 302, 129), orangefill: range(4).map((i) => box(i, sides[i])).join(""), orange: range(4).map((i) => box(i, sides[i])).join(""), bluefill: range(3).map((i) => box(i + 1, sides[i])).join(""), blue: range(3).map((i) => box(i + 1, sides[i])).join("") }
}

// Barras a medio ordenar, con dos que se van a cambiar.
function sortedBars(): Cover {
  const bar = (value: number, i: number) => rect(35 + i * 26, 130 - value * 11, 20, value * 11, 3)
  const values = [1, 2, 3, 4, 9, 6, 7, 5, 10, 8]
  const hot = (i: number) => i === 4 || i === 7
  const rest = values.map((value, i) => (hot(i) ? "" : bar(value, i))).join("")
  const pair = values.map((value, i) => (hot(i) ? bar(value, i) : "")).join("")
  return { line: line(22, 131, 304, 131), blue: rest, bluefill: rest, orange: pair, orangefill: pair }
}

// La mochila de los apuntes, llena: ancho, los kilos; alto, lo que vale cada kilo.
function packedSack(): Cover {
  const items: [number, number][] = [[3, 22], [1, 20], [2, 15], [4, 12]]
  let x = 80
  const blocks = items.map(([weight, tall]) => {
    const block = rect(x + 1, 126 - tall * 4.4, weight * 16 - 2, tall * 4.4, 3)
    x += weight * 16
    return block
  }).join("")
  return { line: path([[76, 18], [76, 130], [244, 130], [244, 18]]), orange: blocks, orangefill: blocks }
}

// La ola ha llegado a la mitad de la red.
function waveFront(): Cover {
  const at = [[42, 75], [122, 32], [122, 118], [206, 46], [214, 112], [284, 74]]
  const link = (a: number, b: number) => line(at[a][0], at[a][1], at[b][0], at[b][1])
  const arc = (r: number) => `M${n(42 + r * Math.cos(1))} ${n(75 - r * Math.sin(1))}a${r} ${r} 0 0 1 0 ${n(2 * r * Math.sin(1))}`
  const [near, far] = [at.slice(0, 3), at.slice(3)].map((group) => group.map(([x, y]) => circle(x, y, 10)).join(""))
  return { soft: link(1, 3) + link(2, 4) + link(3, 5) + link(4, 5) + link(2, 3), blue: link(0, 1) + link(0, 2) + near, bluefill: near, line: far, orange: arc(38) + arc(68) }
}

// Dos tubos llenos y uno por el que se devuelve.
function pipes(): Cover {
  const ends = circle(36, 104, 12) + circle(284, 104, 12)
  const water = line(50, 98, 142, 98) + line(50, 110, 142, 110) + line(178, 98, 270, 98) + line(178, 110, 270, 110)
  return { line: line(46, 90, 146, 40) + line(174, 40, 274, 90), blue: water + ends, bluefill: rect(50, 98, 92, 12, 0.1) + rect(178, 98, 92, 12, 0.1) + ends, orange: circle(160, 34, 12) + circle(160, 104, 12) + line(160, 50, 160, 88) + line(153, 80, 160, 88) + line(167, 80, 160, 88), orangefill: circle(160, 34, 12) + circle(160, 104, 12) }
}

// Los ocho pueblos con su árbol mínimo y una arista que sobra.
function townTree(): Cover {
  const place = ([x, y]: [number, number]) => [16 + x * 29, 142 - y * 23]
  const draw = (edges: number[]) => edges.map((i) => { const [a, b] = [place(TOWNS.at[TOWNS.links[i].from]), place(TOWNS.at[TOWNS.links[i].to])]; return line(a[0], a[1], b[0], b[1]) }).join("")
  const rest = TOWNS.links.map((_, i) => i).filter((i) => !KRUSKAL.includes(i))
  const towns = TOWNS.at.map((at) => circle(place(at)[0], place(at)[1], 7)).join("")
  return { soft: draw(rest), blue: draw(KRUSKAL), dots: towns }
}

// La región de los apuntes con sus contornos, y el último, que solo toca una esquina.
function pushedLine(): Cover {
  const place = ([x, y]: Vec): Point => [70 + x * 26, 134 - y * 22]
  const contour = (z: number) => [0, 8.5].map((x): Point => place([x, (-z - x) / 3]))
  const region = path(regionOf(PUSHED.rows, [9, 9]).map(place), true)
  const [bx, by] = place([4 / 3, 14 / 3])
  return { line: line(30, 134, 306, 134) + line(70, 8, 70, 146), soft: [-4, -8, -12].map((z) => path(contour(z))).join(""), blue: region, bluefill: region, orange: path(contour(-46 / 3)), dots: circle(bx, by, 6.5) }
}

// El cono de las cuatro columnas y b dentro.
function coneOfColumns(): Cover {
  const place = ([x, y]: Vec): Point => [116 + x * 30, 104 - y * 30]
  const ray = (v: Vec) => { const [x, y] = place(v); return line(116, 104, x, y) }
  const [bx, by] = place([2.1, 2.2])
  return { line: line(20, 104, 300, 104) + line(116, 8, 116, 144), bluefill: path([[116, 104], place([2.6, -1.3]), place([5.4, -1.3]), place([5.4, 3.2]), place([0, 3.2])], true), blue: COLUMNS.map((column) => ray(column)).join(""), orange: ray([2.1, 2.2]), dots: circle(bx, by, 6.5) }
}

// Dos tablas y las parejas que encajan; el último de la izquierda se queda solo.
function matchedRows(): Cover {
  const y = (i: number) => 24 + i * 40
  const rows = (x: number, which: number[]) => which.map((i) => rect(x, y(i), 84, 24)).join("")
  const link = (i: number, j: number) => line(118, y(i) + 12, 202, y(j) + 12)
  return { soft: rows(34, [2]) + rows(202, [1]), blue: rows(34, [0, 1]) + rows(202, [0, 2]), bluefill: rows(34, [0, 1]) + rows(202, [0, 2]), orange: link(0, 2) + link(1, 0), dots: [y(0), y(1)].map((top) => circle(118, top + 12)).join("") + [y(2), y(0)].map((top) => circle(202, top + 12)).join("") }
}

// Filas sueltas, sus dos montones y una fila por montón.
function rowsToGroups(): Cover {
  const pile = (x: number, y: number, count: number) => range(count).map((i) => rect(x, y + i * 14, 62, 10, 3)).join("")
  const arrow = (x: number, y: number) => line(x, y, x + 24, y) + line(x + 17, y - 6, x + 24, y) + line(x + 17, y + 6, x + 24, y)
  const piles = pile(130, 20, 4) + pile(130, 90, 3)
  return { soft: pile(24, 24, 7), blue: piles, bluefill: piles, line: arrow(97, 74) + arrow(203, 46) + arrow(203, 109), orange: rect(238, 34, 62, 24) + rect(238, 97, 62, 24), orangefill: rect(238, 34, 62, 24) + rect(238, 97, 62, 24) }
}

// La cinta con sus unos y la cabeza parada en una casilla.
function tapeHead(): Cover {
  const cells = range(8)
  const ones = [1, 2, 4, 5, 6]
  const x = (i: number) => 24 + i * 34
  return {
    line: cells.map((i) => rect(x(i), 40, 34, 38, 2)).join(""),
    bluefill: ones.map((i) => rect(x(i), 40, 34, 38, 2)).join(""),
    blue: ones.map((i) => line(x(i) + 17, 50, x(i) + 17, 68)).join(""),
    orange: rect(x(4), 40, 34, 38, 2) + line(x(4) + 17, 86, x(4) + 17, 104) + rect(x(4) - 7, 104, 48, 26, 6),
    orangefill: rect(x(4), 40, 34, 38, 2) + rect(x(4) - 7, 104, 48, 26, 6),
  }
}

// La tabla de programas, su diagonal y la fila que le lleva la contraria.
function contraryRow(): Cover {
  const square = (i: number, j: number) => rect(82 + j * 32, 10 + i * 24, 26, 18, 3)
  const cells = range(5).flatMap((i) => range(5).map((j) => ({ i, j })))
  const diagonal = range(5).map((i) => square(i, i)).join("")
  const row = range(5).map((j) => square(5, j)).join("")
  return { line: cells.filter(({ i, j }) => i !== j).map(({ i, j }) => square(i, j)).join(""), orange: diagonal, orangefill: diagonal, blue: row, bluefill: row }
}

// Cláusulas que se juntan de dos en dos hasta que no queda nada.
function clausesToNothing(): Cover {
  const cards = [rect(26, 14, 70, 24, 6), rect(112, 14, 70, 24, 6), rect(198, 14, 44, 24, 6), rect(258, 14, 36, 24, 6)].join("")
  const made = rect(74, 62, 60, 24, 6) + rect(150, 88, 40, 24, 6)
  return {
    line: cards + line(61, 38, 96, 62) + line(147, 38, 112, 62) + line(104, 86, 152, 98) + line(220, 38, 178, 88) + line(170, 112, 208, 124) + line(276, 38, 230, 112),
    blue: made,
    bluefill: made,
    orange: rect(208, 112, 26, 26, 3),
    orangefill: rect(208, 112, 26, 26, 3),
  }
}

// Un sobre dentro de otro, y las flechas del viaje.
function nestedEnvelopes(): Cover {
  return {
    orange: rect(62, 22, 196, 106, 10),
    orangefill: rect(62, 22, 196, 106, 10),
    line: rect(84, 40, 152, 70, 8) + line(14, 75, 46, 75) + line(46, 75, 37, 68) + line(46, 75, 37, 82) + line(274, 75, 306, 75) + line(306, 75, 297, 68) + line(306, 75, 297, 82),
    blue: rect(108, 56, 104, 38, 5) + line(108, 58, 160, 80) + line(160, 80, 212, 58),
    bluefill: rect(108, 56, 104, 38, 5),
  }
}

// El lazo de dos puertas: la salida de cada una vuelve a la otra.
function crossedGates(): Cover {
  const gate = (y: number) => `M134 ${y - 22}h28a22 22 0 0 1 0 44h-28Z`
  return {
    blue: gate(42) + gate(108) + circle(190, 42, 5) + circle(190, 108, 5),
    bluefill: gate(42) + gate(108),
    line: line(50, 32, 134, 32) + line(50, 118, 134, 118) + line(196, 108, 270, 108) + path([[222, 108], [222, 86], [108, 66], [108, 52], [134, 52]]),
    orange: line(196, 42, 270, 42) + path([[222, 42], [222, 64], [108, 84], [108, 98], [134, 98]]),
    dots: circle(222, 42, 5) + circle(270, 42, 6),
  }
}

// Registros colgados de un solo bus, y el dato que lo cruza.
function singleBus(): Cover {
  const left = range(3).map((i) => rect(48, 20 + i * 42, 72, 26)).join("")
  const right = range(3).map((i) => rect(200, 20 + i * 42, 72, 26)).join("")
  return {
    soft: rect(155, 10, 10, 130, 4),
    line: left + right + range(3).map((i) => line(120, 33 + i * 42, 155, 33 + i * 42) + line(165, 33 + i * 42, 200, 33 + i * 42)).join(""),
    blue: rect(200, 20, 72, 26),
    bluefill: rect(200, 20, 72, 26),
    orange: path([[200, 33], [160, 33], [160, 117], [122, 117]]) + line(122, 117, 131, 110) + line(122, 117, 131, 124),
    orangefill: rect(48, 104, 72, 26),
    dots: circle(160, 75, 6),
  }
}

// La cuesta de la unión: abajo, los electrones de la zona N, y dos que tienen energía para llegar arriba.
function junctionHill(): Cover {
  const ground: Point[] = [[24, 62], [132, 62], [188, 122], [296, 122]]
  const low: Point[] = [[204, 112], [222, 98], [238, 112], [254, 104], [270, 112], [286, 94], [214, 82]]
  return {
    blue: path(ground),
    bluefill: path([...ground, [296, 138], [24, 138]], true),
    dots: low.map(([x, y]) => circle(x, y, 5)).join("") + circle(246, 44, 6) + circle(120, 36, 6),
    orange: path([[232, 43], [140, 37]]) + path([[150, 30], [140, 37], [149, 45]]),
  }
}

// Un inversor: el interruptor de arriba, cerrado, une la salida a la alimentación; el de abajo está abierto.
function twoSwitches(): Cover {
  return {
    orange: line(126, 16, 194, 16) + line(160, 16, 160, 75) + line(160, 75, 262, 75),
    blue: line(126, 136, 194, 136) + line(160, 118, 160, 136),
    line: line(160, 75, 160, 90) + line(160, 118, 178, 94) + line(70, 46, 136, 46) + line(70, 106, 146, 106) + line(70, 46, 70, 106) + line(40, 75, 70, 75) + line(148, 34, 148, 58) + line(148, 94, 148, 118) + circle(142, 46, 5),
    dots: circle(160, 75, 5) + circle(262, 75, 7),
  }
}

// Dos funciones y la caja que se lleva cada una.
function backpacks(): Cover {
  const at = [94, 226]
  return {
    line: at.map((x) => rect(x - 50, 22, 100, 44, 8)).join("") + at.map((x) => line(x - 30, 38, x + 14, 38) + line(x - 30, 50, x + 30, 50)).join(""),
    blue: at.map((x) => line(x, 66, x, 88) + rect(x - 34, 88, 68, 40, 6)).join(""),
    bluefill: at.map((x) => rect(x - 34, 88, 68, 40, 6)).join(""),
    dots: [-14, 0, 14].map((dx) => circle(at[0] + dx, 108, 5)).join("") + circle(at[1], 108, 5),
  }
}

// La tubería perezosa: solo se ha trabajado en las columnas que hacían falta.
function lazyColumns(): Cover {
  const cell = ({ n: value, stage }: PipeEvent) => rect(30 + (value - 1) * 26.4, 20 + ["fuente", "where", "select", "take"].indexOf(stage) * 29, 21, 22, 4)
  const events = pipeline(true, true)
  const all = range(10).flatMap((i) => (["fuente", "where", "select", "take"] as const).map((stage) => cell({ stage, n: i + 1, ok: true }))).join("")
  return {
    soft: all,
    blue: events.filter((event) => event.ok && event.stage !== "take").map(cell).join(""),
    bluefill: events.filter((event) => event.ok && event.stage !== "take").map(cell).join(""),
    orange: events.filter((event) => event.stage === "take").map(cell).join(""),
    orangefill: events.filter((event) => event.stage === "take").map(cell).join(""),
  }
}

// El maestro reparte entre cuatro hilos y espera al último.
function masterLanes(): Cover {
  const { threads, joined } = masterRun(4, true)
  const sx = (t: number) => 28 + t * 42
  return {
    bluefill: threads.map((thread, i) => rect(sx(thread.start), 46 + i * 23, sx(thread.end) - sx(thread.start), 15, 4)).join(""),
    blue: threads.map((thread, i) => rect(sx(thread.start), 46 + i * 23, sx(thread.end) - sx(thread.start), 15, 4)).join(""),
    line: line(sx(0), 26, sx(2), 26),
    soft: line(sx(2), 26, sx(joined), 26) + line(sx(joined), 26, sx(joined), 138),
    orange: line(sx(joined), 26, 296, 26) + path([[288, 19], [296, 26], [288, 33]]),
    dots: threads.map((thread) => circle(sx(thread.start), 26, 4.5)).join(""),
  }
}

// El hilo sale de la línea de espera, hace otras cosas y vuelve cuando llega la respuesta.
function freeThread(): Cover {
  return {
    soft: line(92, 112, 228, 112),
    blue: line(24, 112, 92, 112) + line(228, 112, 296, 112),
    orange: graph((x) => 112 - 64 * Math.min(1, Math.sin(((x - 92) / 136) * Math.PI) * 1.35), 92, 228, (x) => x, (y) => y) + path([[213, 101], [228, 112], [231, 94]]),
    orangefill: [136, 160, 184].map((x) => rect(x - 9, 30, 18, 18, 4)).join(""),
    dots: circle(92, 112, 6) + circle(228, 112, 6),
  }
}

// Cajas dentro de cajas: cada copia lleva dentro la siguiente.
function nestedCopies(): Cover {
  const box = (i: number) => rect(40 + i * 30, 14 + i * 13, 240 - i * 60, 122 - i * 26, 7)
  return {
    blue: range(3).map(box).join(""),
    bluefill: range(3).map(box).join(""),
    orange: box(3),
    orangefill: box(3),
    dots: range(3).map((i) => circle(55 + i * 30, 75, 5)).join(""),
  }
}

// Object, Item, Cd y Dvd: la búsqueda empieza en el objeto y sube.
function classLadder(): Cover {
  const box = (x: number, y: number) => rect(x - 38, y, 76, 26, 5)
  return {
    line: line(160, 40, 160, 62) + line(160, 88, 96, 110) + line(160, 88, 224, 110),
    blue: box(160, 14) + box(160, 62) + box(224, 110),
    bluefill: box(160, 62),
    orange: box(96, 110) + path([[50, 123], [34, 123], [34, 75], [112, 75]]) + path([[104, 69], [113, 75], [104, 81]]),
    orangefill: box(96, 110),
  }
}

// Arriba, casillas seguidas con una que entra; abajo, nodos sueltos unidos por flechas.
function twoLists(): Cover {
  const cells = range(7).map((i) => rect(34 + i * 36, 24, 32, 32, 4))
  const nodes = [40, 118, 196].map((x) => rect(x, 88, 32, 32, 6))
  return {
    line: line(72, 104, 118, 104) + line(150, 104, 196, 104) + line(228, 104, 270, 104) + line(270, 94, 270, 114),
    blue: cells.filter((_, i) => i !== 2).join("") + nodes.join(""),
    bluefill: cells.filter((_, i) => i > 2).join("") + nodes.join(""),
    orange: cells[2] + path([[128, 66], [280, 66]]) + path([[272, 60], [281, 66], [272, 72]]),
    orangefill: cells[2],
  }
}

// Cuatro llamadas, una dentro de otra, y la excepción que las abandona hacia arriba.
function climbingError(): Cover {
  const call = (i: number) => rect(40 + i * 22, 14 + i * 32, 174, 24, 5)
  return {
    line: call(3) + call(2),
    blue: call(1) + call(0),
    bluefill: call(1),
    orange: path([[280, 122], [280, 58], [246, 58]]) + path([[254, 52], [245, 58], [254, 64]]),
    dots: circle(280, 122, 6),
  }
}

// Cinco reglas: cuatro tachadas y la que gana.
function crossedRules(): Cover {
  const [widths, wins] = [[150, 118, 176, 132, 160], 3]
  const bar = (i: number) => rect(62, 14 + i * 25, widths[i], 17, 4)
  const lost = range(5).filter((i) => i !== wins)
  return {
    blue: lost.map(bar).join(""),
    bluefill: lost.map(bar).join(""),
    line: lost.map((i) => line(52, 22.5 + i * 25, 72 + widths[i], 22.5 + i * 25)).join(""),
    orange: bar(wins) + path([[232, 97], [240, 106], [258, 84]]),
    orangefill: bar(wins),
  }
}

// Las capas de una caja y, al lado, los mismos bloques en columna.
function stretchingBoxes(): Cover {
  return {
    soft: rect(30, 16, 150, 118, 6),
    blue: rect(46, 32, 118, 86, 5) + [14, 58, 102].map((y) => rect(230, y, 56, 34, 4)).join(""),
    bluefill: [14, 58, 102].map((y) => rect(230, y, 56, 34, 4)).join(""),
    orange: rect(66, 52, 78, 46, 4) + path([[188, 75], [218, 75]]) + path([[210, 69], [219, 75], [210, 81]]),
    orangefill: rect(66, 52, 78, 46, 4),
  }
}

// La línea del programa sigue recta; el encargo sale, tarda y vuelve más tarde.
function errandAndBack(): Cover {
  return {
    line: line(40, 34, 280, 34) + line(96, 108, 224, 108),
    blue: [40, 88, 136].map((x) => rect(x, 22, 38, 24, 4)).join(""),
    bluefill: [40, 88, 136].map((x) => rect(x, 22, 38, 24, 4)).join(""),
    orange: path([[107, 46], [107, 96], [196, 96]]) + rect(196, 84, 40, 24, 4) + path([[236, 96], [253, 96], [253, 54]]) + path([[247, 62], [253, 53], [259, 62]]) + rect(234, 22, 38, 24, 4),
    orangefill: rect(234, 22, 38, 24, 4) + rect(196, 84, 40, 24, 4),
  }
}

// Del cursor a un objetivo pequeño y a otro grande, igual de lejos.
function nearAndBig(): Cover {
  return {
    line: line(74, 82, 196, 38) + line(74, 82, 190, 104),
    blue: circle(212, 32, 9),
    bluefill: circle(212, 32, 9),
    orange: circle(224, 106, 30) + path([[52, 62], [52, 96], [60, 88], [67, 102], [73, 99], [66, 85], [77, 85]], true),
    orangefill: circle(224, 106, 30),
  }
}

export const COVERS: Record<string, Cover> = {
  "programacion-lineal-empujar-una-recta": pushedLine(),
  "espacio-de-requerimientos-llega-b-al-cono": coneOfColumns(),
  "arboles-avl-que-no-se-dejan-caer": balancedTrees(),
  "tablas-hash-encontrar-sin-buscar": hashTable(),
  "monticulos-un-arbol-que-es-un-vector": heapVector(),
  "complejidad-que-pasa-con-el-doble-de-datos": doubledSquares(),
  "ordenar-cuatro-ideas-en-barras": sortedBars(),
  "la-misma-mochila-de-tres-maneras": packedSack(),
  "camino-mas-corto-una-ola-que-avanza": waveFront(),
  "flujo-maximo-mandar-agua-y-devolverla": pipes(),
  "conectarlo-todo-gastando-lo-minimo": townTree(),
  "ser-diferenciable-es-parecerse-a-un-plano": tangentPlane(),
  "maximos-minimos-y-puntos-de-silla": saddle(),
  "funcion-implicita-e-inversa-sin-despejar": windowOnCircle(),
  "automatas-finitos-maquinas-que-leen-letra-a-letra": machine(),
  "automatas-de-pila-contar-con-una-pila": stackMountain(),
  "grafos-dibujar-sin-levantar-el-lapiz": pencilHouse(),
  "multiplicadores-de-lagrange-curvas-que-se-tocan": touchingLines(),
  "series-numericas-sumas-infinitas": zigzag(),
  "teorema-fundamental-del-calculo-area-y-pendiente": squeezed(),
  "convergencia-uniforme-la-banda-de-epsilon": epsilonBand(),
  "rnedo-tema-1-integracion-numerica": gauss(),
  "rnedo-tema-2-problema-de-valor-inicial": directionField(),
  "integrales-primeras-sistemas-planos": pendulum(),
  "matriz-fundamental-liouville-lagrange": parallelogram(),
  "hasta-donde-llega-una-solucion": walls(),
  "cuanto-se-separan-dos-soluciones": funnel(),
  "mapa-sistemas-lineales-plano": planarMap(),
  "enderezar-el-flujo-conjugacion": straightened(),
  "muelle-resonancia-sturm": resonance(),
  "que-significa-95-confianza": confidence(),
  "maxima-verosimilitud-idea": likelihoodSticks(),
  "contrastes-errores-potencia-p-valor": twoBells(),
  "ojiva-empirica-simulacion-idea": staircase(),
  "anova-idea": threeGroups(),
  "riemann-lebesgue-idea": twoCuts(),
  "medir-es-cubrir-con-cajas": dyadicDisc(),
  "limite-dentro-de-la-integral": escaping(),
  "series-de-fourier-circulos": epicycles(),
  "normal-binomial": binomial(),
  "que-es-metrica": balls(),
  "teorema-darboux": darboux(),
  "teorema-pitagoras": pythagoras(),
  "por-que-estudiar": cornerlessBoard(),
  // Código a la izquierda y su diagrama a la derecha.
  "patrones-diseno-paso-a-paso": {
    line: line(28, 30, 98, 30) + line(40, 48, 124, 48) + line(40, 102, 100, 102) + line(28, 120, 68, 120),
    orange: line(40, 66, 136, 66) + line(40, 84, 116, 84),
    orangefill: rect(26, 56, 120, 38, 5),
    blue: rect(200, 24, 86, 34) + rect(176, 96, 58, 30) + rect(252, 96, 46, 30) + line(205, 96, 232, 58) + line(275, 96, 254, 58),
    bluefill: rect(200, 24, 86, 34),
  },
  "patrones-diseno-uml-comparativa": {
    blue: rect(26, 30, 70, 34) + rect(26, 92, 70, 30) + line(61, 92, 61, 64),
    bluefill: rect(26, 30, 70, 34),
    line: rect(125, 30, 70, 34) + rect(125, 92, 70, 30) + line(160, 92, 160, 64) + rect(224, 30, 70, 34) + rect(224, 92, 70, 30),
    orange: line(259, 92, 259, 64) + line(195, 47, 224, 47),
    orangefill: rect(224, 30, 70, 34),
  },
  // Cada transacción espera a la otra.
  "bloqueos-2pl-interbloqueos-aislamiento": {
    line: line(24, 46, 296, 46) + line(24, 108, 296, 108),
    blue: rect(44, 34, 74, 24) + line(118, 46, 214, 96) + line(214, 96, 204, 94) + line(214, 96, 208, 87),
    bluefill: rect(44, 34, 74, 24),
    orange: rect(92, 96, 74, 24) + rect(214, 96, 60, 24) + line(166, 108, 214, 58) + line(214, 58, 204, 61) + line(214, 58, 212, 68),
    orangefill: rect(92, 96, 74, 24),
    soft: rect(214, 34, 60, 24),
  },
  // Lo que una escribe y aún no ha confirmado, la otra ya lo ha leído.
  "anomalias-y-niveles-de-aislamiento": {
    line: line(24, 34, 296, 34) + line(24, 118, 296, 118),
    blue: rect(40, 20, 84, 28) + rect(226, 20, 56, 28) + line(238, 28, 270, 40) + line(270, 28, 238, 40),
    bluefill: rect(40, 20, 84, 28),
    soft: rect(112, 60, 96, 32),
    orange: rect(146, 104, 84, 28) + line(166, 76, 182, 104) + line(182, 104, 172, 99) + line(182, 104, 183, 93),
    orangefill: rect(146, 104, 84, 28),
    dots: circle(160, 76, 6),
  },
  // Fuera y dentro de lo que vigila el gestor.
  "ciclo-de-vida-entidades-jpa": {
    soft: rect(152, 18, 144, 114, 14),
    line: rect(28, 52, 72, 46, 8),
    orange: line(104, 75, 180, 75) + line(180, 75, 169, 68) + line(180, 75, 169, 82),
    blue: rect(190, 52, 72, 46, 8) + line(204, 68, 248, 68) + line(204, 82, 234, 82),
    bluefill: rect(190, 52, 72, 46, 8),
    dots: circle(262, 52, 6),
  },
  // De un grafo a filas.
  "herencia-y-carga-perezosa-jpa": {
    blue: line(72, 34, 38, 86) + line(72, 34, 106, 86) + circle(72, 34, 12) + circle(38, 92, 12) + circle(106, 92, 12),
    line: line(134, 75, 160, 75) + line(160, 75, 152, 69) + line(160, 75, 152, 81) + rect(180, 24, 116, 102, 4) + line(180, 50, 296, 50) + line(180, 75, 296, 75) + line(180, 100, 296, 100) + line(219, 24, 219, 126) + line(258, 24, 258, 126),
    bluefill: rect(180, 24, 116, 26, 2),
    orangefill: rect(219, 75, 39, 25, 1) + rect(258, 50, 38, 25, 1) + rect(258, 100, 38, 26, 1),
    orange: rect(219, 75, 39, 25, 1) + rect(258, 50, 38, 25, 1) + rect(258, 100, 38, 26, 1),
  },
  // Dos nodos y la red cortada.
  "sharding-replicacion-teorema-cap": {
    blue: rect(28, 40, 82, 70, 10) + line(44, 62, 94, 62) + line(44, 80, 76, 80),
    bluefill: rect(28, 40, 82, 70, 10),
    line: rect(210, 40, 82, 70, 10) + line(226, 62, 276, 62) + line(226, 80, 258, 80) + line(110, 75, 142, 75) + line(178, 75, 210, 75),
    orange: line(150, 62, 170, 88) + line(170, 62, 150, 88),
    dots: circle(94, 94, 6),
  },
  // Lecturas y escrituras comparten al menos una réplica.
  "quorums-consistencia-replicas": {
    line: replicas.map((x) => circle(x, 75, 17)).join(""),
    blue: writeSet,
    bluefill: writeSet,
    orange: readSet,
    orangefill: readSet,
    dots: circle(replicas[2], 75, 8),
  },
  // Lo que cabe bajo la línea de la velocidad.
  "dividir-historias-de-usuario-y-planificar-sprints": {
    line: line(24, 128, 296, 128),
    soft: rect(36, 20, 66, 106),
    blue: sprintBars,
    bluefill: sprintBars,
    orange: line(112, 44, 300, 44),
  },
  "que-hace-una-matriz-svd": circleToEllipse(),
  "rectas-casi-paralelas-mal-condicionado": nearlyParallel(),
  "minimos-cuadrados-es-una-sombra": errorSquares(),
  "metodos-iterativos-a-base-de-acercarse": stairs(),
  "continuidad-sin-epsilon-ni-delta": jumpPreimage(),
  "compacidad-bastan-unos-pocos": fewIntervals(),
  "topologia-cociente-pegar-y-doblar": squareToTorus(),
  "planificacion-de-procesos-quien-usa-la-cpu": turns(),
  "exclusion-mutua-interbloqueo-dos-personas-y-un-bano": waitingCycle(),
  "memoria-virtual-paginacion-tlb": pagesToFrames(),
  "donde-esta-un-fichero-fat-inodos-raid": scatteredBlocks(),
  "segmentacion-cpu-cadena-de-montaje": pipelineStairs(),
  "cache-recorrer-por-filas-o-por-columnas": rowsWalk(),
  "ley-de-amdahl-acelerar-lo-que-no-importa": amdahlBars(),
  "por-que-01-mas-02-no-da-03": floatLine(),
  "cuatro-maneras-de-buscar-una-raiz": newtonTangents(),
  "fenomeno-de-runge-mas-puntos": rungeWiggle(),
  "derivar-con-numeros-el-mejor-paso": errorValley(),
  "probabilidad-condicionada-bayes-con-areas": positiveStrip(),
  "por-que-aparece-siempre-la-campana": bellBars(),
  "vectores-aleatorios-una-montana-de-probabilidad": tiltedRings(),
  "convergencia-de-variables-aleatorias-cuatro-formas": mirroredBells(),
  "join-fila-a-fila": matchedRows(),
  "una-consulta-sql-por-dentro": rowsToGroups(),
  "maquina-de-turing-por-dentro": tapeHead(),
  "el-programa-que-no-puede-existir": contraryRow(),
  "demostrar-buscando-una-contradiccion": clausesToNothing(),
  "el-viaje-de-un-mensaje-por-la-red": nestedEnvelopes(),
  "de-unas-puertas-a-una-maquina-que-suma-y-recuerda": crossedGates(),
  "que-hace-la-cpu-con-una-instruccion": singleBus(),
  "el-diodo-una-puerta-de-un-solo-sentido": junctionHill(),
  "cmos-dos-equipos-de-interruptores": twoSwitches(),
  "clausuras-funciones-con-mochila": backpacks(),
  "evaluacion-perezosa-pedir-de-uno-en-uno": lazyColumns(),
  "repartir-trabajo-entre-hilos": masterLanes(),
  "async-await-esperar-sin-quedarse-parado": freeThread(),
  "recursion-sin-nombre-combinador-y": nestedCopies(),
  "tipo-estatico-y-dinamico-que-metodo-se-ejecuta": classLadder(),
  "arraylist-contra-linkedlist": twoLists(),
  "excepciones-que-suben-por-la-pila": climbingError(),
  "cascada-css-que-regla-gana": crossedRules(),
  "modelo-de-caja-y-diseno-adaptable": stretchingBoxes(),
  "pedir-datos-sin-recargar-la-pagina": errandAndBack(),
  "fitts-hick-y-memoria-midete": nearAndBig(),
  "por-que-un-qr-roto-se-lee": stickeredQr(),
  "acordar-un-secreto-a-gritos": twoSecrets(),
  "monty-hall-cambiar-de-puerta": threeDoors(),
  "paradoja-del-cumpleanos": everyPair(),
  "que-pagina-va-primero-pagerank": rankedPages(),
  "que-tira-un-jpg": fewWaves(),
  "como-aprende-una-ia-descenso-del-gradiente": downTheValley(),
  "todos-los-mapas-mienten": shrinkingGreenland(),
  "el-punto-que-no-se-mueve": cosineWeb(),
  "hay-infinitos-mas-grandes-que-otros": brokenDiagonal(),
  "paradoja-de-simpson": simpsonArrows(),
  "por-que-el-autobus-tarda-mas-que-la-media": unevenBuses(),
  "ley-de-benford-empiezan-por-uno": benfordBars(),
  "corregir-un-error-sin-saber-donde": threeCircles(),
  "para-que-sirve-la-letra-del-dni": idCard(),
  "como-sabe-el-corrector-que-querias-escribir": editGrid(),
  "de-donde-saca-el-hueco-un-zip": huffmanTree(),
  "una-neurona-es-una-raya": oneLine(),
  "un-chatbot-elige-la-siguiente-palabra": nextWordBars(),
  "votar-lo-mismo-y-que-gane-otro": threeBallots(),
  "como-se-reparten-los-escanos-ley-dhondt": hemicycle(),
  "de-los-intereses-al-numero-e": interestStairs(),
  "por-que-una-epidemia-baja-sola": epidemicWave(),
  "el-hotel-infinito-de-hilbert": infiniteHotel(),
  "por-que-0-999-es-igual-a-1": nineSegment(),
  "por-que-la-raiz-de-2-no-es-una-fraccion": squaresInSquare(),
  "cuanto-mide-una-costa-copo-de-koch": kochFlake(),
  "un-candado-abierto-que-cualquiera-puede-cerrar": travellingPadlock(),
  "nadie-deberia-saber-tu-contrasena": changedPrint(),
  "enigma-la-maquina-que-casi-no-se-rompe": enigmaCurrent(),
  "de-quien-es-la-culpa-del-error": blameNetwork(),
  "como-adivina-que-pelicula-te-va-a-gustar": tastePlane(),
  "de-una-cancion-a-sus-notas": toneBars(),
  "de-cerca-todo-es-recto": closeUp(),
  "la-sombra-mas-corta": droppedShadow(),
  "el-mismo-truco-de-la-diagonal": twoDiagonals(),
  "como-leer-una-demostracion": proofSteps(),
  "latex-desde-cero": codeToFormula(),
}
