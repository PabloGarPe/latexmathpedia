// Cálculos de las animaciones de Metodología de la Programación (#689): qué método se ejecuta, lo que cuesta cada
// operación en las dos listas de los apuntes, pilas y colas, y el camino de una excepción por la pila de llamadas.
import { analyzeCatches, checkCast, isChecked, isSubtype, parseHierarchy, parseMethods, resolveCall, STANDARD_EXCEPTIONS, supertypes, type Hierarchy } from "../tools/programming/java-types.ts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const parsed = <T>(result: { ok: true; value: T } | { ok: false; error: string }): T => {
  if (!result.ok) throw new Error(result.error)
  return result.value
}

// ───── Item, Cd y Dvd ─────
export const ITEMS: Hierarchy = parsed(parseHierarchy("Item\nCd extends Item\nDvd extends Item"))
export const ITEM_METHODS = parsed(parseMethods("Object: toString()\nItem: getTitle(), print()\nCd: getArtist(), print()\nDvd: getDirector(), print()", ITEMS))
export type ItemClass = "Object" | "Item" | "Cd" | "Dvd"
export const methodsOf = (owner: ItemClass) => ITEM_METHODS.filter((method) => method.owner === owner).map((method) => method.name)

// Un paso de la búsqueda: el compilador sube desde el tipo de la variable; la ejecución, desde la clase del objeto.
export type LookupFrame = { phase: "asignación" | "compila" | "ejecuta"; at: ItemClass; found: boolean; failed: boolean }
export function lookupFrames(variable: ItemClass, object: ItemClass, method: string): LookupFrame[] {
  if (!isSubtype(ITEMS, object, variable)) return [{ phase: "asignación", at: variable, found: false, failed: true }]
  const chain = supertypes(ITEMS, variable) as ItemClass[]
  const { compileTime, runtime, path } = resolveCall(ITEMS, ITEM_METHODS, variable, object, method, [])
  const hit = "error" in compileTime ? -1 : chain.indexOf(compileTime.method.owner as ItemClass)
  const looked = hit < 0 ? chain : chain.slice(0, hit + 1)
  const compile = looked.map((at, i): LookupFrame => ({ phase: "compila", at, found: i === hit, failed: hit < 0 && i === looked.length - 1 }))
  return [...compile, ...(path as ItemClass[]).map((at): LookupFrame => ({ phase: "ejecuta", at, found: at === runtime?.owner, failed: false }))]
}

// `Item item = new object(); T t = (T) item;`
export const castTo = (object: ItemClass, target: ItemClass) => ({ ...checkCast(ITEMS, "Item", target, object), instance: isSubtype(ITEMS, object, target) })
// Las capas del objeto, de Object hacia abajo, y si se ven con una variable de tipo `target`.
export const layers = (object: ItemClass, target: ItemClass) => (supertypes(ITEMS, object) as ItemClass[]).reverse().map((owner) => ({ owner, methods: methodsOf(owner), seen: isSubtype(ITEMS, target, owner) }))

// ───── ArrayList contra LinkedList ─────
export type ListOperation = "insertar" | "borrar" | "leer"
// Elementos que hay que mover en el array y saltos de nodo en nodo en la lista enlazada de los apuntes (solo con `head`).
export const moves = (operation: ListOperation, size: number, index: number) => (operation === "insertar" ? size - index : operation === "borrar" ? size - 1 - index : 0)
export const hops = (operation: ListOperation, index: number) => (operation === "leer" ? index : Math.max(0, index - 1))

export type ArrayFrame = { slots: (string | null)[]; touched: number | null; done: boolean }
export type LinkedFrame = { at: number | null; hops: number; stage: "busca" | "nuevo" | "hecho" }
export function arrayFrames(operation: ListOperation, letters: string[], index: number, capacity: number): ArrayFrame[] {
  const slots: (string | null)[] = [...letters, ...range(capacity - letters.length).map(() => null)]
  const frames: ArrayFrame[] = [{ slots: [...slots], touched: null, done: false }]
  const push = (touched: number | null, done = false) => frames.push({ slots: [...slots], touched, done })
  if (operation === "insertar") {
    for (let i = letters.length; i > index; i--) {
      slots[i] = slots[i - 1]
      push(i)
    }
    slots[index] = "X"
  } else if (operation === "borrar") {
    for (let i = index; i < letters.length - 1; i++) {
      slots[i] = slots[i + 1]
      push(i)
    }
    slots[letters.length - 1] = null
  }
  push(operation === "borrar" ? null : index, true)
  return frames
}
export function linkedFrames(operation: ListOperation, index: number): LinkedFrame[] {
  const first = operation !== "leer" && index === 0
  const walk = range(hops(operation, index) + 1).map((i): LinkedFrame => ({ at: first ? null : i, hops: i, stage: "busca" }))
  const at = walk.at(-1)!.at
  const total = hops(operation, index)
  return [{ at: null, hops: 0, stage: "busca" }, ...(first ? [] : walk), ...(operation === "insertar" ? [{ at, hops: total, stage: "nuevo" } as const] : []), { at, hops: total, stage: "hecho" }]
}

// ───── Pilas y colas ─────
export type Doors = { stack: string[]; queue: string[]; popped: string[]; served: string[] }
export const EMPTY: Doors = { stack: [], queue: [], popped: [], served: [] }
export const putIn = (state: Doors, letter: string): Doors => ({ ...state, stack: [letter, ...state.stack], queue: [...state.queue, letter] })
export const takeOut = (state: Doors): Doors =>
  state.stack.length === 0 ? state : { stack: state.stack.slice(1), queue: state.queue.slice(1), popped: [...state.popped, state.stack[0]], served: [...state.served, state.queue[0]] }

// ───── Excepciones ─────
export const EXCEPTIONS: Hierarchy = parsed(parseHierarchy(STANDARD_EXCEPTIONS))
export type Call = { name: string; catches: string | null; finally: string | null }
export const CALLS: Call[] = [
  { name: "main", catches: null, finally: null },
  { name: "atenderPedido", catches: "RuntimeException", finally: "cierra la caja" },
  { name: "leerPedido", catches: "IllegalArgumentException", finally: "cierra el fichero" },
  { name: "pedirNumero", catches: null, finally: null },
]
export type ClimbStage = "llama" | "lanza" | "no encaja" | "captura" | "finally" | "vuelve" | "muere" | "acaba"
export type ClimbFrame = { stage: ClimbStage; at: number; open: number; thrown: boolean; output: string[] }
// `open`: cuántas llamadas siguen abiertas. `thrown`: si la excepción sigue volando en este paso.
export function climbFrames(exception: string | null): ClimbFrame[] {
  const frames: ClimbFrame[] = []
  const output: string[] = []
  let thrown = false
  const push = (stage: ClimbStage, at: number) => frames.push({ stage, at, open: at + 1, thrown, output: [...output] })
  CALLS.forEach((_, i) => push("llama", i))
  if (exception) {
    thrown = true
    push("lanza", CALLS.length - 1)
  }
  for (let i = CALLS.length - 1; i > 0; i--) {
    const { catches, finally: closing, name } = CALLS[i]
    if (thrown && catches) {
      const caught = analyzeCatches(EXCEPTIONS, exception!, [catches]).handledBy !== null
      if (caught) {
        thrown = false
        output.push(`${name}: la captura`)
      }
      push(caught ? "captura" : "no encaja", i)
    }
    if (closing) {
      output.push(`${name}: ${closing}`)
      push("finally", i)
    }
    if (!thrown) push("vuelve", i - 1)
  }
  output.push(thrown ? `Exception in thread "main" ${exception}` : "main: fin")
  push(thrown ? "muere" : "acaba", 0)
  return frames
}

// De lo concreto a lo general; al revés, el primer `catch` se queda con todo y Java no lo compila.
export const NETS = ["NumberFormatException", "IllegalArgumentException", "RuntimeException", "Exception"]
export const fall = (thrown: string, catches: string[]) => ({ ...analyzeCatches(EXCEPTIONS, thrown, catches), chain: supertypes(EXCEPTIONS, thrown).filter((name) => name !== "Object") })
export const mustDeclare = (exception: string) => isChecked(EXCEPTIONS, exception)
