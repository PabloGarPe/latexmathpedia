// Cuentas de «Todos los mapas mienten» (#750): proyecciones, formas que se mueven por la esfera y triángulos curvos.
export type Spot = [lon: number, lat: number]
export type Flat = [x: number, y: number]
const RAD = Math.PI / 180
export const EARTH_AREA = 4 * Math.PI * 6371 ** 2

export const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.min(Math.max(lat, -85), 85) * RAD) / 2))
export const mercatorLat = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD
// Equal Earth (Šavrič, Patterson y Jenny, 2018), a la misma anchura que las demás.
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796]
const EQUAL_WIDTH = (2 * Math.sqrt(3) * Math.PI) / (3 * A1)
function equalEarth(lon: number, lat: number): Flat {
  const t = Math.asin((Math.sqrt(3) / 2) * Math.sin(lat))
  const [t2, t6] = [t * t, t ** 6]
  const scale = Math.PI / EQUAL_WIDTH
  return [(scale * 2 * Math.sqrt(3) * lon * Math.cos(t)) / (3 * (9 * A4 * t6 * t2 + 7 * A3 * t6 + 3 * A2 * t2 + A1)), scale * t * (A4 * t6 * t2 + A3 * t6 + A2 * t2 + A1)]
}
export const PROJECTIONS = {
  mercator: ([lon, lat]: Spot): Flat => [lon * RAD, mercatorY(lat)],
  areas: ([lon, lat]: Spot): Flat => equalEarth(lon * RAD, lat * RAD),
  cuadricula: ([lon, lat]: Spot): Flat => [lon * RAD, lat * RAD],
}
export type ProjectionId = keyof typeof PROJECTIONS

const wrap = (lon: number) => ((lon + 540) % 360) - 180
// Rumbo y distancia desde `from`, y el camino de vuelta.
function bearing([lon1, lat1]: Spot, [lon2, lat2]: Spot): [angle: number, far: number] {
  const [f1, f2, d] = [lat1 * RAD, lat2 * RAD, (lon2 - lon1) * RAD]
  const cos = Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(d)
  return [Math.atan2(Math.sin(d) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(d)), Math.acos(Math.min(Math.max(cos, -1), 1))]
}
export function travel([lon, lat]: Spot, angle: number, far: number): Spot {
  const f1 = lat * RAD
  const f2 = Math.asin(Math.sin(f1) * Math.cos(far) + Math.cos(f1) * Math.sin(far) * Math.cos(angle))
  return [wrap(lon + Math.atan2(Math.sin(angle) * Math.sin(far) * Math.cos(f1), Math.cos(far) - Math.sin(f1) * Math.sin(f2)) / RAD), f2 / RAD]
}
// La misma forma, con su tamaño de verdad, llevada a otro sitio de la esfera.
export const moveShape = (shape: Spot[], from: Spot, to: Spot): Spot[] => shape.map((point) => travel(to, ...bearing(from, point)))
export const circleOn = (center: Spot, degrees: number, count = 36): Spot[] => Array.from({ length: count }, (_, i) => travel(center, (2 * Math.PI * i) / count, degrees * RAD))

export const flatArea = (points: Flat[]) => Math.abs(points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0)) / 2
// En km², en la esfera de verdad: el área en una proyección que las conserva.
export const realArea = (shape: Spot[]) => flatArea(shape.map(([lon, lat]) => [lon * RAD, Math.sin(lat * RAD)])) * 6371 ** 2
// Cuántas veces su tamaño ocupa en un mapa de Mercator que es exacto en el ecuador.
export const inflation = (shape: Spot[]) => (flatArea(shape.map(PROJECTIONS.mercator)) * 6371 ** 2) / realArea(shape)

// Triángulo de lados iguales sobre la esfera, con el lado en grados: sus tres esquinas y lo que miden sus ángulos.
export function roundTriangle(side: number): { corners: Spot[]; angle: number } {
  const cos = Math.cos(side * RAD)
  const reach = Math.asin(Math.sqrt((1 - cos) / 1.5))
  return { corners: [0, 120, 240].map((angle) => travel([0, 0], angle * RAD, reach)), angle: Math.acos(cos / (1 + cos)) / RAD }
}
// Puntos del camino más corto entre dos sitios.
export const shortWay = (from: Spot, to: Spot, count = 30): Spot[] => { const [angle, far] = bearing(from, to); return Array.from({ length: count + 1 }, (_, i) => travel(from, angle, (far * i) / count)) }
// La esfera vista desde lejos, de frente a (0, 0) y un poco girada. `z` > 0 es la cara que se ve.
export function globe([lon, lat]: Spot, tilt = 0): { x: number; y: number; z: number } {
  const [l, f] = [lon * RAD, lat * RAD]
  const [x, y, z] = [Math.cos(f) * Math.sin(l), Math.sin(f), Math.cos(f) * Math.cos(l)]
  const t = tilt * RAD
  return { x, y: y * Math.cos(t) - z * Math.sin(t), z: y * Math.sin(t) + z * Math.cos(t) }
}
