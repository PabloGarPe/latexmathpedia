import assert from "node:assert/strict"
import { createCipheriv, createHash, createHmac } from "node:crypto"
import { describe as suite, test } from "node:test"
import { aesCipher, aesTrace, expandKey, gmul, sboxSteps } from "./aes.ts"
import { bitDistance, parseHex, readable, toHex, utf8 } from "./bytes.ts"
import { badParity, des, sbox, tripleDes } from "./des.ts"
import { collisionProbability, digest, findCollision, HASHES, hmac, merkleDamgard, valuesNeeded } from "./hashes.ts"
import { COMPOSITIONS, counterBlock, decryptMode, encryptMode, encryptPicture, flipBit, forge, macBlocks, open, pad, padOneZeros, seal, splitBlocks, unpad } from "./modes.ts"

const hex = (text: string) => {
  const parsed = parseHex(text, "x")
  assert.ok(parsed.ok)
  return parsed.value
}
// Bytes «al azar» reproducibles.
const random = (n: number, seed: number) => digest("sha512", utf8(`semilla ${seed}`)).concat(digest("sha512", utf8(`más ${seed}`))).slice(0, n)

suite("DES y 3DES", () => {
  test("vector clásico y descifrado", () => {
    const c = des(hex("0123456789ABCDEF"), hex("133457799BBCDFF1"))
    assert.equal(toHex(c.output), "85e813540f0ab405")
    assert.equal(toHex(des(c.output, hex("133457799BBCDFF1"), true).output), "0123456789abcdef")
    assert.equal(c.rounds.length, 16)
  })
  test("S₅(011011) = 1001 (ejemplo de los apuntes)", () => {
    assert.deepEqual(sbox(4, [0, 1, 1, 0, 1, 1]), { row: 1, column: 13, value: 9 })
  })
  test("3DES coincide con OpenSSL (dos y tres claves) y con K₁ = K₂ = K₃ es un DES", () => {
    for (let i = 0; i < 20; i++) {
      const block = random(8, i)
      const k24 = random(24, 100 + i)
      const openssl = (name: string, key: number[]) => {
        const cipher = createCipheriv(name, Buffer.from(key), null).setAutoPadding(false)
        return cipher.update(Buffer.from(block)).toString("hex")
      }
      const mine = (key: number[]) => tripleDes(block, key).at(-1)!.output
      assert.equal(toHex(mine(k24)), openssl("des-ede3", k24))
      assert.equal(toHex(mine(k24.slice(0, 16))), openssl("des-ede", k24.slice(0, 16)))
      assert.deepEqual(tripleDes(mine(k24), k24, true).at(-1)!.output, block)
      const k = k24.slice(0, 8)
      assert.deepEqual(mine([...k, ...k, ...k]), des(block, k).output)
    }
  })
  test("paridad impar de la clave", () => {
    assert.deepEqual(badParity(hex("133457799BBCDFF1")), [])
    assert.deepEqual(badParity(hex("123457799BBCDFF1")), [0])
  })
})

suite("AES", () => {
  test("vectores de FIPS 197 (128, 192 y 256 bits)", () => {
    const block = hex("00112233445566778899aabbccddeeff")
    for (const [size, expected] of [[16, "69c4e0d86a7b0430d8cdb78070b4c55a"], [24, "dda97ca4864cdfe06eaf70a0ec0d7191"], [32, "8ea2b7ca516745bfeafc49904b496089"]] as const) {
      const key = Array.from({ length: size }, (_, i) => i)
      const trace = aesTrace(block, key)
      assert.equal(toHex(trace.output), expected)
      assert.deepEqual(aesTrace(trace.output, key, true).output, block)
      assert.deepEqual(aesCipher(key).encrypt(block), trace.output)
      assert.deepEqual(aesCipher(key).decrypt(trace.output), block)
      assert.equal(trace.rounds, size / 4 + 6)
    }
  })
  test("la traza del apéndice B: estado tras MixColumns de la primera ronda y la última clave de ronda", () => {
    const { steps } = aesTrace(hex("3243f6a8885a308d313198a2e0370734"), hex("2b7e151628aed2a6abf7158809cf4f3c"))
    assert.equal(toHex(steps.find((s) => s.round === 1 && s.name === "MixColumns")!.state), "046681e5e0cb199a48f8d37a2806264c")
    assert.equal(toHex(expandKey(hex("2b7e151628aed2a6abf7158809cf4f3c")).roundKeys[10]), "d014f9a8c9ee2589e13f0cc8b6630ca6")
  })
  test("S-caja: 53 → inverso CA → ED; producto {57}·{83} = {c1}", () => {
    assert.deepEqual(sboxSteps(0x53), { inverse: 0xca, affine: 0xed })
    assert.equal(sboxSteps(0).affine, 0x63)
    assert.equal(gmul(0x57, 0x83), 0xc1)
  })
})

suite("modos de operación", () => {
  test("coinciden con OpenSSL con mensajes de 1 a 70 bytes", () => {
    for (let n = 1; n <= 70; n += 3) {
      const message = random(n, n)
      const key = random(16, n + 1)
      const iv = random(16, n + 2)
      for (const mode of ["ecb", "cbc", "ctr", "ofb"] as const) {
        const cipher = createCipheriv(`aes-128-${mode}`, Buffer.from(key), mode === "ecb" ? null : Buffer.from(iv))
        const expected = Buffer.concat([cipher.update(Buffer.from(message)), cipher.final()]).toString("hex")
        const mine = encryptMode(mode, message, key, iv).cipher
        assert.equal(toHex(mine), expected, `${mode} ${n}`)
        const back = decryptMode(mode, mine, key, iv)
        assert.deepEqual(mode === "ecb" || mode === "cbc" ? unpad(back) : back, message)
      }
    }
  })
  test("relleno y contador", () => {
    assert.equal(pad(random(16, 1)).length, 32)
    assert.deepEqual(pad([1, 2]).slice(-1), [14])
    assert.equal(unpad([...random(15, 2), 0]), null)
    assert.equal(toHex(counterBlock(hex("000000000000000000000000000000ff"), 1)), "00000000000000000000000000000100")
    assert.equal(toHex(counterBlock(hex("ffffffffffffffffffffffffffffffff"), 1)), "0".repeat(32))
  })
  test("un bit cambiado: CBC estropea un bloque y cambia ese bit en el siguiente; CTR solo cambia el bit", () => {
    const message = random(64, 9)
    const [key, iv] = [random(16, 10), random(16, 11)]
    const damage = (mode: "cbc" | "ctr" | "ecb") => {
      const back = decryptMode(mode, flipBit(encryptMode(mode, message, key, iv).cipher, 130), key, iv)
      return splitBlocks(message).map((block, i) => bitDistance(block, back.slice(16 * i, 16 * i + 16)))
    }
    assert.deepEqual(damage("ctr"), [0, 1, 0, 0])
    const cbc = damage("cbc")
    assert.ok(cbc[0] === 0 && cbc[1] > 30 && cbc[2] === 1 && cbc[3] === 0)
    const ecb = damage("ecb")
    assert.ok(ecb[1] > 30 && ecb[0] + ecb[2] + ecb[3] === 0)
  })
  test("ECB deja la silueta (dos valores) y CBC no", () => {
    const [key, iv] = [random(16, 1), random(16, 2)]
    assert.equal(new Set(encryptPicture("ecb", key, iv)).size, 2)
    assert.ok(new Set(encryptPicture("cbc", key, iv)).size > 100)
  })
})

suite("MAC y cifrado autenticado", () => {
  const [key, key2] = [random(16, 20), random(16, 21)]
  test("la extensión falsifica CBC y la cascada, y no ECBC ni NMAC", () => {
    for (const length of [5, 16, 40]) {
      const blocks = splitBlocks(padOneZeros(random(length, length)))
      const extension = random(16, 50)
      const valid = (id: "cbc" | "ecbc" | "cascada" | "nmac") => forge(id, blocks, macBlocks(id, blocks, key, key2).tag, extension, key, key2).valid
      assert.deepEqual([valid("cbc"), valid("cascada"), valid("ecbc"), valid("nmac")], [true, true, false, false])
    }
  })
  test("CBC-MAC es el último bloque de CBC con IV nulo", () => {
    const blocks = splitBlocks(padOneZeros(random(40, 3)))
    const cipher = createCipheriv("aes-128-cbc", Buffer.from(key), Buffer.alloc(16)).setAutoPadding(false)
    assert.equal(toHex(macBlocks("cbc", blocks, key, key2).tag), cipher.update(Buffer.from(blocks.flat())).subarray(-16).toString("hex"))
  })
  test("las cuatro composiciones: sin tocar se acepta; alterado, solo «sin autenticar» lo deja pasar", () => {
    const message = utf8("Pagar 100 euros a Alicia")
    const iv = random(16, 30)
    for (const { value: id } of COMPOSITIONS) {
      const sealed = seal(id, message, key, key2, iv)
      assert.deepEqual(open(id, sealed, key, key2).message, message, id)
      const altered = open(id, { ...sealed, iv: flipBit(sealed.iv, 53) }, key, key2)
      if (id === "sin") assert.equal(bitDistance(altered.message!, message), 1)
      else assert.equal(altered.message, null, id)
      assert.equal(altered.decrypted, id !== "etm")
    }
  })
})

suite("funciones resumen", () => {
  test("coinciden con OpenSSL, también HMAC con claves cortas y largas", () => {
    for (const { value: id } of HASHES) {
      for (const n of [0, 1, 55, 56, 64, 100]) assert.equal(toHex(digest(id, random(n, n))), createHash(id).update(Buffer.from(random(n, n))).digest("hex"), id)
      for (const n of [3, 128]) assert.equal(toHex(hmac(id, [...random(n, 1), ...random(20, 2)], utf8("mensaje")).tag), createHmac(id, Buffer.from([...random(n, 1), ...random(20, 2)])).update("mensaje").digest("hex"), id)
    }
  })
  test("la cadena de Merkle-Damgård acaba en el SHA-256", () => {
    for (const n of [0, 55, 56, 64, 119, 120]) {
      const chain = merkleDamgard(random(n, n))
      assert.deepEqual(chain.blocks.at(-1)!.state, digest("sha256", random(n, n)))
      assert.equal(chain.blocks.length, Math.ceil((n + 9) / 64))
    }
    assert.equal(toHex(merkleDamgard([]).iv).slice(0, 16), "6a09e667bb67ae85")
  })
  test("cumpleaños: 23 personas, y el ejemplo de 20 bits de los apuntes", () => {
    assert.equal(valuesNeeded(0.5, 365), 23)
    assert.ok(Math.abs(collisionProbability(23, 365) - 0.5072972) < 1e-6)
    // Con 1024 resúmenes de 20 bits sale 0,39; hacen falta ~1,18·2¹⁰ para llegar a 0,5.
    assert.ok(Math.abs(collisionProbability(1024, 2 ** 20) - 0.3932) < 1e-3)
    assert.equal(collisionProbability(366, 365), 1)
  })
  test("una colisión de verdad en los primeros 20 bits", () => {
    const found = findCollision(20, "m")
    assert.notEqual(found.first, found.second)
    assert.ok(toHex(found.digests[0]).slice(0, 5) === toHex(found.digests[1]).slice(0, 5))
  })
  test("texto legible", () => {
    assert.equal(readable(utf8("añil")), "añil")
    assert.equal(readable([0x41, 0xff, 0x42]), "A·B")
  })
})
