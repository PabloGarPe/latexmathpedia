import { parseProgram, runProgram, type RunStep } from "../tools/computability/while.ts"

// Cálculos de las animaciones de Computabilidad (#687). La notación es la de los apuntes: 0 es el blanco, un número n se
// escribe con n + 1 unos, el resultado es el número de unos de la cinta y las acciones son I, D, N y H.

// Los números pegados a una letra (X1, q0) van en subíndice; las constantes, no.
export const sub = (text: string) => text.replace(/([A-Za-z])(\d)/g, (_, letter: string, digit: string) => letter + "₀₁₂₃₄₅₆₇₈₉"[Number(digit)])

// --- Máquinas de Turing ----------------------------------------------------------------------------------------------

export type Action = "I" | "D" | "N" | "H"
export type Rule = { from: string; read: 0 | 1; write: 0 | 1; act: Action; to: string; why: string }
export type Machine = { id: string; text: string; inputs: 1 | 2; final: string | null; rules: Rule[] }
const rule = (from: string, read: 0 | 1, write: 0 | 1, act: Action, to: string, why = ""): Rule => ({ from, read, write, act, to, why })

export const MACHINES: Machine[] = [
  {
    id: "suma",
    text: "x + y",
    inputs: 2,
    final: "q2",
    rules: [
      rule("q0", 1, 0, "D", "q1", "Hay dos unos de más. Borra el primero."),
      rule("q1", 1, 1, "D", "q1", "Cruza los unos de x sin tocarlos."),
      rule("q1", 0, 0, "D", "q2", "El hueco: se ha acabado x. Pasa a y."),
      rule("q2", 1, 0, "H", "q2", "Borra el segundo uno que sobraba, y para."),
    ],
  },
  {
    id: "doble",
    text: "2x",
    inputs: 1,
    final: "q1",
    rules: [
      rule("q0", 1, 0, "D", "q1", "Hay un uno de más. Bórralo."),
      rule("q1", 1, 0, "D", "q2", "Gasta un uno de x. Hay que escribir dos a cambio."),
      rule("q2", 1, 1, "D", "q2", "Cruza lo que queda de x."),
      rule("q2", 0, 0, "D", "q3", "El hueco que separa x del resultado."),
      rule("q3", 1, 1, "D", "q3", "Cruza el resultado que ya hay."),
      rule("q3", 0, 1, "D", "q4", "Al final, escribe el primero de los dos."),
      rule("q4", 0, 1, "I", "q5", "Y el segundo. Toca volver."),
      rule("q5", 1, 1, "I", "q5", "Vuelve cruzando el resultado."),
      rule("q5", 0, 0, "I", "q6", "El hueco. Sigue hacia atrás."),
      rule("q6", 1, 1, "I", "q6", "Vuelve cruzando lo que queda de x."),
      rule("q6", 0, 0, "D", "q1", "Se acabó x. Un paso adelante y a repetir."),
    ],
  },
  {
    id: "sin-fin",
    text: "No para",
    inputs: 1,
    final: null,
    rules: [rule("q0", 1, 1, "D", "q0", "Hay un uno: a la derecha."), rule("q0", 0, 0, "D", "q0", "Hay un cero: a la derecha también.")],
  },
]

export const encode = (numbers: number[]) => numbers.map((n) => "1".repeat(n + 1)).join("0")

// `rule`: la regla que toca aplicar desde ahí, o −1 si la máquina ya ha parado.
export type Frame = { tape: number[]; head: number; state: string; rule: number }
export type TapeRun = { frames: Frame[]; halted: boolean }

// La cinta se guarda en una ventana de `width` casillas y el dato empieza en la casilla `origin`. Se corta tras
// `limit` pasos o cuando la cabeza se saldría de la ventana.
export function runTape(rules: Rule[], input: string, { width, origin, limit, start = "q0" }: { width: number; origin: number; limit: number; start?: string }): TapeRun {
  const tape = Array.from({ length: width }, (_, i) => (input[i - origin] === "1" ? 1 : 0))
  let [head, state, stopped] = [origin, start, false]
  const frames: Frame[] = []
  for (let step = 0; ; step++) {
    const next = stopped ? -1 : rules.findIndex((candidate) => candidate.from === state && candidate.read === tape[head])
    frames.push({ tape: [...tape], head, state, rule: next })
    if (next < 0) return { frames, halted: true }
    const { write, act, to } = rules[next]
    const target = head + (act === "D" ? 1 : act === "I" ? -1 : 0)
    if (step === limit || target < 0 || target >= width) return { frames, halted: false }
    tape[head] = write
    ;[head, state, stopped] = [target, to, act === "H"]
  }
}
export const ones = (tape: number[]) => tape.reduce((total, cell) => total + cell, 0)

// --- La misma suma con un programa While -----------------------------------------------------------------------------

// Las líneas tal como se escriben en los apuntes, y las mismas para el intérprete de la web.
export const SUM_LINES = ["X3 := 0", "while X3 ≠ X2 do begin", "  X1 := succ(X1)", "  X3 := succ(X3)", "end"]
const SUM_PROGRAM = parseProgram("X3 := 0\nwhile X3 != X2 do\nX1 := X1 + 1\nX3 := X3 + 1\nod")
export type SumState = { line: number | null; values: number[] }
// Un estado por paso; `line`, la línea que se acaba de ejecutar.
export function runSum(x: number, y: number): SumState[] {
  if (!SUM_PROGRAM.ok) return []
  const { trace, variables } = runProgram(SUM_PROGRAM.value, { X1: x, X2: y }, 500, { trace: true })
  const order = ["X1", "X2", "X3"].map((name) => variables.indexOf(name))
  return [{ line: null, values: [x, y, 0] }, ...trace.map((step: RunStep) => ({ line: step.line - 1, values: order.map((i) => step.values[i]) }))]
}

// --- Castores: máquinas de dos estados que empiezan con la cinta vacía -------------------------------------------------

export const SLOTS = [["q0", 0], ["q0", 1], ["q1", 0], ["q1", 1]] as const
export type Choice = { write: 0 | 1; act: "I" | "D" | "H"; to: "q0" | "q1" }
export const RECORD: Choice[] = [{ write: 1, act: "D", to: "q1" }, { write: 1, act: "I", to: "q1" }, { write: 1, act: "I", to: "q0" }, { write: 1, act: "H", to: "q1" }]
export const FIRST_TRY: Choice[] = [{ write: 1, act: "D", to: "q1" }, { write: 1, act: "D", to: "q0" }, { write: 1, act: "H", to: "q1" }, { write: 0, act: "I", to: "q0" }]
// Con dos estados, la que no ha parado en 6 pasos no para nunca (un test las prueba todas).
export const LONGEST = 6
export const BEAVER_ROWS = 13
export const runBeaver = (choices: Choice[]) => runTape(choices.map(({ write, act, to }, i) => rule(SLOTS[i][0], SLOTS[i][1], write, act, to)), "", { width: 2 * BEAVER_ROWS + 1, origin: BEAVER_ROWS, limit: BEAVER_ROWS - 1 })

// --- Esperar a que pare ------------------------------------------------------------------------------------------------

export const INPUTS = Array.from({ length: 30 }, (_, i) => i + 1)
const MAX_WAIT = 10000
export type Waiting = { id: string; text: string; lines: string[]; next: (x: number) => number; goal: number }
export const WAITING: Waiting[] = [
  { id: "bajar", text: "De uno en uno", lines: ["while X1 ≠ 0 do", "  X1 := pred(X1)"], next: (x) => Math.max(x - 1, 0), goal: 0 },
  { id: "dos", text: "De dos en dos", lines: ["while X1 ≠ 1 do", "  X1 := pred(pred(X1))"], next: (x) => Math.max(x - 2, 0), goal: 1 },
  { id: "collatz", text: "Collatz", lines: ["while X1 ≠ 1 do", "  si X1 es par: X1 := X1 / 2;  si no: X1 := 3·X1 + 1"], next: (x) => (x % 2 ? 3 * x + 1 : x / 2), goal: 1 },
]
// Vueltas que da el bucle, o `null` si se repite un valor (y entonces no para nunca).
export function turns({ next, goal }: Waiting, input: number): number | null {
  const seen = new Set<number>()
  let x = input
  for (let count = 0; count < MAX_WAIT; count++) {
    if (x === goal) return count
    if (seen.has(x)) return null
    seen.add(x)
    x = next(x)
  }
  return null
}

// --- La diagonal ---------------------------------------------------------------------------------------------------------

export const TABLE = ["110101", "111111", "010011", "000000", "101100", "011010"].map((row) => [...row].map((cell) => cell === "1"))
export const contrary = (table: boolean[][]) => table.map((row, i) => !row[i])
export const toggleCell = (table: boolean[][], row: number, column: number) => table.map((cells, i) => (i === row ? cells.map((cell, j) => (j === column ? !cell : cell)) : cells))
export const copyInto = (table: boolean[][], row: number) => table.map((cells, i) => (i === row ? contrary(table) : cells))

// --- Rice ------------------------------------------------------------------------------------------------------------------

// `semantic`: depende solo de lo que hace el programa. La línea final es la que se ejecuta si P(a) termina.
export const PROPERTIES = [
  { value: "virus", text: "Es un virus", last: "  hacer_daño()", semantic: true, yes: "Hace daño, así que es un virus.", no: "Nunca llega a hacer daño: es inofensivo." },
  { value: "cero", text: "Devuelve siempre 0", last: "  X1 := 0", semantic: true, yes: "Devuelve 0, entre lo que entre.", no: "No devuelve nada, entre lo que entre." },
  { value: "total", text: "Para siempre", last: "  X1 := 0", semantic: true, yes: "Termina con cualquier entrada.", no: "No termina con ninguna entrada." },
  { value: "lineas", text: "Tiene 4 líneas", last: "  X1 := 0", semantic: false, yes: "Tiene 4 líneas.", no: "Tiene 4 líneas." },
] as const
