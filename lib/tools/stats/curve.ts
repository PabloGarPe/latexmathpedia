// Puntos de una densidad para dibujarla: `points + 1` valores equiespaciados entre `from` y `to`.
export function sampleCurve(density: (x: number) => number, from: number, to: number, points = 160) {
  const curve: { x: number; y: number }[] = []
  for (let i = 0; i <= points; i++) {
    const x = from + ((to - from) * i) / points
    curve.push({ x, y: density(x) })
  }
  return curve
}
