// Cuentas de la curiosidad sobre el JPG (#745): bloques de 8 × 8 como suma de ondas, y lo que se redondea.
export const SIDE = 8
const SQUARE = SIDE * SIDE
const RANGE = Array.from({ length: SIDE }, (_, i) => i)
const COS = RANGE.map((k) => RANGE.map((x) => Math.cos(((2 * x + 1) * k * Math.PI) / (2 * SIDE)) * (k === 0 ? Math.sqrt(1 / SIDE) : Math.sqrt(2 / SIDE))))

// Primero por filas y luego por columnas. `back` deshace.
function transform(block: number[], back: boolean): number[] {
  const pass = (list: number[]) => list.map((_, i) => {
    const [row, k] = [Math.floor(i / SIDE), i % SIDE]
    let sum = 0
    for (let x = 0; x < SIDE; x++) sum += list[row * SIDE + x] * (back ? COS[x][k] : COS[k][x])
    return sum
  })
  const turn = (list: number[]) => list.map((_, i) => list[(i % SIDE) * SIDE + Math.floor(i / SIDE)])
  return turn(pass(turn(pass(block))))
}
export const toWaves = (block: number[]) => transform(block, false)
export const fromWaves = (waves: number[]) => transform(waves, true)

// El orden en zigzag: de las ondas más anchas a las más finas.
export const ZIGZAG = Array.from({ length: SQUARE }, (_, i) => i).sort((a, b) => {
  const [ra, ca, rb, cb] = [Math.floor(a / SIDE), a % SIDE, Math.floor(b / SIDE), b % SIDE]
  if (ra + ca !== rb + cb) return ra + ca - rb - cb
  return (ra + ca) % 2 ? ra - rb : ca - cb
})

// Las tablas de ejemplo de la norma (anexo K): cuánto se redondea cada onda, en brillo y en color.
const BRIGHT = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99]
const COLOUR = [17, 18, 24, 47, 18, 21, 26, 66, 24, 26, 56, 99, 47, 66, 99, 99]
const COLOUR_TABLE = Array.from({ length: SQUARE }, (_, i) => (i % SIDE < 4 && i < 32 ? COLOUR[Math.floor(i / SIDE) * 4 + (i % SIDE)] : 99))
// La escala de calidad que usa libjpeg, de 1 a 100.
export const roundings = (quality: number, colour: boolean) => {
  const scale = quality < 50 ? 5000 / quality : 200 - 2 * quality
  return (colour ? COLOUR_TABLE : BRIGHT).map((value) => Math.min(Math.max(Math.floor((value * scale + 50) / 100), 1), 255))
}

export type Plane = { width: number; height: number; values: number[] }
export type Photo = [bright: Plane, blue: Plane, red: Plane]
const clamp = (value: number) => Math.min(Math.max(value, 0), 255)

export const [WIDTH, HEIGHT] = [144, 96]
type Colour = [number, number, number]
const blendOf = (a: Colour, b: Colour, t: number): Colour => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as Colour
// Un paisaje inventado con de todo: cielo liso, montañas, hierba con textura y una casa de bordes rectos.
function scene(x: number, y: number): Colour {
  const far = 46 - 15 * Math.exp(-(((x - 38) / 17) ** 2)) - 22 * Math.exp(-(((x - 96) / 22) ** 2))
  const ground = 66 + 3 * Math.sin(x / 19)
  if (x > 22 && x < 54 && y > 56 && y < 80) {
    if (x > 34 && x < 41 && y > 66) return [92, 58, 38]
    if ((x > 26 && x < 32) || (x > 44 && x < 50)) if (y > 62 && y < 69) return Math.abs(((x - 26) % 18) - 3) < 0.6 ? [250, 250, 245] : [70, 110, 160]
    return [244, 236, 220]
  }
  if (y > 42 && y <= 56 && Math.abs(x - 38) < (y - 40) * 1.3) return [196, 62, 48]
  if (y > ground) {
    const blade = Math.sin(x * 2.1 + Math.sin(y * 1.3) * 2) * Math.sin(y * 1.7 + x * 0.4)
    return blendOf([74, 140, 62], [128, 178, 74], 0.5 + 0.4 * blade)
  }
  if (y > far) return y < 33 && x > 74 ? [246, 248, 252] : blendOf([92, 104, 148], [120, 142, 150], (y - far) / 40)
  if (Math.hypot(x - 122, y - 18) < 8) return [255, 226, 120]
  return blendOf([96, 164, 230], [248, 214, 190], y / 62)
}
export function photo(): Photo {
  const planes: Photo = [0, 1, 2].map(() => ({ width: WIDTH, height: HEIGHT, values: [] as number[] })) as unknown as Photo
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [r, g, b] = [0, 1, 2].map((k) => (scene(x + 0.25, y + 0.25)[k] + scene(x + 0.75, y + 0.25)[k] + scene(x + 0.25, y + 0.75)[k] + scene(x + 0.75, y + 0.75)[k]) / 4)
      planes[0].values.push(0.299 * r + 0.587 * g + 0.114 * b)
      planes[1].values.push(128 - 0.168736 * r - 0.331264 * g + 0.5 * b)
      planes[2].values.push(128 + 0.5 * r - 0.418688 * g - 0.081312 * b)
    }
  }
  return planes
}

// Un número por cada cuadrado de `factor` × `factor`.
export function shrink({ width, height, values }: Plane, factor: number): Plane {
  const [w, h] = [width / factor, height / factor]
  return {
    width: w,
    height: h,
    values: Array.from({ length: w * h }, (_, i) => {
      let sum = 0
      for (let dy = 0; dy < factor; dy++) for (let dx = 0; dx < factor; dx++) sum += values[(Math.floor(i / w) * factor + dy) * width + (i % w) * factor + dx]
      return sum / factor ** 2
    }),
  }
}
export const stretch = ({ width, height, values }: Plane, factor: number): Plane => ({
  width: width * factor,
  height: height * factor,
  values: Array.from({ length: width * height * factor ** 2 }, (_, i) => values[Math.floor(Math.floor(i / (width * factor)) / factor) * width + Math.floor((i % (width * factor)) / factor)]),
})

export const blockAt = ({ width, values }: Plane, column: number, row: number) => Array.from({ length: SQUARE }, (_, i) => values[(row * SIDE + Math.floor(i / SIDE)) * width + column * SIDE + (i % SIDE)])

// Cada bloque a ondas, redondeadas, y de vuelta. `kept` son los números que no se quedan en cero.
export function squeeze(plane: Plane, table: number[]): { plane: Plane; kept: number } {
  const values = new Array<number>(plane.values.length)
  let kept = 0
  for (let row = 0; row < plane.height / SIDE; row++) {
    for (let column = 0; column < plane.width / SIDE; column++) {
      const waves = toWaves(blockAt(plane, column, row).map((value) => value - 128)).map((wave, i) => Math.round(wave / table[i]))
      kept += waves.filter((wave) => wave !== 0).length
      fromWaves(waves.map((wave, i) => wave * table[i])).forEach((value, i) => (values[(row * SIDE + Math.floor(i / SIDE)) * plane.width + column * SIDE + (i % SIDE)] = clamp(value + 128)))
    }
  }
  return { plane: { ...plane, values }, kept }
}

export function compress([bright, blue, red]: Photo, quality: number): { photo: Photo; kept: number } {
  const main = squeeze(bright, roundings(quality, false))
  const rest = [blue, red].map((plane) => squeeze(shrink(plane, 2), roundings(quality, true)))
  return { photo: [main.plane, stretch(rest[0].plane, 2), stretch(rest[1].plane, 2)], kept: main.kept + rest[0].kept + rest[1].kept }
}
export const TOTAL = WIDTH * HEIGHT * 3

// Los píxeles en RGBA, para pintarlos en un `<canvas>`.
export function pixelsOf([bright, blue, red]: Photo): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(bright.values.length * 4)
  bright.values.forEach((y, i) => {
    const [cb, cr] = [blue.values[i] - 128, red.values[i] - 128]
    data.set([y + 1.402 * cr, y - 0.344136 * cb - 0.714136 * cr, y + 1.772 * cb, 255], i * 4)
  })
  return data
}

export const BLOCKS = [
  { id: "cielo", text: "Cielo", at: [2, 1] },
  { id: "ventana", text: "Ventana", at: [3, 8] },
  { id: "hierba", text: "Hierba", at: [12, 10] },
] as const
export type BlockId = (typeof BLOCKS)[number]["id"]
export const firstWaves = (waves: number[], count: number) => {
  const chosen = new Set(ZIGZAG.slice(0, count))
  return waves.map((wave, i) => (chosen.has(i) ? wave : 0))
}
