"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { bitsOf, clashes, duration, GUESS, hex, multiplySteps, open, PASSWORDS, PER_SECOND, PLAIN, printOf, RSA, SECRET, shut, SLOTS, SPEEDS, splitSteps, typeOn, USERS } from "@/lib/animations/locks"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, pathOf, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const padlock = (x: number, y: number, locked: boolean, className: string) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={locked ? "M-8 -4v-7a8 8 0 0 1 16 0v7" : "M-8 -4v-9a8 8 0 0 1 16 0v2"} fill="none" strokeWidth={3} className={className} />
    <rect x={-13} y={-4} width={26} height={20} rx={4} className={cn("stroke-none", className.replaceAll("stroke-", "fill-"))} />
  </g>
)
// Ana reparte el candado, Bruno lo cierra y solo Ana lo abre.
export function OpenPadlock() {
  const [message, setMessage] = useState(65)
  const [step, setStep] = useState(0)
  const closed = shut(message)
  const place = [0.12, 0.88, 0.88, 0.5, 0.12][step]
  const rows = [
    { who: "Ana", text: "Hace su candado con dos primos", made: step >= 0 ? `${RSA.N} y ${RSA.e}` : "" },
    { who: "Bruno", text: "Lo cierra con su mensaje dentro", made: step >= 2 ? `${message}^${RSA.e} → ${closed}` : "" },
    { who: "Quien escucha", text: "Ha visto pasar todo esto", made: step >= 3 ? `${RSA.N}, ${RSA.e} y ${closed}` : step >= 1 ? `${RSA.N} y ${RSA.e}` : "" },
    { who: "Ana", text: "Abre con su llave", made: step >= 4 ? `${closed}^${RSA.d} → ${open(closed)}` : "" },
  ]
  return (
    <AnimationFrame title="El candado abierto viaja">
      <Plot x={[0, 1]} y={[0, 1]} ratio={0.26} min={110} max={130} axes={false} label={step < 2 ? "El candado abierto va de Ana a Bruno" : "El candado cerrado vuelve a Ana"}>
        {(scale) => (
          <>
            <line x1={scale.px(0.12)} x2={scale.px(0.88)} y1={scale.py(0.42)} y2={scale.py(0.42)} strokeDasharray="4 5" className="stroke-foreground/40" />
            <text x={scale.px(0.12)} y={scale.py(0.08)} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">Ana</text>
            <text x={scale.px(0.88)} y={scale.py(0.08)} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">Bruno</text>
            <text x={scale.px(0.5)} y={scale.py(0.08)} textAnchor="middle" fontSize={13} className="fill-muted-foreground">quien escucha</text>
            <g className="transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `translate(${scale.px(place).toFixed(1)}px, ${scale.py(0.55).toFixed(1)}px)` }}>{padlock(0, 0, step === 2 || step === 3, step === 2 || step === 3 ? "stroke-orange-500" : "stroke-emerald-600 dark:stroke-emerald-400")}</g>
          </>
        )}
      </Plot>
      <div className="grid gap-1.5 text-sm">
        {rows.map(({ who, text, made }, i) => (
          <div key={i} className={cn("grid items-center gap-x-3 rounded-md border px-3 py-1.5 sm:grid-cols-[1fr_auto]", i === 2 && "border-dashed")}>
            <span><strong>{who}.</strong> {text}</span>
            <span className="h-5 font-mono tabular-nums">{made}</span>
          </div>
        ))}
      </div>
      <Slider label={<>Mensaje de Bruno: <strong>{message}</strong></>} value={message} range={[2, 999]} step={1} onChange={(next) => { setMessage(next); setStep(0) }} />
      <Stepper count={5} index={step} onChange={setStep} label="Paso" />
      <StepNotes
        index={step}
        steps={[
          { title: "Un candado, y una llave que no sale de casa", note: `El candado son dos números que puede ver cualquiera: ${RSA.N}, que es ${RSA.p} × ${RSA.q}, y ${RSA.e}.` },
          { title: "Ana lo manda abierto", note: "Quien escucha también se lo queda. Le da igual: un candado abierto no abre nada." },
          { title: "Bruno lo cierra", note: `Multiplica su mensaje por sí mismo ${RSA.e} veces y se queda con el resto de dividir entre ${RSA.N}. Ya no lo puede abrir ni él.` },
          { title: "Vuelve cerrado", note: "Por el camino solo va el número cerrado. Deshacer el resto sin la llave no es como sacar una raíz: hay que probar." },
          { title: "✓ Ana lo abre", note: `La misma cuenta con su llave, ${RSA.d}. Ese número solo se puede calcular sabiendo que ${RSA.N} es ${RSA.p} × ${RSA.q}.` },
        ]}
      />
    </AnimationFrame>
  )
}

// Multiplicar dos primos frente a separarlos.
export function SplitIsHard() {
  const [digits, setDigits] = useState(8)
  const [together, apart] = [multiplySteps(digits), splitSteps(digits)]
  const bar = (steps: number) => `${Math.max((100 * Math.log10(steps)) / 30, 1)}%`
  return (
    <AnimationFrame title="Juntar es fácil; separar, no">
      <Slider label={<>Dos primos de <strong>{digits}</strong> cifras</>} value={digits} range={[2, 30]} step={1} onChange={setDigits} />
      <div className="grid gap-3 text-sm">
        {[{ name: "Multiplicarlos", steps: together, tone: "bg-emerald-500/70" }, { name: "Separarlos", steps: apart, tone: "bg-red-500/70" }].map(({ name, steps, tone }) => (
          <div key={name} className="space-y-1">
            <div className="flex justify-between gap-2"><span>{name}</span><strong>{duration(steps / PER_SECOND)}</strong></div>
            <div className="h-6 rounded-md bg-muted"><span className={cn("block h-full rounded-md", tone)} style={{ width: bar(steps) }} /></div>
          </div>
        ))}
      </div>
      <StepNotes
        index={digits < 12 ? 0 : digits < 20 ? 1 : 2}
        steps={[
          { title: "Con números pequeños no se nota", note: "A mil millones de pruebas por segundo cae enseguida. En la barra, cada trozo igual de largo es diez veces más trabajo." },
          { title: "Cada cifra de más multiplica por diez", note: "Para multiplicar, en cambio, una cifra más es una fila más, como en el colegio." },
          { title: "✓ Y las claves de verdad tienen trescientas cifras por primo", note: "Hay métodos mucho mejores que ir probando, pero tampoco llegan. El récord está en un producto de 250 cifras y costó unos 2700 años de ordenador." },
        ]}
      />
    </AnimationFrame>
  )
}

const ORDERS = [340, 341, 940]
// Al revés: firma quien tiene la llave, y lo comprueba cualquiera.
export function SignedOrder() {
  const [amount, setAmount] = useState(ORDERS[0])
  const signature = open(ORDERS[0])
  const back = shut(signature)
  const good = back === amount
  return (
    <AnimationFrame title="El candado al revés: una firma">
      <Choices label="Mensaje que llega" options={ORDERS.map((value, i) => ({ value, text: i ? `Alguien lo cambia a ${value}` : `Tal como lo firmó Ana: ${value}` }))} value={amount} onChange={setAmount} />
      <div className="grid gap-2 text-sm sm:grid-cols-3">
        {[{ title: "Llega el mensaje", value: `Págale ${amount} €`, note: "lo ve cualquiera" }, { title: "Y la firma de Ana", value: String(signature), note: `${ORDERS[0]} pasado por su llave` }, { title: "Se comprueba", value: `${signature}^${RSA.e} → ${back}`, note: "con el candado, que es público" }].map(({ title, value, note }) => (
          <div key={title} className="rounded-lg border p-3 text-center">
            <div className="text-xs text-muted-foreground">{title}</div>
            <div className="font-mono text-base font-semibold tabular-nums">{value}</div>
            <div className="text-xs text-muted-foreground">{note}</div>
          </div>
        ))}
      </div>
      <Stats items={[{ label: "Lo que dice la firma", value: back }, { label: "Lo que dice el mensaje", value: amount, className: good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={good ? 0 : 1}
        steps={[
          { title: "✓ Coinciden: lo ha firmado Ana", note: "Para conseguir un número que al pasarlo por el candado dé 340 hacía falta la llave. Y la llave solo la tiene Ana." },
          { title: "✗ No coinciden: alguien ha tocado el mensaje", note: "Quien lo ha cambiado no puede hacer la firma nueva. En la práctica se firma una huella del mensaje, no el mensaje entero." },
        ]}
      />
    </AnimationFrame>
  )
}

const SIDE = 32
// Dos textos casi iguales y sus huellas, bit a bit.
export function TwoPrints() {
  const [texts, setTexts] = useState(["gatito", "gatita"])
  const prints = texts.map(printOf)
  const [a, b] = prints.map(bitsOf)
  const changed = a.filter((bit, i) => bit !== b[i]).length
  const same = texts[0] === texts[1]
  return (
    <AnimationFrame title="Cambia una letra">
      <div className="grid gap-3 sm:grid-cols-2">
        {texts.map((text, i) => (
          <label key={i} className="grid min-w-0 gap-1 text-sm">
            <span>{i ? "Y este otro" : "Un texto cualquiera"}</span>
            <input value={text} maxLength={60} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(event) => setTexts(texts.map((one, k) => (k === i ? event.target.value : one)))} className="w-full min-w-0 rounded-md border bg-background px-3 py-2 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <span className="font-mono text-[11px] leading-4 break-all text-muted-foreground">{hex(prints[i])}</span>
          </label>
        ))}
      </div>
      <div className="mx-auto grid max-w-lg gap-px" style={{ gridTemplateColumns: `repeat(${SIDE}, minmax(0, 1fr))` }} role="img" aria-label={`Han cambiado ${changed} de 256 casillas`}>
        {a.map((bit, i) => <span key={i} className={cn("aspect-square rounded-[2px]", bit !== b[i] ? "bg-orange-500" : bit ? "bg-foreground/35" : "bg-muted")} />)}
      </div>
      <Stats items={[{ label: "Ceros y unos que cambian, de 256", value: changed, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={same ? 1 : 0}
        steps={[
          { title: "Cambia más o menos la mitad", note: "Da igual que toques una letra o el texto entero: la huella nueva no se parece a la de antes, así que no dice si te has acercado. No pongas aquí tu contraseña, aunque nada de esto sale de tu navegador." },
          { title: "✓ El mismo texto da siempre la misma huella", note: "Por eso sirve para comprobar: se guarda la huella y, cuando vuelves a escribir, se comparan las dos." },
        ]}
      />
    </AnimationFrame>
  )
}

// La tabla que se roba, con y sin sal.
export function SaltedTable() {
  const [salted, setSalted] = useState(0)
  const rows = USERS.map(({ name, password, salt }) => ({ name, password, salt, print: hex(printOf(salted ? salt + password : password)).slice(0, 12) }))
  const repeated = (print: string) => rows.filter((row) => row.print === print).length > 1
  const groups = new Set(rows.map(({ print }) => print)).size
  return (
    <AnimationFrame title="Lo que se lleva quien roba la lista">
      <Choices label="Cómo se guarda" options={[{ value: 0, text: "Solo la huella" }, { value: 1, text: "Con sal" }]} value={salted} onChange={setSalted} />
      <div className="grid gap-1.5 text-sm">
        {rows.map(({ name, salt, print }) => (
          <div key={name} className={cn("grid grid-cols-[3.5rem_3rem_1fr] items-center gap-2 rounded-md border px-3 py-2", repeated(print) ? "border-orange-500 bg-orange-500/15" : "border-border")}>
            <span className="font-medium">{name}</span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400">{salted ? salt : ""}</span>
            <span className="truncate font-mono">{print}…</span>
          </div>
        ))}
      </div>
      <Stats items={[{ label: "Huellas distintas", value: `${groups} de ${rows.length}` }, { label: "Adivinando una caen", value: salted ? "1" : "3", className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={salted}
        steps={[
          { title: "Tres personas tienen la misma contraseña, y se ve", note: "Quien roba la lista no sabe cuál es, pero sabe que con acertar una entra en tres. Y puede traer ya calculadas las huellas de las más usadas." },
          { title: "✓ Con sal, cada una es distinta", note: "La sal son unas letras al azar que se pegan delante antes de sacar la huella. Se guarda al lado y no es secreta: solo obliga a atacar a cada persona por separado." },
        ]}
      />
    </AnimationFrame>
  )
}

const MOST_TRIES = Math.log10(94 ** 12)
// Cuánto aguanta cada tipo de contraseña si roban la lista.
export function CrackTime() {
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("rapida")
  return (
    <AnimationFrame title="¿Cuánto aguanta?">
      <Choices label="Tipo de huella" options={[{ id: "rapida", text: "Huella rápida" }, { id: "lenta", text: "Huella lenta" }]} value={speed} onChange={(next) => setSpeed(next as keyof typeof SPEEDS)} />
      <div className="grid gap-2.5 text-sm">
        {PASSWORDS.map(({ text, kind, tries }) => {
          const seconds = tries / SPEEDS[speed]
          return (
            <div key={text} className="space-y-1">
              <div className="flex flex-wrap justify-between gap-x-3"><span className="font-mono font-medium">{text}</span><span className="text-muted-foreground">{kind}</span></div>
              <div className="relative h-7 overflow-hidden rounded-md bg-muted">
                <span className={cn("absolute inset-y-0 left-0", seconds < 86400 * 30 ? "bg-red-500/50" : seconds < 3.156e9 ? "bg-amber-400/60" : "bg-emerald-500/50")} style={{ width: `${(100 * Math.log10(tries)) / MOST_TRIES}%` }} />
                <span className="absolute inset-0 px-2 leading-7 font-medium">{seconds < 0.001 ? "al instante" : duration(seconds)}</span>
              </div>
            </div>
          )
        })}
      </div>
      <StepNotes
        index={speed === "rapida" ? 0 : 1}
        steps={[
          { title: "Diez mil millones de pruebas por segundo", note: "Es lo que puede hacer una buena tarjeta gráfica con una huella normal, que está pensada para ser rápida. No prueba al azar: empieza por las más usadas y por palabras con una mayúscula y un 1 al final." },
          { title: "✓ Diez mil por segundo", note: "Las huellas para contraseñas (bcrypt, scrypt, Argon2) se hacen lentas a propósito. A ti te cuesta un instante al entrar; a quien prueba millones, un millón de veces más." },
        ]}
      />
    </AnimationFrame>
  )
}

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]
const KEYS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]
const STAGES = ["Cables", "III", "II", "I", "Espejo"]
const MOST = 16
// Pulsar una tecla y seguir la corriente hasta la bombilla.
export function EnigmaLamp() {
  const [text, setText] = useState("A")
  const steps = typeOn(text)
  const last = steps[steps.length - 1]
  const place = (letter: string) => -ALPHABET.indexOf(letter)
  // De la tecla al espejo y vuelta: la salida de cada pieza en su columna.
  const bounce = last ? { x: 4.7, y: (place(last.path[3]) + place(last.path[4])) / 2 } : { x: 0, y: 0 }
  const go = last ? [{ x: 0, y: place(last.input) }, ...last.path.slice(0, 4).map((letter, i) => ({ x: i + 1, y: place(letter) })), bounce] : []
  const back = last ? [bounce, ...last.path.slice(4).map((letter, i) => ({ x: 4 - i, y: place(letter) }))] : []
  return (
    <AnimationFrame title="Pulsa una tecla y sigue la corriente">
      <Plot x={[-0.35, 5.25]} y={[-26.2, 2.6]} ratio={0.72} min={300} max={360} axes={false} label={last ? `La ${last.input} se convierte en ${last.output}` : "Enigma en reposo"}>
        {(scale) => (
          <>
            {STAGES.map((name, i) => (
              <g key={name}>
                <rect x={scale.px(i + 0.12)} width={scale.px(0.76) - scale.px(0)} y={scale.py(0.9)} height={scale.py(-25.9) - scale.py(0.9)} rx={6} className={cn("stroke-border", i % 4 ? "fill-foreground/10" : "fill-foreground/5")} />
                <text x={scale.px(i + 0.5)} y={scale.py(1.4)} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{name}{last && i > 0 && i < 4 ? ` · ${last.window[3 - i]}` : ""}</text>
              </g>
            ))}
            {ALPHABET.map((letter) => <text key={letter} x={scale.px(0) - 11} y={scale.py(place(letter)) + 4} textAnchor="middle" fontSize={11} className={cn(letter === last?.input ? "fill-orange-700 font-bold dark:fill-orange-400" : letter === last?.output ? "fill-blue-700 font-bold dark:fill-blue-400" : "fill-muted-foreground")}>{letter}</text>)}
            {last && <path d={pathOf(go, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />}
            {last && <path d={pathOf(back, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-blue-600 dark:stroke-blue-400" />}
            {last && <circle cx={scale.px(0)} cy={scale.py(place(last.input))} r={4.5} className="fill-orange-500" />}
            {last && <circle cx={scale.px(0)} cy={scale.py(place(last.output))} r={4.5} className="fill-blue-600 dark:fill-blue-400" />}
          </>
        )}
      </Plot>
      <div className="grid gap-1">
        {KEYS.map((row) => <div key={row} className="flex justify-center gap-1">{[...row].map((letter) => <button key={letter} type="button" aria-label={`Tecla ${letter}`} onClick={() => setText((text.length >= MOST ? "" : text) + letter)} className={cn("h-9 max-w-9 min-w-0 flex-1 cursor-pointer rounded-md border text-sm font-medium outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring", letter === last?.output && "border-blue-600 bg-blue-500/25 dark:border-blue-400", letter === last?.input && "border-orange-500 bg-orange-500/25")}>{letter}</button>)}</div>)}
      </div>
      <div className="grid gap-1 rounded-md border p-2 font-mono text-sm tracking-widest">
        <span className="h-5 text-orange-700 dark:text-orange-400">{text}</span>
        <span className="h-5 text-blue-700 dark:text-blue-400">{steps.map(({ output }) => output).join("")}</span>
      </div>
      <StepNotes
        index={text.length < 2 ? 0 : 1}
        steps={[
          { title: "Entra por la naranja y sale por la azul", note: "La corriente cruza los cables y tres ruedas, rebota en un espejo y vuelve por otro camino. Pulsa la misma tecla varias veces." },
          { title: "Con cada tecla gira una rueda", note: "Por eso la misma letra sale distinta cada vez. Fíjate en una cosa: nunca sale ella misma, porque el espejo no puede devolver la corriente por donde ha venido." },
        ]}
      />
    </AnimationFrame>
  )
}

const RIGHT = PLAIN.indexOf(GUESS)
// Deslizar una palabra sospechada: donde coincide una letra, no puede ser.
export function SlideTheGuess() {
  const [at, setAt] = useState(2)
  const [seen, setSeen] = useState<number[]>([2])
  const hits = clashes(at)
  const move = (next: number) => { setAt(next); setSeen((list) => (list.includes(next) ? list : [...list, next])) }
  const out = seen.filter((one) => clashes(one).length).length
  return (
    <AnimationFrame title="¿Dónde pone PARTE DEL TIEMPO?">
      <div className="overflow-hidden rounded-md border p-2">
        <svg viewBox={`0 0 ${SECRET.length * 16} 58`} className="block w-full" role="img" aria-label={hits.length ? `En el sitio ${at + 1} coinciden ${hits.length} letras: imposible` : `En el sitio ${at + 1} no coincide ninguna letra: posible`}>
          {[...SECRET].map((letter, i) => <text key={i} x={i * 16 + 8} y={20} textAnchor="middle" fontSize={14} className="fill-foreground font-mono">{letter}</text>)}
          {[...GUESS].map((letter, i) => (
            <g key={i}>
              {hits.includes(i) && <rect x={(at + i) * 16 + 0.5} y={4} width={15} height={48} rx={3} className="fill-red-500/40" />}
              <text x={(at + i) * 16 + 8} y={46} textAnchor="middle" fontSize={14} className={cn("font-mono font-bold", hits.length ? "fill-red-700 dark:fill-red-400" : "fill-emerald-700 dark:fill-emerald-400")}>{letter}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex gap-0.5" aria-hidden="true">{Array.from({ length: SLOTS }, (_, i) => <span key={i} className={cn("h-3 flex-1 rounded-sm", !seen.includes(i) ? "bg-muted" : clashes(i).length ? "bg-red-500/60" : "bg-emerald-500/70", i === at && "outline-2 outline-foreground")} />)}</div>
      <Slider label={<>Sitio <strong>{at + 1}</strong> de {SLOTS}</>} value={at} range={[0, SLOTS - 1]} step={1} onChange={move} />
      <Stats items={[{ label: "Letras que coinciden", value: hits.length, className: hits.length ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }, { label: "Sitios tachados", value: `${out} de ${seen.length} probados` }]} />
      <StepNotes
        index={hits.length ? 0 : at === RIGHT ? 2 : 1}
        steps={[
          { title: "✗ Aquí no puede ser", note: "Hay una letra que saldría convertida en ella misma, y Enigma nunca hace eso. Sitio tachado, sin saber nada de las ruedas." },
          { title: "Aquí podría ser", note: "No choca nada. Sigue probando: con palabras más largas quedan menos sitios." },
          { title: "✓ Este es el bueno", note: "Quien ataca aún no lo sabe, pero ya solo le quedan 14 candidatos de 26. Con cada uno, una máquina prueba qué posición de las ruedas lo explica." },
        ]}
      />
    </AnimationFrame>
  )
}
