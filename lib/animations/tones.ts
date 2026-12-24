// Un sonido como suma de tonos (#745) y su separación: cuánto se parece a cada tono, midiendo la media del producto.
export const NOTES = [
  { name: "Do", hz: 261.63 },
  { name: "Re", hz: 293.66 },
  { name: "Mi", hz: 329.63 },
  { name: "Fa", hz: 349.23 },
  { name: "Sol", hz: 392 },
  { name: "La", hz: 440 },
  { name: "Si", hz: 493.88 },
  { name: "Do alto", hz: 523.25 },
]
export const mix = (hertz: number[], seconds: number) => hertz.reduce((sum, hz) => sum + Math.sin(2 * Math.PI * hz * seconds), 0)

// En los otros dibujos el tono k da k vueltas en el trozo que se ve, así que separar es exacto.
export const TONES = 12
export const SIGNAL = [0, 0, 1, 0, 0, 0.7, 0, 0, 0, 0, 0.55, 0]
export const HUM = 10
const SAMPLES = 240
export const waveOf = (amounts: number[], t: number) => amounts.reduce((sum, amount, i) => sum + amount * Math.sin(2 * Math.PI * (i + 1) * t), 0)
export function likeness(amounts: number[], tone: number): number {
  let sum = 0
  for (let k = 0; k < SAMPLES; k++) sum += waveOf(amounts, k / SAMPLES) * Math.sin((2 * Math.PI * tone * k) / SAMPLES)
  return (2 * sum) / SAMPLES
}
export const separate = (amounts: number[]) => Array.from({ length: TONES }, (_, i) => likeness(amounts, i + 1))
