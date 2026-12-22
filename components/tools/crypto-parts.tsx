import { cn } from "@/lib/utils"
import { hexGroups, parseHex, readable, utf8, type Parsed } from "@/lib/tools/crypto/bytes"

// Piezas comunes de las herramientas de criptografía y códigos.

// Bloque con título de la columna de resultados.
export function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-2 rounded-xl border bg-card p-4", className)}>
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  )
}

// Texto cifrado, hexadecimal o bits: letra monoespaciada que parte la línea donde haga falta.
export function Mono({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("font-mono text-sm break-all", className)}>{children}</span>
}

// El resultado principal cuando es una cadena larga (el tamaño de las cifras de `ResultCard` no cabría).
export function MonoResult({ children }: { children: React.ReactNode }) {
  return <Mono className="block text-lg leading-snug font-semibold sm:text-xl">{children}</Mono>
}

// Fila «nombre: valor» de una traza.
export function TraceRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
      <span className="w-40 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 basis-56">{children}</span>
    </div>
  )
}

// Bits o letras en casillas; `marked` resalta posiciones y `changed` las pinta como erróneas.
export function Cells({ values, marked = [], wrong = [], label }: { values: (string | number)[]; marked?: number[]; wrong?: number[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {values.map((value, i) => (
        <span
          key={i}
          className={cn(
            "flex h-7 min-w-7 items-center justify-center rounded border px-1 font-mono text-sm tabular-nums",
            wrong.includes(i) ? "border-red-600 bg-red-500/15" : marked.includes(i) ? "border-lime-600 bg-lime-500/20" : "bg-card",
          )}
        >
          {value}
        </span>
      ))}
    </div>
  )
}

export const ALPHABET_OPTIONS = [
  { value: "es", label: "27 letras (con Ñ)" },
  { value: "en", label: "26 letras (sin Ñ)" },
] as const

export const FORMATS = [
  { value: "texto", label: "Texto" },
  { value: "hex", label: "Hexadecimal" },
] as const

// Un mensaje escrito como texto (UTF-8) o en hexadecimal.
export function readMessage(format: string, text: string, name: string, max = 512): Parsed<number[]> {
  if (format === "hex") return parseHex(text, name, undefined, max)
  const bytes = utf8(text)
  return bytes.length > max ? { ok: false, error: `${name}: como mucho ${max} bytes.` } : { ok: true, value: bytes }
}

// Unos bytes en hexadecimal y, debajo, lo que se lee de ellos.
export function Bytes({ bytes, text = false }: { bytes: number[]; text?: boolean }) {
  return (
    <>
      <Mono>{hexGroups(bytes)}</Mono>
      {text && <span className="block text-xs text-muted-foreground">«{readable(bytes)}»</span>}
    </>
  )
}

// Matriz de números con las filas alineadas.
export function NumberMatrix({ rows, label, highlightRow, split }: { rows: (number | string)[][]; label: string; highlightRow?: number; split?: number }) {
  return (
    <div className="overflow-x-auto" role="group" aria-label={label}>
      <table className="border-x-2 border-foreground/60 font-mono text-sm tabular-nums">
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className={cn(r === highlightRow && "bg-primary/10")}>
              {row.map((value, c) => (
                <td key={c} className={cn("px-2 py-0.5 text-center", split !== undefined && c === split && "border-l border-dashed border-foreground/40")}>
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
