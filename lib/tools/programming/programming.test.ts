import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { analyzeCatches, checkAssignment, checkCast, isChecked, isSubtype, parseHierarchy, parseMethods, resolveCall, STANDARD_EXCEPTIONS } from "./java-types.ts"
import { interleavings } from "./threads.ts"

const hier = (text: string) => {
  const r = parseHierarchy(text)
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}
const ZOO = "Animal\ninterface Mascota\nPerro extends Animal\nPastor extends Perro implements Mascota\nGato extends Animal"

suite("tipos", () => {
  test("subtipos", () => {
    const h = hier("interface Mascota\nAnimal\nPerro extends Animal implements Mascota\nPastor extends Perro")
    assert.equal(isSubtype(h, "Pastor", "Mascota"), true)
    assert.equal(isSubtype(h, "Animal", "Perro"), false)
    assert.equal(isSubtype(h, "Animal", "Object"), true)
  })
  test("errores de jerarquía", () => {
    assert.equal(parseHierarchy("A extends B").ok, false)
    assert.equal(parseHierarchy("A\nB\nC extends A, B").ok, false)
    assert.equal(parseHierarchy("A\ninterface I\nB extends I").ok, false)
    assert.equal(parseHierarchy("A extends B\nB extends A").ok, false)
  })
  test("casts", () => {
    const h = hier("Animal\nPerro extends Animal\nGato extends Animal\ninterface Mascota\nPastor extends Perro implements Mascota")
    assert.deepEqual([checkCast(h, "Animal", "Perro", "Perro").compiles, checkCast(h, "Animal", "Perro", "Perro").runtimeOk], [true, true])
    assert.equal(checkCast(h, "Animal", "Perro", "Gato").runtimeOk, false)
    assert.equal(checkCast(h, "Perro", "Gato", "Perro").compiles, false)
    assert.equal(checkCast(h, "Perro", "Animal", "Perro").kind, "ascendente")
    assert.equal(checkCast(h, "Animal", "Mascota", "Pastor").runtimeOk, true)
    assert.equal(checkCast(h, "Animal", "Mascota", "Gato").runtimeOk, false)
  })
  test("asignaciones", () => {
    const h = hier(ZOO)
    assert.equal(checkAssignment(h, "Animal", "Perro").ok, true)
    assert.equal(checkAssignment(h, "Perro", "Animal").ok, false)
  })
  test("excepciones", () => {
    const h = hier(STANDARD_EXCEPTIONS)
    const a = analyzeCatches(h, "NumberFormatException", ["IllegalArgumentException", "Exception"])
    assert.equal(a.handledBy, 0)
    assert.equal(analyzeCatches(h, "IOException", ["Exception", "IOException"]).unreachable[0].shadowedBy, 0)
    assert.equal(analyzeCatches(h, "Error", ["Exception"]).handledBy, null)
    assert.equal(isChecked(h, "FileNotFoundException"), true)
    assert.equal(isChecked(h, "NullPointerException"), false)
  })
})

suite("enlace dinámico", () => {
  const h = hier(ZOO)
  const ms = parseMethods("Animal: hablar(), come(Animal)\nPerro: hablar(), come(Perro)\nGato: hablar()", h)
  assert.ok(ms.ok)
  const methods = ms.ok ? ms.value : []
  test("redefinición: gana el tipo dinámico", () => {
    const r = resolveCall(h, methods, "Animal", "Perro", "hablar", [])
    assert.equal(r.runtime?.owner, "Perro")
    assert.equal(resolveCall(h, methods, "Animal", "Pastor", "hablar", []).runtime?.owner, "Perro")
  })
  test("sobrecarga: gana el tipo estático del argumento", () => {
    // p.come(a) con a: Animal, aunque sea un Perro, ejecuta come(Animal) porque Animal no tiene come(Perro)
    const r = resolveCall(h, methods, "Perro", "Perro", "come", ["Animal"])
    assert.ok("method" in r.compileTime && r.compileTime.method.params[0] === "Animal")
    assert.equal(r.runtime?.owner, "Animal")
    const s = resolveCall(h, methods, "Perro", "Perro", "come", ["Perro"])
    assert.ok("method" in s.compileTime && s.compileTime.method.owner === "Perro")
  })
  test("errores de compilación", () => {
    assert.ok("error" in resolveCall(h, methods, "Animal", "Perro", "ladrar", []).compileTime)
    assert.ok("error" in resolveCall(h, methods, "Animal", "Gato", "come", ["Gato", "Gato"]).compileTime)
  })
})

suite("hilos", () => {
  test("dos hilos, un incremento: 1 o 2", () => {
    const r = interleavings(2, 1)
    assert.deepEqual([...r.outcomes.keys()].sort(), [1, 2])
    assert.equal(r.total, BigInt(6)) // C(4,2)
    assert.equal(r.outcomes.get(2), BigInt(2))
    assert.equal(r.outcomes.get(1), BigInt(4))
  })
  test("dos hilos, dos incrementos: de 2 a 4", () => {
    const r = interleavings(2, 2)
    assert.equal(r.min, 2)
    assert.equal(r.max, 4)
    assert.equal(r.total, BigInt(70)) // C(8,4)
    assert.equal(r.witness.length, 8)
    assert.equal(r.witness[r.witness.length - 1].shared, 2)
  })
  test("el total es el multinomial", () => {
    assert.equal(interleavings(3, 1).total, BigInt(90)) // 6!/(2!2!2!)
  })
})
