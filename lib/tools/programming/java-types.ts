// Tipos en Java (Metodología de la Programación, temas 2–4 y 6): jerarquía de clases e interfaces, subtipos, asignaciones y
// casts (error de compilación o ClassCastException), excepciones (qué `catch` captura y cuáles sobran) y enlace dinámico
// (sobrecarga resuelta con los tipos estáticos y redefinición con el tipo dinámico del receptor).
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type TypeInfo = { name: string; kind: "class" | "interface"; superclass: string | null; interfaces: string[] }
export type Hierarchy = Map<string, TypeInfo>

export const STANDARD_EXCEPTIONS = `Throwable
Exception extends Throwable
Error extends Throwable
RuntimeException extends Exception
IOException extends Exception
FileNotFoundException extends IOException
IllegalArgumentException extends RuntimeException
NumberFormatException extends IllegalArgumentException
NullPointerException extends RuntimeException
ArithmeticException extends RuntimeException
IndexOutOfBoundsException extends RuntimeException
ArrayIndexOutOfBoundsException extends IndexOutOfBoundsException
ClassCastException extends RuntimeException
OutOfMemoryError extends Error`

const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

// Una línea por tipo: `Perro extends Animal implements Mascota, Ruidoso` o `interface Mascota extends Cuidable`.
export function parseHierarchy(text: string): Parsed<Hierarchy> {
  const h: Hierarchy = new Map([["Object", { name: "Object", kind: "class", superclass: null, interfaces: [] }]])
  const pending: { info: TypeInfo; supers: string[]; line: number }[] = []
  const lines = text.split("\n").map((l) => l.replace(/\/\/.*$/, "").trim())
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line) continue
    const m = /^(interface\s+)?([A-Za-z_]\w*)(?:\s+extends\s+([\w\s,]+?))?(?:\s+implements\s+([\w\s,]+))?$/.exec(line)
    if (!m) return { ok: false, error: `Línea ${i + 1}: no entiendo «${line}». Usa «Perro extends Animal implements Mascota».` }
    const [, iface, name, ext, impl] = m
    if (h.has(name)) return { ok: false, error: `Línea ${i + 1}: ${name} está declarado dos veces.` }
    if (iface && impl) return { ok: false, error: `Línea ${i + 1}: una interfaz no usa implements.` }
    const list = (s?: string) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : [])
    const info: TypeInfo = { name, kind: iface ? "interface" : "class", superclass: null, interfaces: [] }
    h.set(name, info)
    pending.push({ info, supers: [...list(ext), ...list(impl).map((x) => `#${x}`)], line: i + 1 })
  }
  for (const { info, supers, line } of pending) {
    for (const raw of supers) {
      const implementsName = raw.startsWith("#")
      const name = implementsName ? raw.slice(1) : raw
      if (!NAME.test(name)) return { ok: false, error: `Línea ${line}: «${name}» no es un nombre válido.` }
      const target = h.get(name)
      if (!target) return { ok: false, error: `Línea ${line}: ${name} no está declarado (escríbelo en su propia línea).` }
      if (info.kind === "interface") {
        if (target.kind !== "interface") return { ok: false, error: `Línea ${line}: ${info.name} es una interfaz y solo puede extender interfaces.` }
        info.interfaces.push(name)
      } else if (implementsName) {
        if (target.kind !== "interface") return { ok: false, error: `Línea ${line}: ${name} es una clase: se hereda con extends, no con implements.` }
        info.interfaces.push(name)
      } else {
        if (target.kind === "interface") return { ok: false, error: `Línea ${line}: ${name} es una interfaz: una clase la implementa con implements.` }
        if (info.superclass) return { ok: false, error: `Línea ${line}: ${info.name} tendría dos superclases; Java no tiene herencia múltiple de clases.` }
        info.superclass = name
      }
    }
    if (info.kind === "class" && !info.superclass) info.superclass = "Object"
  }
  for (const info of h.values()) {
    const seen = new Set<string>()
    for (let cur: string | null = info.name; cur; cur = h.get(cur)?.superclass ?? null) {
      if (seen.has(cur)) return { ok: false, error: `${info.name} forma un ciclo de herencia.` }
      seen.add(cur)
    }
  }
  return { ok: true, value: h }
}

export function supertypes(h: Hierarchy, name: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const visit = (n: string) => {
    if (seen.has(n)) return
    seen.add(n)
    out.push(n)
    const info = h.get(n)
    if (!info) return
    if (info.superclass) visit(info.superclass)
    info.interfaces.forEach(visit)
  }
  visit(name)
  if (!seen.has("Object")) out.push("Object")
  return out
}

export const isSubtype = (h: Hierarchy, sub: string, sup: string) => supertypes(h, sub).includes(sup)

export type CastOutcome = { compiles: boolean; runtimeOk: boolean | null; kind: "ascendente" | "descendente" | "inválido" | "entre interfaces o con interfaz"; text: string }

// `(Target) e`, con e de tipo estático `staticType` y objeto real de clase `dynamicType`.
export function checkCast(h: Hierarchy, staticType: string, target: string, dynamicType: string): CastOutcome {
  const [s, t, d] = [h.get(staticType)!, h.get(target)!, h.get(dynamicType)!]
  if (isSubtype(h, staticType, target)) return { compiles: true, runtimeOk: true, kind: "ascendente", text: `Up-cast: ${staticType} es subtipo de ${target}, así que siempre es válido (y ni siquiera hace falta escribir el cast).` }
  if (s.kind === "class" && t.kind === "class" && !isSubtype(h, target, staticType)) return { compiles: false, runtimeOk: null, kind: "inválido", text: `Error de compilación: ${staticType} y ${target} son clases sin relación de herencia, así que ningún objeto puede ser de ambas.` }
  const kind = isSubtype(h, target, staticType) ? "descendente" : "entre interfaces o con interfaz"
  if (!isSubtype(h, dynamicType, staticType) || d.kind === "interface") return { compiles: true, runtimeOk: null, kind, text: `El tipo dinámico ${dynamicType} no es subtipo del tipo estático ${staticType}: la asignación original no compilaría.` }
  const ok = isSubtype(h, dynamicType, target)
  return { compiles: true, runtimeOk: ok, kind, text: ok ? `Compila, y en ejecución el objeto es un ${dynamicType}, subtipo de ${target}: el cast funciona.` : `Compila (el compilador solo mira el tipo estático), pero en ejecución el objeto es un ${dynamicType}, que no es subtipo de ${target}: lanza ClassCastException.` }
}

export type Assignment = { ok: boolean; text: string }

// `Declared x = expr;` con expr de tipo estático `exprType`.
export function checkAssignment(h: Hierarchy, declared: string, exprType: string): Assignment {
  if (isSubtype(h, exprType, declared)) return { ok: true, text: `Compila: ${exprType} es subtipo de ${declared} (principio de sustitución de Liskov).` }
  if (isSubtype(h, declared, exprType)) return { ok: false, text: `Error de compilación: ${exprType} no es subtipo de ${declared}; hace falta un down-cast explícito «(${declared})».` }
  return { ok: false, text: `Error de compilación: ${exprType} no es subtipo de ${declared} y no están relacionados.` }
}

const isThrowable = (h: Hierarchy, n: string) => isSubtype(h, n, "Throwable")
export const isChecked = (h: Hierarchy, n: string) => isThrowable(h, n) && !isSubtype(h, n, "RuntimeException") && !isSubtype(h, n, "Error")

export type CatchAnalysis = {
  // Índice del catch que captura la excepción lanzada, o null si no la captura ninguno.
  handledBy: number | null
  unreachable: { index: number; shadowedBy: number }[]
  checked: boolean
}

export function analyzeCatches(h: Hierarchy, thrown: string, catches: string[]): CatchAnalysis {
  const unreachable: CatchAnalysis["unreachable"] = []
  catches.forEach((type, i) => {
    const by = catches.findIndex((earlier, j) => j < i && isSubtype(h, type, earlier))
    if (by >= 0) unreachable.push({ index: i, shadowedBy: by })
  })
  const handled = catches.findIndex((c) => isSubtype(h, thrown, c))
  return { handledBy: handled >= 0 ? handled : null, unreachable, checked: isChecked(h, thrown) }
}

// ───── Enlace dinámico ─────
export type Method = { owner: string; name: string; params: string[] }

// `Animal: hablar(), comer(Comida)` — una línea por clase.
export function parseMethods(text: string, h: Hierarchy): Parsed<Method[]> {
  const out: Method[] = []
  for (const [i, raw] of text.split("\n").entries()) {
    const line = raw.replace(/\/\/.*$/, "").trim()
    if (!line) continue
    const m = /^(\w+)\s*:\s*(.+)$/.exec(line)
    if (!m) return { ok: false, error: `Línea ${i + 1}: usa «Clase: método(Tipo), otro()».` }
    if (!h.has(m[1])) return { ok: false, error: `Línea ${i + 1}: ${m[1]} no está en la jerarquía.` }
    for (const sig of m[2].match(/\w+\s*\([^)]*\)/g) ?? []) {
      const s = /^(\w+)\s*\(([^)]*)\)$/.exec(sig)!
      const params = s[2].split(",").map((p) => p.trim()).filter(Boolean)
      for (const p of params) if (!h.has(p) && !PRIMITIVES.includes(p)) return { ok: false, error: `Línea ${i + 1}: el tipo ${p} no está declarado.` }
      out.push({ owner: m[1], name: s[1], params })
    }
  }
  return { ok: true, value: out }
}

export const PRIMITIVES = ["int", "double", "boolean", "char", "long"]

const sameParams = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])

export type Dispatch = {
  // Firma elegida en compilación con los tipos estáticos.
  compileTime: { method: Method; candidates: Method[] } | { error: string }
  // Método que se ejecuta de verdad (según el tipo dinámico del receptor).
  runtime: Method | null
  path: string[]
}

export function resolveCall(h: Hierarchy, methods: Method[], staticType: string, dynamicType: string, name: string, args: string[]): Dispatch {
  const accepts = (param: string, arg: string) => param === arg || (h.has(param) && h.has(arg) && isSubtype(h, arg, param)) || (param === "double" && ["int", "long", "char"].includes(arg)) || (param === "long" && ["int", "char"].includes(arg)) || (param === "int" && arg === "char")
  const visible = supertypes(h, staticType)
  const found = methods.filter((m) => m.name === name && visible.includes(m.owner))
  // Las redefiniciones (misma firma) cuentan una vez: la de la clase más específica del tipo estático.
  const bySig: Method[] = []
  for (const owner of visible) for (const m of found.filter((x) => x.owner === owner)) if (!bySig.some((x) => sameParams(x.params, m.params))) bySig.push(m)
  const candidates = bySig.filter((m) => m.params.length === args.length && m.params.every((p, i) => accepts(p, args[i])))
  if (candidates.length === 0) return { compileTime: { error: bySig.length === 0 ? `Error de compilación: ${staticType} no tiene ningún método ${name}.` : `Error de compilación: ningún ${name} de ${staticType} acepta (${args.join(", ")}).` }, runtime: null, path: [] }
  const moreSpecific = (a: Method, b: Method) => a.params.every((p, i) => accepts(b.params[i], p))
  const best = candidates.filter((c) => candidates.every((o) => o === c || moreSpecific(c, o)))
  if (best.length !== 1) return { compileTime: { error: `Error de compilación: la llamada es ambigua entre ${candidates.map((c) => `${name}(${c.params.join(", ")})`).join(" y ")}.` }, runtime: null, path: [] }
  const chosen = best[0]
  const path: string[] = []
  let runtime: Method | null = null
  for (const owner of supertypes(h, dynamicType)) {
    path.push(owner)
    const hit = methods.find((m) => m.owner === owner && m.name === name && sameParams(m.params, chosen.params))
    if (hit) {
      runtime = hit
      break
    }
  }
  return { compileTime: { method: chosen, candidates }, runtime, path }
}
