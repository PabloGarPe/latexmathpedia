import assert from "node:assert/strict"
import test from "node:test"
import { amdahlSpeedup } from "../tools/programming/parallel-speedup.ts"
import { abs, app, key, reduce, v, type Term } from "../tools/lambda/lambda.ts"
import { bestThreads, CONSUMER, copyFrames, countCalls, downloads, factStep, fateOf, generatedBy, GENERATOR, loopFrames, masterRun, mergeParts, NUMBERS, pipeline, PIPE, split, threadTasks, threadTime, TIMES, unfoldFrames, WINDOW_TIME, withCopies, yieldFrames } from "./paradigms.ts"

// Las mismas ideas escritas con las clausuras y los generadores de JavaScript, que se portan como los de C#.
function crearContador() {
  let contador = 0
  return () => ++contador
}
function* naturales(max = Infinity) {
  let count = 1
  while (true) {
    yield count
    count++
    if (count > max) return
  }
}

test("los contadores hacen lo que las clausuras de verdad", () => {
  const calls = [0, 0, 1, 0, 1]
  const functions = [crearContador(), crearContador()]
  assert.deepEqual(countCalls(calls, 2, false), { boxes: [3, 2], outputs: calls.map((id) => functions[id]()) })
  assert.deepEqual(countCalls(calls, 2, false).outputs, [1, 2, 1, 3, 2]) // la salida de los apuntes
  const one = crearContador()
  assert.deepEqual(countCalls(calls, 2, true), { boxes: [5], outputs: calls.map(() => one()) })
})

test("el bucle: con la variable compartida todas se salen del array", () => {
  assert.deepEqual(loopFrames(false).at(-1)!.results, ["fuera", "fuera", "fuera"])
  assert.deepEqual(loopFrames(true).at(-1)!.results, [10, 20, 30])
  assert.equal(loopFrames(true).length, loopFrames(false).length)
  // `var` en JavaScript comparte la variable, como el `for` de C#; `const` hace la copia.
  const [shared, copied]: (() => number)[][] = [[], []]
  // eslint-disable-next-line no-var
  for (var i = 0; i < 3; i++) {
    const index = i
    shared.push(() => i)
    copied.push(() => index)
  }
  assert.deepEqual(shared.map((f) => f()), loopFrames(false).at(-1)!.boxes.concat([3, 3]))
  assert.deepEqual(copied.map((f) => f()), loopFrames(true).at(-1)!.boxes)
})

test("la tubería: mismo resultado, y la perezosa se para al tener tres", () => {
  const results = (lazy: boolean) => pipeline(lazy, false).filter((event) => event.stage === "take").map((event) => event.n * 2)
  assert.deepEqual(results(true), [4, 8, 12])
  assert.deepEqual(results(false), results(true))
  assert.equal(pipeline(false, false).length, 10 + 10 + 5 + 3)
  assert.equal(pipeline(true, false).length, 6 + 6 + 3 + 3)
  assert.deepEqual(pipeline(true, true), pipeline(true, false))
  assert.ok(pipeline(false, true).every((event) => event.stage === "fuente"))

  // El orden de las operaciones, contra una tubería de generadores de verdad.
  const log: string[] = []
  function* source() { for (const n of naturales()) { log.push(`fuente${n}`); yield n } }
  function* where() { for (const n of source()) { log.push(`where${n}`); if (n % 2 === 0) yield n } }
  function* select() { for (const n of where()) { log.push(`select${n}`); yield n } }
  let taken = 0
  for (const n of select()) { log.push(`take${n}`); if (++taken === PIPE.wanted) break }
  assert.deepEqual(pipeline(true, true).map(({ stage, n }) => `${stage}${n}`), log)
})

test("el generador se pausa en el yield y sigue detrás", () => {
  const frames = yieldFrames(3)
  assert.deepEqual(frames.at(-1)!.printed, [...naturales(3)])
  assert.equal(frames.length, 18)
  for (const { side, line } of frames) assert.ok((side === "generador" ? GENERATOR : CONSUMER)[line])
  frames.forEach((frame, i) => {
    if (frame.moment === "entrega") assert.match(GENERATOR[frame.line], /yield return/)
    if (frame.moment === "suma") assert.equal(frame.count, frames[i - 1].count! + 1)
    if (frame.moment === "imprime") assert.equal(frame.paused, 3)
  })
})

test("Skip y Take: los del ejemplo de los apuntes", () => {
  const taken = Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => fateOf(n, 10, 5) === "cogido")
  assert.deepEqual(taken, [10, 11, 12, 13, 14])
  assert.equal(generatedBy(10, 5), 14)
})

test("master-worker: reparte todo sin repetir, y sin Join falta algo", () => {
  assert.deepEqual(split(10, 4), [[0, 3], [3, 6], [6, 9], [9, 10]])
  for (const workers of [1, 2, 4, 5]) {
    assert.deepEqual(split(10, workers).flatMap(([from, to]) => NUMBERS.slice(from, to)), NUMBERS)
    const [waiting, hurried] = [masterRun(workers, true), masterRun(workers, false)]
    assert.equal(waiting.total, 55)
    assert.ok(waiting.threads.every((thread) => thread.end <= waiting.joined))
    assert.ok(hurried.total < 55, `${workers}: ${hurried.total}`)
    assert.ok(waiting.done <= TIMES.end)
  }
  assert.ok(masterRun(4, true).done < masterRun(2, true).done && masterRun(2, true).done < masterRun(1, true).done)
})

test("juntar: la suma y el máximo salen siempre; la media de medias, solo con trozos iguales", () => {
  for (const workers of [1, 2, 3, 4, 5]) {
    assert.equal(mergeParts("suma", workers).result, 55)
    assert.equal(mergeParts("maximo", workers).result, 10)
    assert.equal(mergeParts("sumaYCuenta", workers).result, 5.5)
    assert.equal(mergeParts("medias", workers).ok, [1, 2, 5].includes(workers))
    assert.equal(mergeParts("resta", workers).ok, workers === 1)
  }
  assert.equal(mergeParts("medias", 4).result, 6.25)
  assert.equal(mergeParts("resta", 2).expected, -53)
})

test("hilos y núcleos: lo mejor es un hilo por núcleo si hay mucho trabajo, y uno solo si hay poco", () => {
  for (const cores of [2, 4, 8]) {
    assert.equal(bestThreads(100, cores), cores)
    assert.equal(bestThreads(1, cores), 1)
    // Sin contar los costes, es la ley de Amdahl con todo repartible.
    assert.ok(Math.abs(100 / threadTime(100, cores, cores).work - amdahlSpeedup(1, cores)) < 1e-9)
  }
})

test("un hilo: bloqueado atiende al final; con await, al momento", () => {
  const clicks = [1.5, 2.6]
  const waits = (blocking: boolean) => threadTasks(clicks, blocking).filter((task) => task.kind === "pulsacion").map((task) => task.from - task.arrives)
  assert.ok(waits(false).every((wait) => wait < 1e-9))
  assert.ok(waits(true).every((wait) => wait > 1.5))
  for (const blocking of [true, false]) {
    const tasks = threadTasks([0.9, 1.5, 1.6, 4, 4.1], blocking)
    tasks.forEach((task, i) => {
      assert.ok(task.from >= task.arrives - 1e-9)
      if (i > 0) assert.ok(task.from >= tasks[i - 1].to - 1e-9)
    })
    assert.equal(tasks.filter((task) => task.kind === "muestra").length, 1)
  }
  const show = threadTasks([], false).find((task) => task.kind === "muestra")!
  assert.ok(Math.abs(show.from - (WINDOW_TIME.start + WINDOW_TIME.launch + WINDOW_TIME.download)) < 1e-9)
})

test("tres descargas: la suma, la mayor o la menor", () => {
  assert.equal(downloads([3, 5, 2], "seguidas").total, 10)
  assert.equal(downloads([3, 5, 2], "todas").total, 5)
  assert.equal(downloads([3, 5, 2], "primera").total, 2)
  assert.deepEqual(downloads([3, 5, 2], "seguidas").bars[2], { from: 8, to: 10 })
})

// El combinador Y con la `n =>` que hace falta en un lenguaje ansioso.
type Self = (x: Self) => (n: number) => number
const fix = (f: (g: (n: number) => number) => (n: number) => number) => ((x: Self) => f((n) => x(x)(n)))((x: Self) => f((n) => x(x)(n)))

test("factorial sin nombres: k copias llegan hasta k, y fix llega a todos", () => {
  const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))
  for (let n = 0; n <= 8; n++) {
    assert.equal(fix(factStep)(n), factorial(n))
    for (let k = 1; k <= 8; k++) {
      assert.equal(withCopies(k, n), n <= k ? factorial(n) : null)
      // Lo mismo con las copias de verdad y un hueco que se queja.
      let f = (_: number): number => { throw new Error("hueco") }
      for (let i = 0; i < k; i++) f = factStep(f)
      if (n <= k) assert.equal(f(n), factorial(n))
      else assert.throws(() => f(n))
    }
  }
})

test("copiarse a sí misma: lo que hace la reducción β de la herramienta", () => {
  const omega = abs("x", app(v("x"), v("x")))
  assert.equal(reduce(app(omega, omega), "normal", 5).status, "loop")
  const half = abs("x", app(v("f"), app(v("x"), v("x"))))
  const pair = app(half, half)
  const wrap = (term: Term, times: number): Term => (times === 0 ? term : app(v("f"), wrap(term, times - 1)))
  const { steps } = reduce(pair, "normal", 4)
  steps.forEach((step, i) => assert.equal(key(step.term), key(wrap(pair, i))))
  assert.equal(copyFrames(4).filter((frame) => !frame.copying).at(-1)!.turns, steps.length - 1)
})

test("fix fact 5: baja hasta el 1 y vuelve con 120", () => {
  const frames = unfoldFrames(5)
  assert.equal(frames.length, 10)
  assert.deepEqual(frames.at(-1)!.rows.map((row) => row.value), [120, 24, 6, 2, 1])
  assert.deepEqual(unfoldFrames(0).at(-1)!.rows, [{ n: 0, value: 1 }])
  assert.equal(unfoldFrames(1).length, 2)
})
