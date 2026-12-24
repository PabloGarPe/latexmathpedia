import assert from "node:assert/strict"
import test from "node:test"
import { arrayFrames, CALLS, castTo, climbFrames, EMPTY, fall, hops, layers, linkedFrames, lookupFrames, moves, mustDeclare, NETS, putIn, takeOut, type ItemClass, type ListOperation } from "./java.ts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const CLASSES: ItemClass[] = ["Object", "Item", "Cd", "Dvd"]

// Las mismas clases en JavaScript, que también busca el método desde la clase del objeto.
class Base { toString() { return "Object" } }
class Item extends Base { getTitle() { return "Item" } print() { return "Item" } }
class Cd extends Item { getArtist() { return "Cd" } print() { return "Cd" } }
class Dvd extends Item { getDirector() { return "Dvd" } print() { return "Dvd" } }
const REAL = { Object: Base, Item, Cd, Dvd }

test("qué método se ejecuta: el mismo que en clases de verdad", () => {
  for (const variable of CLASSES)
    for (const object of CLASSES)
      for (const method of ["toString", "getTitle", "print", "getArtist", "getDirector"]) {
        const frames = lookupFrames(variable, object, method)
        const assignable = new REAL[object]() instanceof REAL[variable]
        const last = frames.at(-1)!
        if (!assignable) assert.deepEqual([last.phase, last.failed], ["asignación", true])
        else if (!(method in REAL[variable].prototype)) assert.deepEqual([last.phase, last.failed], ["compila", true])
        else {
          const value = (new REAL[object]() as unknown as Record<string, () => string>)[method]()
          assert.deepEqual([last.phase, last.at, last.found], ["ejecuta", value, true])
          assert.equal(frames.filter((frame) => frame.found).length, 2)
        }
      }
})

test("casts: compila si están en la misma rama y funciona si el objeto lo es", () => {
  for (const object of ["Cd", "Dvd"] as const)
    for (const target of CLASSES) {
      const cast = castTo(object, target)
      const works = new REAL[object]() instanceof REAL[target]
      assert.equal(cast.compiles, true)
      assert.equal(cast.runtimeOk, works)
      assert.equal(cast.instance, works)
    }
  assert.deepEqual(layers("Cd", "Item").map((layer) => [layer.owner, layer.seen]), [["Object", true], ["Item", true], ["Cd", false]])
})

test("listas: los pasos contados son los del código de los apuntes y acaban donde splice", () => {
  const letters = [..."ABCDEF"]
  for (const operation of ["insertar", "borrar", "leer"] as ListOperation[])
    for (const index of range(operation === "insertar" ? 7 : 6)) {
      const expected = [...letters]
      if (operation === "insertar") expected.splice(index, 0, "X")
      if (operation === "borrar") expected.splice(index, 1)
      const frames = arrayFrames(operation, letters, index, 8)
      assert.deepEqual(frames.at(-1)!.slots.filter(Boolean), expected)
      assert.equal(frames.length - 2, moves(operation, 6, index))
      // getNode: `position` arranca en 0 y sube hasta el índice pedido.
      let position = 0
      const wanted = operation === "leer" ? index : Math.max(0, index - 1)
      while (position < wanted) position++
      assert.equal(hops(operation, index), position)
      const linked = linkedFrames(operation, index)
      assert.equal(linked.at(-1)!.hops, position)
      assert.equal(linked.at(-1)!.stage, "hecho")
      assert.equal(linked.at(-1)!.at, operation !== "leer" && index === 0 ? null : wanted)
    }
  assert.equal(range(1000).reduce((sum, i) => sum + hops("leer", i), 0), 499500)
})

test("pila y cola: una lo devuelve al revés y la otra en orden", () => {
  const letters = [..."ABCDE"]
  let state = letters.reduce(putIn, EMPTY)
  for (const _ of range(7)) state = takeOut(state)
  assert.deepEqual(state.popped, [...letters].reverse())
  assert.deepEqual(state.served, letters)
})

// El programa de la animación, con excepciones de verdad.
function run(kind: string | null) {
  const out: string[] = []
  class Thrown extends Error {}
  const fits = (list: string[], error: unknown) => { if (!(error instanceof Thrown) || !list.includes(kind!)) throw error }
  const leerPedido = () => {
    try { if (kind) throw new Thrown() } catch (error) { fits(["IllegalArgumentException"], error); out.push("leerPedido: la captura") } finally { out.push("leerPedido: cierra el fichero") }
  }
  const atenderPedido = () => {
    try { leerPedido() } catch (error) { fits(["IllegalArgumentException", "NullPointerException"], error); out.push("atenderPedido: la captura") } finally { out.push("atenderPedido: cierra la caja") }
  }
  try { atenderPedido(); out.push("main: fin") } catch { out.push(`Exception in thread "main" ${kind}`) }
  return out
}

test("la excepción sube igual que en un programa de verdad", () => {
  for (const kind of [null, "IllegalArgumentException", "NullPointerException", "IOException"]) {
    const frames = climbFrames(kind)
    assert.deepEqual(frames.at(-1)!.output, run(kind))
    assert.equal(frames.filter((frame) => frame.stage === "finally").length, CALLS.filter((call) => call.finally).length)
  }
  assert.equal(climbFrames("IOException").at(-1)!.stage, "muere")
  assert.equal(mustDeclare("IOException"), true)
  assert.equal(mustDeclare("NullPointerException"), false)
})

test("orden de los catch: encaja el primero, y al revés sobran todos menos uno", () => {
  assert.equal(fall("NumberFormatException", NETS).handledBy, 0)
  assert.equal(fall("NullPointerException", NETS).handledBy, 2)
  assert.equal(fall("IOException", NETS).handledBy, 3)
  assert.equal(fall("OutOfMemoryError", NETS).handledBy, null)
  assert.equal(fall("NumberFormatException", NETS).unreachable.length, 0)
  assert.deepEqual(fall("NumberFormatException", [...NETS].reverse()).unreachable.map((item) => item.index), [1, 2, 3])
})
