import assert from "node:assert/strict"
import { test } from "node:test"
import { deflateRawSync } from "node:zlib"
import { cheapestPath, countLetters, DICTIONARY, FILES, heat, isCopy, morph, nextWords, PASSES, pieces, SIZES, STOP, suggest, treeOf, unpack, withEveryWord, write, type FileId } from "./words.ts"
import { editDistance } from "../tools/algorithms/dynamic.ts"

test("los cambios llevan de una palabra a la otra, uno por paso", () => {
  for (const [from, to] of [["vurro", "burros"], ["aver", "haber"], ["silla", "sitio"], ["", "sol"], ["sol", ""], ["probavilidad", "probabilidad"]]) {
    const list = morph(from, to)
    assert.equal(list.at(-1)!.word, to)
    assert.equal(list.length - 1, editDistance(from, to).distance)
    list.slice(1).forEach(({ word }, i) => assert.equal(editDistance(list[i].word, word).distance, 1))
    assert.deepEqual(cheapestPath(from, to).at(-1), [from.length, to.length])
  }
  assert.equal(new Set(DICTIONARY).size, DICTIONARY.length)
  assert.deepEqual(["probavilidad", "vurro", "tienpo", "ermano"].map((word) => suggest(word, 1)[0].word), ["probabilidad", "burro", "tiempo", "hermano"])
})
test("el zip: las copias se deshacen y los tamaños son los de zlib", () => {
  for (const text of ["tres tristes tigres tragaban trigo en tres tristes trastos", "jajajajajaja", "abc", ""]) assert.equal(unpack(pieces(text)), text)
  for (const id of Object.keys(FILES) as FileId[]) {
    let bytes = Buffer.from(FILES[id])
    assert.equal(SIZES[id][0], bytes.length)
    for (let k = 1; k <= PASSES; k++) {
      bytes = deflateRawSync(bytes, { level: 9 })
      // Otra versión de zlib puede dar algún byte más o menos.
      assert.ok(Math.abs(bytes.length - SIZES[id][k]) <= 4, `${id} ${k} ${bytes.length}`)
    }
  }
})
test("el árbol: ningún código es el principio de otro y lo frecuente es corto", () => {
  for (const text of ["abracadabra", "banana", "tres tristes tigres"]) {
    const { codes, letters, bits, nodes, unions } = treeOf(text)
    const list = letters.map(({ symbol }) => codes.get(symbol)!)
    list.forEach((a, i) => list.forEach((b, j) => assert.ok(i === j || !b.startsWith(a))))
    assert.equal(bits, [...text].reduce((sum, letter) => sum + codes.get(letter)!.length, 0))
    assert.equal(nodes.length, letters.length + unions)
    for (let i = 1; i < letters.length; i++) assert.ok(letters[i - 1].weight === letters[i].weight || list[i - 1].length <= list[i].length)
  }
  assert.equal(countLetters("banana")[0].symbol, "a")
})
test("el chatbot reparte probabilidades que suman 1 y escribe palabras que ha visto seguidas", () => {
  assert.deepEqual(nextWords(["el", "gato"], 2).map(({ word }) => word), ["duerme", "come", "mira", "persigue"])
  for (const memory of [1, 2, 3]) for (let seed = 1; seed < 40; seed++) {
    const words = write(seed, memory, 1, ["el", "gato"])
    words.forEach((word, i) => { if (i) assert.ok(nextWords(words.slice(0, i), 1).some((one) => one.word === word), words.join(" ")) })
  }
  const copies = (memory: number) => Array.from({ length: 200 }, (_, seed) => isCopy(write(seed, memory, 1, ["el", "gato"]))).filter(Boolean).length
  assert.ok(copies(3) > copies(2) && copies(2) > copies(1))
  const options = nextWords(["el"], 1)
  for (const t of [0.1, 1, 3]) assert.ok(Math.abs(heat(options, t).reduce((sum, { chance }) => sum + chance, 0) - 1) < 1e-12)
  assert.ok(heat(options, 0.1)[0].chance > 0.5 && heat(options, 3)[0].chance < options[0].chance)
  const every = withEveryWord(options)
  assert.ok(Math.abs(every.reduce((sum, { chance }) => sum + chance, 0) - 1) < 1e-12)
  const strange = (t: number) => heat(every, t).slice(options.length).reduce((sum, { chance }) => sum + chance, 0)
  assert.ok(strange(0.1) < 1e-6 && strange(1) < 0.06 && strange(2) > 0.25, `${strange(1)} ${strange(2)}`)
  assert.ok(nextWords(["la", "luna"], 2).some(({ word }) => word === STOP))
})
