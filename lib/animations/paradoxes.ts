// Cuentas de las curiosidades sobre el azar (#747): la paradoja de Simpson, el autobús que tarda y la ley de Benford.
import { seededRandom } from "../random.ts"

// Dos tratamientos para las piedras en el riñón (Charig y otros, BMJ, 1986): curados y pacientes.
export type Counts = { cured: number; patients: number }
export const STONES = {
  A: { small: { cured: 81, patients: 87 }, large: { cured: 192, patients: 263 } },
  B: { small: { cured: 234, patients: 270 }, large: { cured: 55, patients: 80 } },
} satisfies Record<string, { small: Counts; large: Counts }>
export type Treatment = keyof typeof STONES
export const rate = ({ cured, patients }: Counts) => cured / patients
export const together = (a: Counts, b: Counts): Counts => ({ cured: a.cured + b.cured, patients: a.patients + b.patients })
// La mezcla si `share` de los pacientes tuvieran la piedra grande, con el mismo acierto en cada grupo.
export const mixed = (treatment: Treatment, share: number) => (1 - share) * rate(STONES[treatment].small) + share * rate(STONES[treatment].large)
export const realShare = (treatment: Treatment) => STONES[treatment].large.patients / together(STONES[treatment].small, STONES[treatment].large).patients

// Autobuses con un hueco medio de diez minutos.
export const MEAN_GAP = 10
export type Service = "puntual" | "irregular"
export const LINE_MINUTES = 120
export function buses(service: Service, count: number, seed = 9): number[] {
  const random = seededRandom(seed)
  let now = 0
  return Array.from({ length: count }, () => (now += service === "puntual" ? MEAN_GAP : Math.max(-MEAN_GAP * Math.log(1 - random()), 0.4)))
}
export const nextBus = (times: number[], at: number) => times.find((time) => time >= at) ?? at
// Lo que se espera de media llegando a cualquier hora.
export function meanWait(times: number[]): number {
  let [sum, before] = [0, 0]
  for (const time of times) {
    sum += (time - before) ** 2 / 2
    before = time
  }
  return sum / before
}
// Mitad de huecos cortos y mitad largos, de 10 − d y 10 + d minutos.
export const twoGaps = (spread: number) => {
  const [short, long] = [MEAN_GAP - spread, MEAN_GAP + spread]
  return { short, long, inLong: long / (short + long), wait: (short ** 2 + long ** 2) / (2 * (short + long)) }
}

export const BENFORD = Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1)))
export const firstDigit = (text: string) => Number(text.replace(/[^1-9]*/, "")[0] ?? 0)
export const digitShares = (list: string[]) => {
  const digits = list.map(firstDigit).filter(Boolean)
  return Array.from({ length: 9 }, (_, i) => (digits.length ? digits.filter((digit) => digit === i + 1).length / digits.length : 0))
}
// Superficie de los países en km², con tres cifras. Sacada de los contornos de Natural Earth 1:110m (dominio público).
export const COUNTRY_AREAS = "16900000 9990000 9490000 9410000 8540000 7700000 3150000 2780000 2720000 2330000 2320000 2190000 1970000 1920000 1860000 1830000 1640000 1620000 1540000 1310000 1270000 1250000 1240000 1220000 1190000 1160000 1140000 1090000 1060000 999000 937000 912000 909000 875000 827000 815000 814000 798000 755000 681000 652000 644000 628000 624000 593000 593000 592000 591000 571000 512000 502000 486000 480000 467000 462000 461000 457000 448000 438000 404000 402000 395000 377000 356000 341000 340000 339000 337000 331000 315000 310000 309000 293000 277000 273000 271000 252000 249000 247000 244000 241000 238000 230000 211000 208000 196000 195000 185000 183000 177000 168000 156000 151000 145000 138000 134000 132000 130000 125000 120000 117000 115000 114000 112000 110000 110000 107000 99000 98600 96800 93300 92300 91000 89200 84900 81000 80200 76300 76200 75600 68900 65600 63600 63500 61200 58300 57400 54100 50500 48300 46900 46000 44400 42600 39800 39500 36300 34500 32200 30000 29700 28600 28600 27500 27200 26300 25000 24800 23400 23300 23100 22100 22000 21000 19300 19100 18100 16700 16300 15600 14800 14100 13400 12500 11600 11400 11200 10700 10100 9270 7760 7520 6230 5040 3780 2410".split(" ")
export const SOURCES = {
  potencias: Array.from({ length: 300 }, (_, i) => (BigInt(2) ** BigInt(i)).toString()),
  paises: COUNTRY_AREAS,
  loteria: (() => { const random = seededRandom(4); return Array.from({ length: 900 }, () => String(1 + Math.floor(random() * 999))) })(),
}
export type SourceId = keyof typeof SOURCES
export const parseList = (text: string) => text.split(/[\s;]+/).filter((word) => firstDigit(word) > 0)
