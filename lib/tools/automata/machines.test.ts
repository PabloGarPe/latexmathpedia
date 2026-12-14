// Pruebas del autómata con pila y de la máquina de Turing, contra lenguajes definidos con funciones de JavaScript.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { parsePda, simulatePda, type AcceptMode, type Pda } from "./pda.ts"
import { parseTm, simulateTm, tapeContent, type Tm } from "./turing.ts"

function pda(text: string, start: string, accepting: string, bottom = "Z"): Pda {
  const result = parsePda(text, start, accepting, bottom)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
function tm(text: string, start: string, accepting: string): Tm {
  const result = parseTm(text, start, accepting)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
function words(alphabet: string[], maxLength: number): string[] {
  let level = [""]
  const all = [""]
  for (let length = 1; length <= maxLength; length++) {
    level = level.flatMap((word) => alphabet.map((symbol) => word + symbol))
    all.push(...level)
  }
  return all
}

// aⁿbⁿ (n ≥ 0), por estado final.
const ANBN = pda(
  ["q0, a, Z -> q0, AZ", "q0, a, A -> q0, AA", "q0, b, A -> q1, ε", "q1, b, A -> q1, ε", "q0, ε, Z -> q2, Z", "q1, ε, Z -> q2, Z"].join("\n"),
  "q0",
  "q2",
)
// Palíndromos de longitud par w wᴿ sobre {a, b}, por pila vacía (no determinista: hay que adivinar el centro).
const PALINDROMES = pda(
  ["q0, a, Z -> q0, AZ", "q0, b, Z -> q0, BZ", "q0, a, A -> q0, AA", "q0, a, B -> q0, AB", "q0, b, A -> q0, BA", "q0, b, B -> q0, BB", "q0, ε, Z -> q1, Z", "q0, ε, A -> q1, A", "q0, ε, B -> q1, B", "q1, a, A -> q1, ε", "q1, b, B -> q1, ε", "q1, ε, Z -> q2, ε"].join("\n"),
  "q0",
  "",
)

suite("autómata con pila", () => {
  test("lectura: formato y errores", () => {
    const result = parsePda("q0, a, Z -> q0, AZ ; q1, ε", "q0", "q1", "Z")
    assert.ok(result.ok)
    assert.equal(result.value.transitions.length, 2)
    assert.equal(result.value.deterministic, false)
    for (const text of ["", "q0, a -> q1, A", "q0, ab, Z -> q1, A", "q0, a, Z -> q1", "q0 a Z -> q1, A"]) {
      assert.equal(parsePda(text, "q0", "q1", "Z").ok, false, text)
    }
    assert.equal(parsePda("q0, a, Z -> q0, AZ", "q0", "q0", "ZZ").ok, false)
  })
  test("aⁿbⁿ: acepta por estado final exactamente esas palabras", () => {
    for (const word of words(["a", "b"], 10)) {
      const expected = /^(a*)(b*)$/.test(word) && word.split("a").length - 1 === word.split("b").length - 1
      assert.equal(simulatePda(ANBN, word, "final").status === "accepted", expected, `«${word}»`)
    }
  })
  test("determinismo: una ε que compite con una lectura no es determinista", () => {
    assert.equal(ANBN.deterministic, false)
    assert.equal(pda("q0, a, Z -> q0, AZ\nq0, a, A -> q0, AA\nq0, b, A -> q1, ε\nq1, b, A -> q1, ε\nq1, c, Z -> q2, Z", "q0", "q2").deterministic, true)
  })
  test("el cómputo que acepta enseña la pila en cada paso", () => {
    const run = simulatePda(ANBN, "aabb", "final")
    assert.equal(run.status, "accepted")
    assert.deepEqual(
      run.path.map((step) => `${step.config.state}|${step.config.rest}|${step.config.stack}`),
      ["q0|aabb|Z", "q0|abb|AZ", "q0|bb|AAZ", "q1|b|AZ", "q1||Z", "q2||Z"],
    )
    assert.equal(run.path[0].via, null)
  })
  test("palíndromos pares por pila vacía (no determinista)", () => {
    assert.equal(PALINDROMES.deterministic, false)
    for (const word of words(["a", "b"], 10)) {
      const expected = word.length % 2 === 0 && word === [...word].reverse().join("")
      assert.equal(simulatePda(PALINDROMES, word, "empty").status === "accepted", expected, `«${word}»`)
    }
  })
  test("el modo de aceptación importa", () => {
    // aⁿbⁿ con pila vacía en vez de estado final: q2 no vacía la pila.
    assert.equal(simulatePda(ANBN, "ab", "final").status, "accepted")
    assert.equal(simulatePda(ANBN, "ab", "empty" satisfies AcceptMode).status, "rejected")
  })
  test("un ciclo ε que apila sin parar se corta, no se cuelga", () => {
    const loop = pda("q0, ε, Z -> q0, AZ\nq0, ε, A -> q0, AA", "q0", "q1")
    const run = simulatePda(loop, "a", "final")
    assert.notEqual(run.status, "accepted")
  })
})

// 0ⁿ1ⁿ (n ≥ 0) marcando con X las ceros y con Y los unos.
const ZEROS_ONES = tm(
  ["q0, 0 -> q1, X, R", "q0, Y -> q3, Y, R", "q0, _ -> q4, _, R", "q1, 0 -> q1, 0, R", "q1, Y -> q1, Y, R", "q1, 1 -> q2, Y, L", "q2, 0 -> q2, 0, L", "q2, Y -> q2, Y, L", "q2, X -> q0, X, R", "q3, Y -> q3, Y, R", "q3, _ -> q4, _, R"].join("\n"),
  "q0",
  "q4",
)
// Suma 1 a un número binario.
const INCREMENT = tm(
  ["q0, 0 -> q0, 0, R", "q0, 1 -> q0, 1, R", "q0, _ -> q1, _, L", "q1, 1 -> q1, 0, L", "q1, 0 -> q2, 1, S", "q1, _ -> q2, 1, S"].join("\n"),
  "q0",
  "q2",
)

suite("máquina de Turing", () => {
  test("lectura: formato y errores", () => {
    assert.equal(parseTm("q0, 0 -> q1, X, R\nq0, 0 -> q2, Y, L", "q0", "q1").ok, false)
    for (const text of ["", "q0, 0 -> q1, X", "q0, 0 -> q1, X, Q", "q0 -> q1, X, R", "q0, 00 -> q1, X, R"]) assert.equal(parseTm(text, "q0", "q1").ok, false, text)
    const spanish = parseTm("q0, 0 -> q1, 1, D\nq1, 1 -> q0, 0, I", "q0", "q1")
    assert.ok(spanish.ok)
    assert.deepEqual(
      spanish.value.transitions.map((t) => t.move),
      ["R", "L"],
    )
  })
  test("0ⁿ1ⁿ: acepta exactamente esas palabras", () => {
    for (const word of words(["0", "1"], 10)) {
      const n = word.length / 2
      const expected = word.length % 2 === 0 && word === "0".repeat(n) + "1".repeat(n)
      assert.equal(simulateTm(ZEROS_ONES, word).status === "accepted", expected, `«${word}»`)
    }
  })
  test("la traza empieza en la entrada y cada paso aplica una transición", () => {
    const run = simulateTm(ZEROS_ONES, "01")
    assert.equal(run.status, "accepted")
    assert.deepEqual(run.steps[0].config, { state: "q0", tape: ["0", "1"], head: 0 })
    assert.equal(run.steps[0].via, null)
    assert.ok(run.steps.slice(1).every((step) => step.via != null))
    assert.equal(run.steps.at(-1)!.config.state, "q4")
    // q0 marca el 0 (X), q1 marca el 1 (Y) y vuelve, q0 salta a la X y ve la Y, q3 llega al blanco y q4 acepta:
    // 5 transiciones, 6 configuraciones.
    assert.equal(run.steps.length, 6)
  })
  test("el número de pasos del ejemplo de la herramienta (0011: 13 pasos; 001, 7; 0101, 4)", () => {
    assert.equal(simulateTm(ZEROS_ONES, "0011").steps.length - 1, 13)
    assert.equal(simulateTm(ZEROS_ONES, "001").steps.length - 1, 7)
    assert.equal(simulateTm(ZEROS_ONES, "0101").steps.length - 1, 4)
  })
  test("incremento binario: la cinta final es el resultado", () => {
    const cases: [string, string][] = [
      ["0", "1"],
      ["1", "10"],
      ["1011", "1100"],
      ["111", "1000"],
      ["1001", "1010"],
      ["", "1"],
    ]
    for (const [input, output] of cases) {
      const run = simulateTm(INCREMENT, input)
      assert.equal(run.status, "accepted", input)
      assert.equal(tapeContent(run.steps.at(-1)!.config, "_"), output, `${input} + 1`)
    }
  })
  test("el resultado coincide con la suma de JavaScript en 0..64", () => {
    for (let n = 0; n <= 64; n++) {
      const run = simulateTm(INCREMENT, n.toString(2))
      assert.equal(parseInt(tapeContent(run.steps.at(-1)!.config, "_"), 2), n + 1)
    }
  })
  test("límite de pasos en una máquina que no para", () => {
    const forever = tm("q0, _ -> q0, _, R", "q0", "q1")
    const run = simulateTm(forever, "", 50)
    assert.equal(run.status, "limit")
    assert.equal(run.steps.length, 51)
  })
  test("sin transición aplicable en un estado que no acepta: rechaza", () => {
    assert.equal(simulateTm(ZEROS_ONES, "10").status, "rejected")
  })
  test("la cinta crece por la izquierda", () => {
    const left = tm("q0, a -> q0, a, L\nq0, _ -> q1, b, S", "q0", "q1")
    const run = simulateTm(left, "a")
    assert.equal(run.status, "accepted")
    assert.equal(tapeContent(run.steps.at(-1)!.config, "_"), "ba")
  })
})
