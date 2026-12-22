"use client"

import { Fragment, useState } from "react"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cellValue, DATA, grow, inodePath, RAIDS, recover, startDisk, type Raid } from "@/lib/animations/operating-systems"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout } from "./plot"

const thousands = (value: number) => (value < 10000 ? String(value) : String(value).replace(/\B(?=(\d{3})+$)/g, " "))

const LAYOUTS = [{ id: "seguido", text: "Bloques seguidos" }, { id: "suelto", text: "Bloques sueltos" }]
const begin = (contiguous: boolean) => ({ disk: startDisk(contiguous), blocks: contiguous ? [2, 3, 4, 5] : [2, 13, 7, 22], moved: false, added: 0 })
// El fichero A crece: seguido hay que moverlo entero; suelto coge cualquier hueco.
export function DiskGrow() {
  const [id, setId] = useState("seguido")
  const [state, setState] = useState(begin(true))
  const contiguous = id === "seguido"
  const next = state.added < 6 ? grow(state.disk, state.blocks, contiguous) : null
  return (
    <AnimationFrame title="Un fichero que crece">
      <Choices label="Forma de guardarlo" options={LAYOUTS} value={id} onChange={(value) => { setId(value); setState(begin(value === "seguido")) }} />
      <div className="mx-auto grid max-w-md grid-cols-8 gap-1" role="img" aria-label={`El fichero A ocupa los bloques ${state.blocks.join(", ")}`}>
        {state.disk.map((name, i) => (
          <span key={i} className={cn("flex aspect-square flex-col items-center justify-center rounded-md border text-sm font-bold leading-none transition-colors duration-300", name === "A" ? "border-orange-600 bg-orange-500/80 text-white" : name === "B" ? "bg-muted-foreground/30 text-muted-foreground" : "border-dashed bg-background")}>
            {name === "A" ? state.blocks.indexOf(i) + 1 : name === "B" ? "B" : ""}
            <span className="mt-1 text-[10px] font-normal opacity-80">{i}</span>
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={!next} onClick={() => next && setState({ ...next, added: state.added + 1 })}>Añadir un bloque a A</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setState(begin(contiguous))}>Empezar otra vez</Button>
      </div>
      <Readout items={[{ label: "Bloques de A:", value: state.blocks.length, tone: "moving" }, { label: "Copiados al crecer:", value: state.moved ? state.blocks.length - 1 : 0, tone: state.moved ? "bad" : "ok" }]} />
      <StepNotes
        index={!contiguous ? 3 : state.moved ? 1 : state.added ? 2 : 0}
        steps={[
          { title: "A está seguido, pero B está pegado detrás", note: "Los números grandes dan el orden dentro del fichero. Para saber dónde está A basta con apuntar dónde empieza y cuánto ocupa." },
          { title: "No cabía: se ha mudado entero", note: "El bloque siguiente era de B, así que ha habido que copiar todo A a un hueco mayor. Y donde estaba queda un agujero." },
          { title: "Mientras haya sitio detrás, crece sin más", note: "Hasta que vuelva a toparse con otro fichero o con el final del disco." },
          { title: "Cualquier hueco vale", note: "Nada se mueve. A cambio, saber dónde empieza A ya no basta: hay que apuntar en algún sitio dónde está cada trozo." },
        ]}
      />
    </AnimationFrame>
  )
}

const START = 4096
const TARGETS = [
  { id: 3, text: "Bloque 3", title: "Cerca del principio da igual", note: "Los 10 primeros bloques están apuntados en el propio i-nodo. La mayoría de los ficheros son pequeños y no necesitan más." },
  { id: 100, text: "Bloque 100", title: "FAT empieza a dar saltos", note: "En la FAT cada casilla dice cuál es la siguiente, así que hay que pasar por las 100. El i-nodo solo necesita leer un bloque de índices." },
  { id: 5000, text: "Bloque 5000", title: "Dos bloques de índices", note: "El primero dice dónde está el segundo, y el segundo, dónde está el dato. En la FAT ya son 5000 saltos." },
  { id: 2000000, text: "Bloque 2 000 000", title: "Un fichero de 8 GB", note: "Con tres niveles de índices se llega a cualquier sitio en 4 lecturas. Los saltos de la FAT, en cambio, crecen con el fichero." },
]
const LEVELS = ["", "simple", "doble", "triple"]
function Trail({ steps }: { steps: { text: string; tone?: "data" | "index" }[] }) {
  return (
    <div className="flex h-16 flex-wrap content-center items-center gap-x-1 gap-y-1 text-xs tabular-nums sm:h-9">
      {steps.map(({ text, tone }, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true" className="text-muted-foreground">→</span>}
          <span className={cn("rounded border px-1.5 py-0.5", tone === "data" ? "border-orange-500 bg-orange-500/20 font-semibold" : tone === "index" ? "border-blue-500 bg-blue-500/15" : "")}>{text}</span>
        </Fragment>
      ))}
    </div>
  )
}
// Qué hay que recorrer para llegar al bloque k con cada forma de guardar el fichero.
export function FindBlock() {
  const [k, setK] = useState(100)
  const { entry, indexes, reads } = inodePath(k)
  const index = TARGETS.findIndex((target) => target.id === k)
  const data = { text: "dato", tone: "data" as const }
  const rows = [
    { name: "Seguido", cost: "1 lectura", steps: [{ text: `empieza en ${START}` }, { text: `${START} + ${thousands(k)} = ${thousands(START + k)}` }, data] },
    { name: "FAT", cost: `${thousands(k)} saltos y 1 lectura`, steps: [{ text: "bloque 0" }, { text: "1" }, { text: "2" }, { text: "…" }, { text: thousands(k) }, data].filter(({ text }) => k > 3 || text !== "…") },
    { name: "I-nodo", cost: reads === 1 ? "1 lectura" : `${reads} lecturas`, steps: [{ text: `entrada ${entry}` }, ...indexes.map((position) => ({ text: `índice, casilla ${position}`, tone: "index" as const })), data] },
  ]
  return (
    <AnimationFrame title="Dame el bloque k del fichero">
      <Choices label="Bloque" options={TARGETS.map(({ id, text }) => ({ value: id, text }))} value={k} onChange={setK} />
      <div className="space-y-2">
        {rows.map(({ name, cost, steps }) => (
          <div key={name} className="space-y-1 rounded-lg border p-2 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3"><strong>{name}</strong><span className="tabular-nums">{cost}</span></div>
            {name === "I-nodo" && (
              <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5 text-center text-xs tabular-nums" role="img" aria-label={`Se usa la entrada ${entry}${entry >= 10 ? `, de indirección ${LEVELS[entry - 9]}` : ", directa"}`}>
                {Array.from({ length: 13 }, (_, i) => <span key={i} className={cn("rounded border py-1", i === entry ? "border-orange-500 bg-orange-500/25 font-bold" : i >= 10 ? "border-blue-500 bg-blue-500/15" : "")}>{i}</span>)}
              </div>
            )}
            <Trail steps={steps} />
          </div>
        ))}
      </div>
      <StepNotes index={index} steps={TARGETS} />
    </AnimationFrame>
  )
}

type Entry = { name: string; soft: boolean }
const FIRST: Entry = { name: "notas.txt", soft: false }
// Nombres que apuntan al mismo i-nodo y un contador que decide cuándo se borra de verdad.
export function HardLinks() {
  const [entries, setEntries] = useState<Entry[]>([FIRST])
  const count = entries.filter(({ soft }) => !soft).length
  const alive = count > 0
  const dangling = entries.some(({ soft }) => soft) && !entries.some(({ name }) => name === FIRST.name)
  const free = ["copia.txt", "examen.txt"].find((name) => !entries.some((item) => item.name === name))
  return (
    <AnimationFrame title="Borrar un nombre no es borrar el fichero">
      <div className="grid grid-cols-[1fr_7.5rem] gap-2 sm:grid-cols-[1fr_12rem]">
        <div className="h-48 space-y-1 rounded-lg border p-2 text-sm">
          <div className="font-medium">Directorio</div>
          {entries.map(({ name, soft }) => {
            const broken = soft && dangling
            return (
              <div key={name} className={cn("flex h-9 items-center justify-between gap-1 rounded-md border px-2", soft ? "border-dashed" : "", broken && "border-red-500 bg-red-500/10")}>
                <span className="min-w-0 truncate">{name} <span className="text-muted-foreground">→ {soft ? FIRST.name : "42"}</span></span>
                <button type="button" aria-label={`Borrar ${name}`} className="cursor-pointer rounded p-1 text-muted-foreground hover:text-red-600" onClick={() => setEntries(entries.filter((item) => item.name !== name))}>
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </div>
            )
          })}
        </div>
        <div className={cn("flex h-48 flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 text-center text-sm transition-colors", alive ? "border-emerald-500 bg-emerald-500/10" : "border-dashed text-muted-foreground")}>
          <span className="font-medium">I-nodo 42</span>
          <span className="text-3xl font-bold tabular-nums">{count}</span>
          <span className="text-xs">{count === 1 ? "nombre" : "nombres"}</span>
          <span className="mt-1 flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={cn("size-5 rounded border", alive ? "border-emerald-600 bg-emerald-500/60" : "border-dashed")} />)}</span>
          <span className="text-xs">{alive ? "sus bloques" : "bloques libres"}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={!free || !alive} onClick={() => free && setEntries([...entries, { name: free, soft: false }])}>Enlace duro</Button>
        <Button type="button" size="sm" className="cursor-pointer" disabled={entries.some(({ soft }) => soft) || !alive} onClick={() => setEntries([...entries, { name: "atajo", soft: true }])}>Enlace simbólico</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setEntries([FIRST])}>Empezar otra vez</Button>
      </div>
      <StepNotes
        index={!alive ? 3 : dangling ? 2 : count > 1 ? 1 : 0}
        steps={[
          { title: "Un nombre y un i-nodo", note: "El directorio solo guarda el nombre y el número de i-nodo. Todo lo demás está en el i-nodo. Dale otro nombre con un enlace duro." },
          { title: "El mismo fichero con varios nombres", note: "Ninguno es el original: todos llevan al i-nodo 42. Borra el que quieras y el fichero seguirá ahí." },
          { title: "El atajo se ha quedado colgando", note: "Un enlace simbólico guarda una ruta, no un número de i-nodo. El fichero sigue vivo con otro nombre, pero el atajo busca el que ya no está." },
          { title: "Contador a 0: ahora sí", note: "No queda ningún nombre que lleve al i-nodo, así que sus bloques pasan a estar libres. Los datos siguen escritos hasta que alguien los pise." },
        ]}
      />
    </AnimationFrame>
  )
}

const RAID_OPTIONS: { id: Raid; text: string }[] = [{ id: "0", text: "RAID 0" }, { id: "1", text: "RAID 1" }, { id: "5", text: "RAID 5" }]
const RAID_NOTES: Record<Raid, { title: string; note: string }[]> = {
  "0": [
    { title: "RAID 0: repartir", note: "Los bloques se turnan entre los discos y se leen tres a la vez. Es rápido y caben todos. Rompe un disco." },
    { title: "✗ Fichero perdido", note: "Falta un bloque de cada tres, y no hay copia de nada. Es menos seguro que un solo disco: basta con que falle uno cualquiera." },
    { title: "✗ Fichero perdido", note: "Con un disco roto ya se había perdido." },
  ],
  "1": [
    { title: "RAID 1: copiar", note: "Los dos discos guardan lo mismo. Se paga el doble de espacio. Rompe un disco." },
    { title: "✓ No se nota", note: "Todo está en el otro disco. Basta con cambiar el roto y copiar." },
    { title: "✗ Fichero perdido", note: "Han fallado los dos y no hay más copias." },
  ],
  "5": [
    { title: "RAID 5: repartir y guardar la paridad", note: "En cada franja, P es el XOR de los otros dos bloques. Solo cuesta el espacio de un disco. Rompe uno." },
    { title: "✓ Se reconstruye", note: "El bloque que falta es el XOR de los que quedan en su franja. Hay que leerlos todos, así que va más lento hasta cambiar el disco." },
    { title: "✗ Fichero perdido", note: "Falta más de un bloque por franja, y una sola paridad no da para tanto." },
  ],
}
const binary = (value: number) => value.toString(2).padStart(4, "0")
// Discos que se rompen y lo que se puede recuperar con cada RAID.
export function RaidFailure() {
  const [level, setLevel] = useState<Raid>("5")
  const [broken, setBroken] = useState<number[]>([])
  const rows = RAIDS[level]
  const disks = rows[0].length
  const result = recover(level, broken)
  const rebuilt = result.findIndex(({ state }) => state === "reconstruido")
  const lost = result.filter(({ state }) => state === "perdido").length
  const steps = RAID_OPTIONS.flatMap(({ id }) => RAID_NOTES[id])
  return (
    <AnimationFrame title="Rompe un disco">
      <Choices label="Nivel de RAID" options={RAID_OPTIONS} value={level} onChange={(value) => { setLevel(value); setBroken([]) }} />
      <div className="mx-auto grid h-72 max-w-md auto-cols-fr grid-flow-col gap-2 sm:gap-3">
        {Array.from({ length: disks }, (_, disk) => {
          const down = broken.includes(disk)
          return (
            <div key={disk} className={cn("flex min-w-0 flex-col gap-1 rounded-xl border-2 p-2 transition-colors", down ? "border-red-500 bg-red-500/10" : "border-foreground/40 bg-background")}>
              <div className="text-center text-sm font-medium">Disco {disk + 1}</div>
              {rows.map((row, i) => {
                const cell = row[disk]
                const parity = "parity" in cell
                return (
                  <div key={i} className={cn("flex h-8 items-center justify-between rounded border px-1.5 font-mono text-xs tabular-nums sm:px-2 sm:text-sm", down ? "border-dashed text-muted-foreground/40" : parity ? "border-violet-500 bg-violet-500/15" : "border-sky-600 bg-sky-500/15")}>
                    <span className="font-sans font-semibold">{parity ? "P" : cell.block + 1}</span>
                    <span>{down ? "????" : binary(cellValue(cell))}</span>
                  </div>
                )
              })}
              <Button type="button" size="sm" variant={down ? "default" : "outline"} className="mt-auto cursor-pointer" onClick={() => setBroken(down ? broken.filter((other) => other !== disk) : [...broken, disk])}>{down ? "Reparar" : "Romper"}</Button>
            </div>
          )
        })}
      </div>
      <div className="space-y-1 text-sm">
        <div>El fichero, bloque a bloque:</div>
        <div className="grid grid-cols-6 gap-1 text-center font-mono text-xs tabular-nums sm:text-sm" role="img" aria-label={`Bloques perdidos: ${lost}`}>
          {result.map(({ state }, block) => (
            <span key={block} className={cn("rounded border py-1", state === "bien" ? "border-emerald-500 bg-emerald-500/15" : state === "reconstruido" ? "border-orange-500 bg-orange-500/20" : "border-red-500 bg-red-500/15")}>{state === "perdido" ? "✗" : binary(DATA[block])}</span>
          ))}
        </div>
        <div className="h-5 text-muted-foreground">{rebuilt >= 0 && <>Bloque {rebuilt + 1}: <span className="font-mono">{result[rebuilt].from.map(binary).join(" ⊕ ")} = {binary(DATA[rebuilt])}</span></>}</div>
      </div>
      <StepNotes index={3 * RAID_OPTIONS.findIndex(({ id }) => id === level) + Math.min(broken.length, 2)} steps={steps} />
    </AnimationFrame>
  )
}
