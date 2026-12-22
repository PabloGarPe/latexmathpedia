// Máquina Enigma I (la del ejército, con 26 letras): panel de conexiones, tres rotores con su anillo y reflector.

import type { Parsed } from "./bytes.ts"

const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

// Cableado de cada rotor y la letra que se ve en la ventana cuando arrastra al siguiente.
export const ROTORS = {
  I: { wiring: "EKMFLGDQVZNTOWYHXUSPAIBRCJ", notch: "Q" },
  II: { wiring: "AJDKSIRUXBLHWTMCQGZNPYFVOE", notch: "E" },
  III: { wiring: "BDFHJLCPRTXVZNYEIWGAKMUSQO", notch: "V" },
  IV: { wiring: "ESOVPZJAYQUIRHXLNFTGKDCMWB", notch: "J" },
  V: { wiring: "VZBRGITYUPSDNHLXAWMJQOFECK", notch: "Z" },
} as const
export type RotorId = keyof typeof ROTORS

export const REFLECTORS = { B: "YRUHQSLDPXNGOKMIEBFZCWVJAT", C: "FVPJIAOYEDRZXWGCTKUQSBNMHL" } as const
export type ReflectorId = keyof typeof REFLECTORS

export type EnigmaSettings = { rotors: RotorId[]; reflector: ReflectorId; rings: string; positions: string; plugs: [string, string][] }

const mod26 = (x: number) => ((x % 26) + 26) % 26
const at = (c: string) => A.indexOf(c)

export function parsePlugs(text: string): Parsed<[string, string][]> {
  const pairs = text.toUpperCase().match(/[A-ZÑ]+/g) ?? []
  const used = new Set<string>()
  for (const pair of pairs) {
    if (!/^[A-Z]{2}$/.test(pair) || pair[0] === pair[1]) return { ok: false, error: `«${pair}» no es una pareja: escribe, por ejemplo, AV BS CG.` }
    for (const c of pair) {
      if (used.has(c)) return { ok: false, error: `La letra ${c} está en dos parejas.` }
      used.add(c)
    }
  }
  return { ok: true, value: pairs.map((p) => [p[0], p[1]]) }
}

export function parseThree(text: string, name: string): Parsed<string> {
  const clean = text.toUpperCase().replace(/\s/g, "")
  return /^[A-Z]{3}$/.test(clean) ? { ok: true, value: clean } : { ok: false, error: `${name}: tres letras, por ejemplo AAA.` }
}

export type EnigmaStep = { input: string; output: string; window: string; path: string[] }

export function runEnigma(text: string, settings: EnigmaSettings): EnigmaStep[] {
  const plug = (c: string) => {
    for (const [x, y] of settings.plugs) {
      if (c === x) return y
      if (c === y) return x
    }
    return c
  }
  const positions = [...settings.positions].map(at)
  const rings = [...settings.rings].map(at)
  const wirings = settings.rotors.map((r) => ROTORS[r].wiring)
  const atNotch = (i: number) => A[positions[i]] === ROTORS[settings.rotors[i]].notch
  return [...text].map((input) => {
    // Los rotores avanzan antes de cifrar. El central avanza también cuando él mismo está en su muesca (doble paso).
    const middle = atNotch(1)
    const right = atNotch(2)
    if (middle) positions[0] = mod26(positions[0] + 1)
    if (middle || right) positions[1] = mod26(positions[1] + 1)
    positions[2] = mod26(positions[2] + 1)

    const path = [plug(input)]
    let x = at(path[0])
    const through = (i: number, back: boolean) => {
      const offset = positions[i] - rings[i]
      const entry = mod26(x + offset)
      x = mod26((back ? wirings[i].indexOf(A[entry]) : at(wirings[i][entry])) - offset)
      path.push(A[x])
    }
    for (const i of [2, 1, 0]) through(i, false)
    x = at(REFLECTORS[settings.reflector][x])
    path.push(A[x])
    for (const i of [0, 1, 2]) through(i, true)
    const output = plug(A[x])
    path.push(output)
    return { input, output, window: positions.map((p) => A[p]).join(""), path }
  })
}

// Formas de elegir `pairs` cables en el panel: 26! / ((26 − 2p)! · p! · 2ᵖ).
export function plugboardSettings(pairs: number): bigint {
  let total = BigInt(1)
  for (let i = 0; i < 2 * pairs; i++) total *= BigInt(26 - i)
  for (let i = 1; i <= pairs; i++) total /= BigInt(2 * i)
  return total
}
