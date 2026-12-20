import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { checks, contrastRatio, flatten, hex, nearestPassing, parseColor, simulate, type Rgb } from "./wcag.ts"

const color = (text: string): Rgb => {
  const parsed = parseColor(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value.rgb
}

// Fórmula de WCAG 2.2 escrita aparte (relative luminance, https://www.w3.org/TR/WCAG22/#dfn-relative-luminance).
const luminance = ({ r, g, b }: Rgb) => {
  const lin = (v: number) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

suite("contraste WCAG", () => {
  test("valores publicados", () => {
    const white = color("white")
    const near = (value: number, expected: number) => assert.ok(Math.abs(value - expected) < 0.01, `${value} ≠ ${expected}`)
    near(contrastRatio(color("black"), white), 21)
    near(contrastRatio(white, white), 1)
    near(contrastRatio(color("#767676"), white), 4.54)
    near(contrastRatio(color("#777"), white), 4.48)
    near(contrastRatio(color("#0000ff"), white), 8.59)
    near(contrastRatio(color("#ff0000"), white), 4.0)
    near(contrastRatio(color("#808080"), white), 3.95)
  })
  test("coincide con la fórmula escrita aparte y es simétrico", () => {
    const samples = ["#123456", "tomato", "rebeccapurple", "#fafafa", "hsl(200 50% 40%)", "oklch(0.6 0.1 30)", "#00ff7f"]
    for (const a of samples) {
      for (const b of samples) {
        const x = color(a)
        const y = color(b)
        assert.ok(Math.abs(contrastRatio(x, y) - ratio(x, y)) < 1e-9, `${a} ${b}`)
        assert.ok(Math.abs(contrastRatio(x, y) - contrastRatio(y, x)) < 1e-12)
      }
    }
  })
  test("lectura de colores", () => {
    assert.equal(hex(color("#abc")), "#aabbcc")
    assert.equal(hex(color("rgb(255 128 0)")), "#ff8000")
    assert.equal(hex(color("RebeccaPurple")), "#663399")
    assert.equal(hex(color("hsl(120 100% 25%)")), "#008000")
    assert.equal(parseColor("nope").ok, false)
    assert.equal(parseColor("").ok, false)
    const translucent = parseColor("rgb(0 0 0 / 50%)")
    assert.ok(translucent.ok && translucent.value.alpha === 0.5)
    if (translucent.ok) assert.equal(hex(flatten(translucent.value, color("white"))), "#808080")
  })
  test("veredictos en los umbrales", () => {
    const byId = (value: number) => Object.fromEntries(checks(value).map((c) => [c.id, c.pass]))
    assert.deepEqual(byId(4.5), { aa: true, "aa-large": true, aaa: false, "aaa-large": true, ui: true })
    assert.deepEqual(byId(4.49), { aa: false, "aa-large": true, aaa: false, "aaa-large": false, ui: true })
    assert.deepEqual(byId(2.9), { aa: false, "aa-large": false, aaa: false, "aaa-large": false, ui: false })
    assert.equal(byId(7).aaa, true)
  })
  test("el color más cercano que cumple", () => {
    const white = color("white")
    for (const [text, target] of [["#999999", 4.5], ["#ff7f50", 4.5], ["#8899aa", 7], ["tomato", 3]] as const) {
      const original = color(text)
      const found = nearestPassing(original, white, target)
      assert.ok(found, text)
      if (!found) continue
      assert.ok(ratio(found.rgb, white) >= target, `${text}: ${hex(found.rgb)} da ${ratio(found.rgb, white)}`)
      assert.ok(Math.abs(found.ratio - ratio(found.rgb, white)) < 1e-9)
    }
    // El gris #999 sobre blanco se oscurece: el resultado sigue siendo gris y no es más oscuro de lo necesario.
    const found = nearestPassing(color("#999999"), white, 4.5)
    assert.ok(found && found.rgb.r === found.rgb.g && found.rgb.g === found.rgb.b)
    assert.ok(found && found.rgb.r <= 0x76 && found.rgb.r >= 0x6e)
    // Si ya cumple no hay sugerencia.
    assert.equal(nearestPassing(color("black"), white, 4.5), null)
  })
  test("simulación de daltonismo: grises intactos y rojo/verde confundidos", () => {
    for (const kind of ["protanopia", "deuteranopia", "tritanopia"] as const) {
      const grey = simulate(color("#808080"), kind)
      assert.ok(Math.abs(grey.r - 128) <= 1 && Math.abs(grey.g - 128) <= 1 && Math.abs(grey.b - 128) <= 1, kind)
    }
    const red = color("#cc0000")
    const green = color("#008800")
    const normal = contrastRatio(red, green)
    const deut = contrastRatio(simulate(red, "deuteranopia"), simulate(green, "deuteranopia"))
    assert.ok(normal > 1 && deut < normal + 0.5)
    // Referencia: las mismas matrices aplicadas en Python a la luz lineal, sobre un naranja.
    assert.equal(hex(simulate(color("#ff8800"), "protanopia")), "#ac9700")
    assert.equal(hex(simulate(color("#ff8800"), "deuteranopia")), "#c8b200")
    assert.equal(hex(simulate(color("#ff8800"), "tritanopia")), "#ff6c74")
  })
})
