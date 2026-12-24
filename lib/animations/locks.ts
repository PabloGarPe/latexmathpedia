// Cuentas de las curiosidades de secretos (#742): el candado de RSA, las contraseñas y Enigma. Es didáctico: no sirve para proteger nada.
import { runEnigma, type EnigmaSettings } from "../tools/crypto/enigma.ts"
import { digest } from "../tools/crypto/hashes.ts"
import { powMod } from "../tools/crypto/primes.ts"

export const RSA = { p: 61, q: 53, N: 3233, e: 17, d: 2753 }
const power = (base: number, exponent: number) => Number(powMod(BigInt(base), BigInt(exponent), BigInt(RSA.N)))
export const shut = (message: number) => power(message, RSA.e)
export const open = (closed: number) => power(closed, RSA.d)

// Con primos de `digits` cifras: multiplicar como en el colegio y separar probando divisores (la mitad son pares).
export const PER_SECOND = 1e9
export const multiplySteps = (digits: number) => digits ** 2
export const splitSteps = (digits: number) => 10 ** digits / 2
export function duration(seconds: number): string {
  const units: [number, string, string][] = [[3.156e7, "año", "años"], [86400, "día", "días"], [3600, "hora", "horas"], [60, "minuto", "minutos"], [1, "segundo", "segundos"]]
  if (seconds < 1) return seconds < 0.001 ? "nada" : "menos de un segundo"
  const [size, one, many] = units.find(([size]) => seconds >= size)!
  const amount = seconds / size
  if (amount >= 1.38e10) return "más que la edad del universo"
  if (amount >= 1e6) { const millions = Math.round(amount / 1e6); return millions === 1 ? `un millón de ${many}` : `${millions.toLocaleString("es-ES").replace(/\./g, " ")} millones de ${many}` }
  const round = Math.round(amount)
  return `${round.toLocaleString("es-ES").replace(/\./g, " ")} ${round === 1 ? one : many}`
}

const bytes = (text: string) => Array.from(new TextEncoder().encode(text))
export const printOf = (text: string) => digest("sha256", bytes(text))
export const hex = (list: number[]) => list.map((byte) => byte.toString(16).padStart(2, "0")).join("")
export const bitsOf = (list: number[]) => list.flatMap((byte) => Array.from({ length: 8 }, (_, i) => (byte >> (7 - i)) & 1))

export const USERS = [
  { name: "Ana", password: "gatito", salt: "x7Qa" },
  { name: "Bruno", password: "futbol10", salt: "mP2z" },
  { name: "Carla", password: "gatito", salt: "9sLd" },
  { name: "Diego", password: "gatito", salt: "Tw4k" },
]
// Cuántos intentos aguanta cada tipo de contraseña, en órdenes de magnitud.
export const PASSWORDS = [
  { text: "123456", kind: "De las más usadas", tries: 10 },
  { text: "mariposa", kind: "Una palabra", tries: 1e5 },
  { text: "Mariposa1!", kind: "Con los retoques de siempre", tries: 1e9 },
  { text: "kqzvmxwt", kind: "Ocho letras al azar", tries: 26 ** 8 },
  { text: "farol nube grapa tigre", kind: "Cuatro palabras al azar", tries: 7776 ** 4 },
  { text: "t7#Kq9!vZw2p", kind: "Doce caracteres al azar", tries: 94 ** 12 },
]
export const SPEEDS = { rapida: 1e10, lenta: 1e4 }

export const ENIGMA: EnigmaSettings = { rotors: ["I", "II", "III"], reflector: "B", rings: "AAA", positions: "AAA", plugs: [["A", "M"], ["F", "I"], ["N", "V"], ["P", "S"], ["T", "U"], ["W", "Z"]] }
export const typeOn = (text: string) => runEnigma(text, ENIGMA)
export const PLAIN = "BUENOSDIASPARTEDELTIEMPONIEBLAENLACOSTA"
export const GUESS = "PARTEDELTIEMPO"
export const SECRET = typeOn(PLAIN).map(({ output }) => output).join("")
export const SLOTS = SECRET.length - GUESS.length + 1
// Las letras que chocan al poner la palabra sospechada en ese sitio.
export const clashes = (at: number) => [...GUESS].flatMap((letter, i) => (SECRET[at + i] === letter ? [i] : []))
