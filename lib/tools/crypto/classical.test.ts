import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { affine, KASISKI_SAMPLE, affineInverse, bestKeyLength, caesar, coincidenceIndex, hill, hillAttack, inverseMatrix, keyLengths, multiply, normalizeText, parseHillKey, polybius, polybiusInverse, polybiusSquare, rankAffineKeys, repeatedGrams, scytale, scytaleInverse, solveAffine, vigenere, vigenereAttack } from "./classical.ts"
import { parsePlugs, plugboardSettings, runEnigma, type EnigmaSettings } from "./enigma.ts"

const es = (text: string) => normalizeText(text, "es")

suite("cifrados clásicos: ejemplos de los apuntes", () => {
  test("escítala con k = 3", () => {
    const { grid, cipher } = scytale(es("Cifra con la escítala"), 3)
    assert.deepEqual(grid, ["CIFRAC", "ONLAES", "CITALA"])
    assert.equal(cipher, "COCINIFLTRAAAELCSA")
    assert.equal(scytaleInverse(cipher, 3), "CIFRACONLAESCITALA")
    assert.equal(scytaleInverse("ABCD", 3), null)
  })
  test("Polibio", () => {
    assert.equal(polybius("la del griego", polybiusSquare()), "3111141531224224152234")
    assert.equal(polybiusInverse("3111141531224224152234", polybiusSquare()), "LADELGRIEGO")
    assert.equal(polybiusInverse("316", polybiusSquare()), null)
  })
  test("César con k = 3 y con k = 7", () => {
    assert.equal(caesar(es("el patio de mi casa"), 3, "es"), "HÑSDWLRGHOLFDVD")
    assert.equal(affineInverse("LZAHLZBTHWYBLIHXBLKLILYOHZLYCHROKH".slice(0, 18), 1, 7, "es"), "ESTAESUNAPRUEBAQUE")
  })
  test("afín: E → N y A → F dan a = 2, b = 5", () => {
    assert.deepEqual(solveAffine([["E", "N"], ["A", "F"]], "es"), { a: 2, b: 5 })
    const cipher = "NAQÑFEKNDPNCIVUFPUANEJUIPFCNERNFRÑFUNPLNAFPFQTFPEIJRTÑEFPKÑIKTAPFLIKIÑAIPÑURCUJIPCIVUCUNERIRLNPTJIAFNEOIÑCFLNCNLUFATEF"
    assert.ok(affineInverse(cipher, 2, 5, "es")!.startsWith("ELGRANPEZSEMOVIA"))
    // Y la fuerza bruta por frecuencias llega a la misma clave.
    const [best] = rankAffineKeys(cipher, "es", false)
    assert.deepEqual([best.a, best.b], [2, 5])
  })
  test("Vigenère con clave CIFRA", () => {
    assert.equal(vigenere(es("hola amigos"), "CIFRA", "es"), "JWPRAÑPLGS")
    assert.equal(vigenere("JWPRAÑPLGS", "CIFRA", "es", -1), "HOLAAMIGOS")
  })
  test("Hill con la clave PELIGROSO", () => {
    const key = parseHillKey("PELIGROSO", "es")
    assert.ok(key.ok)
    assert.equal(hill(es("amigo conductor"), key.value, "es"), "BAXPMABJEXAFEUM")
  })
  test("ataque lineal a Hill: la clave del ejemplo", () => {
    const plain = es("En un lugar de la Mancha de cuyo no")
    const cipher = "WVXIDQDDOITQJGOGJIYMGFVCUÑT"
    const attack = hillAttack(plain, cipher, 3, "es")
    assert.ok(attack.ok)
    assert.deepEqual(attack.value.key, [[2, 3, 4], [5, 5, 6], [7, 8, 9]])
    assert.ok(attack.value.verified)
    assert.equal(hill(plain, attack.value.key, "es"), cipher)
  })
  test("Kasiski: HASE a 156 posiciones, VSUE a 32 y clave de longitud 4", () => {
    const grams = repeatedGrams(KASISKI_SAMPLE)
    const distance = (gram: string) => grams.find((g) => g.gram.includes(gram))?.distances
    assert.deepEqual([distance("HASE"), distance("VSUE")], [[156], [32]])
    const lengths = keyLengths(KASISKI_SAMPLE, "es", grams)
    assert.equal(bestKeyLength(lengths), 4)
    const attack = vigenereAttack(KASISKI_SAMPLE, 4, "es")
    assert.equal(attack.key[1], "B")
    assert.equal(attack.key, "ABER")
    assert.ok(attack.plain.startsWith("PARAQUELACOSANOMESORPRENDA") && attack.plain.endsWith("FECHASCOMOESTASDENAVIDAD"))
  })
})

suite("cifrados clásicos: propiedades", () => {
  const text = es("El veloz murciélago hindú comía feliz cardillo y kiwi; la cigüeña tocaba el saxofón")
  test("normalizar: sin tildes, con Ñ según el alfabeto", () => {
    assert.equal(es("Cigüeña, ¡ábaco!"), "CIGUEÑAABACO")
    assert.equal(normalizeText("Cigüeña", "en"), "CIGUENA")
  })
  test("cifrar y descifrar es la identidad en los dos alfabetos", () => {
    for (const id of ["es", "en"] as const) {
      const m = normalizeText(text, id)
      for (const [a, b] of [[1, 5], [5, 8], [25, 3]]) assert.equal(affineInverse(affine(m, a, b, id), a, b, id), m)
      assert.equal(vigenere(vigenere(m, "LIMON", id), "LIMON", id, -1), m)
    }
    assert.equal(affineInverse("ABC", 3, 1, "es"), null)
    assert.equal(affineInverse("ABC", 13, 1, "en"), null)
  })
  test("la inversa de una matriz módulo N por la matriz da la identidad", () => {
    for (const n of [26, 27]) {
      const m = [[2, 3, 4], [5, 5, 6], [7, 8, 9]]
      const inverse = inverseMatrix(m, n)
      if (inverse) assert.deepEqual(multiply(m, inverse.inverse, n), [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
    }
    assert.equal(inverseMatrix([[1, 2], [2, 4]], 27), null)
  })
  test("índice de coincidencia: 1 si todas son iguales, 0 si todas son distintas", () => {
    assert.equal(coincidenceIndex("AAAA", "es"), 1)
    assert.equal(coincidenceIndex("ABCD", "es"), 0)
  })
})

suite("Enigma", () => {
  const base: EnigmaSettings = { rotors: ["I", "II", "III"], reflector: "B", rings: "AAA", positions: "AAA", plugs: [] }
  const run = (text: string, settings: EnigmaSettings) => runEnigma(text, settings).map((s) => s.output).join("")
  test("vector clásico: AAAAA → BDZGO, y con anillos BBB → EWTYX", () => {
    assert.equal(run("AAAAA", base), "BDZGO")
    assert.equal(run("AAAAA", { ...base, rings: "BBB" }), "EWTYX")
  })
  test("doble paso del rotor central", () => {
    assert.deepEqual(runEnigma("AAA", { ...base, positions: "ADU" }).map((s) => s.window), ["ADV", "AEW", "BFX"])
  })
  test("mensaje del manual de 1930 (UKW A no: se usa Barbarroja, 1941)", () => {
    const plugs = parsePlugs("AV BS CG DL FU HZ IN KM OW RX")
    assert.ok(plugs.ok)
    const settings: EnigmaSettings = { rotors: ["II", "IV", "V"], reflector: "B", rings: "BUL", positions: "BLA", plugs: plugs.value }
    assert.ok(run("EDPUDNRGYSZRCXNUYTPOMRMBOFKTBZREZKMLXLVEFGUEYSIOZVEQMIKUBPMMYLKLTTDEISMDICAGYKUACTCDOMOHWXMUUIAUBSTSLRNBZSZWNRFXWFYSSXJZVIJHIDISHPRKLKAYUPADTXQSPINQMATLPIFSVKDASCTACDPBOPVHJK", settings).startsWith("AUFKLXABTEILUNGXVONXKURTINOWA"))
  })
  test("es su propia inversa y ninguna letra se cifra en sí misma", () => {
    const settings: EnigmaSettings = { ...base, rotors: ["V", "I", "IV"], rings: "CQZ", positions: "XEB", plugs: [["A", "T"], ["K", "R"]] }
    const text = "LAMAQUINAENIGMATIENETRESROTORESYUNREFLECTORAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
    const cipher = run(text, settings)
    assert.equal(run(cipher, settings), text)
    assert.ok([...cipher].every((c, i) => c !== text[i]))
  })
  test("panel: 10 cables se colocan de 150 738 274 937 250 formas", () => {
    assert.equal(plugboardSettings(10), BigInt("150738274937250"))
    assert.equal(parsePlugs("AB BC").ok, false)
  })
})
