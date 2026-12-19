import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { formatNumber, formatPercent, texNumber } from "./format.ts"
import { parseNumber, parseNumberList } from "./parse-number.ts"
import { toolShortTitle, TOOLS, TOOL_CATEGORY_DESCRIPTIONS, TOOL_CATEGORY_LABELS, TOOL_GROUPS, TOOL_SLUGS, type ToolCategory } from "./registry.ts"
import { buildDiscreteQuery, discreteWindow, niceTicks, queryRange, queryTex } from "./stats/discrete-form.ts"

suite("parseNumber", () => {
  test("decimales con coma o punto", () => {
    assert.equal(parseNumber("0,25"), 0.25)
    assert.equal(parseNumber("0.25"), 0.25)
    assert.equal(parseNumber(" -2,5 "), -2.5)
    assert.equal(parseNumber(",5"), 0.5)
    assert.equal(parseNumber("1e-3"), 0.001)
    assert.equal(parseNumber("−3"), -3)
  })
  test("fracciones", () => {
    assert.equal(parseNumber("1/4"), 0.25)
    assert.equal(parseNumber("-1/2"), -0.5)
    assert.equal(parseNumber("1,5/3"), 0.5)
    assert.equal(parseNumber("1/0"), null)
    assert.equal(parseNumber("1/2/3"), null)
    assert.equal(parseNumber("1/"), null)
  })
  test("lo que no es un número", () => {
    for (const text of ["", "  ", "abc", "1,2,3", "1.2.3", "--1", "1e", "Infinity", "NaN", "0x10"]) {
      assert.equal(parseNumber(text), null, text)
    }
  })
})

suite("parseNumberList", () => {
  test("separadores", () => {
    assert.deepEqual(parseNumberList("1 2;3\n4,5\t6"), { values: [1, 2, 3, 4.5, 6], invalid: null })
  })
  test("la coma no separa", () => {
    assert.equal(parseNumberList("1,2,3 4").invalid, "1,2,3")
  })
  test("vacío", () => {
    assert.deepEqual(parseNumberList("  \n "), { values: [], invalid: null })
  })
})

suite("formato", () => {
  test("formatNumber", () => {
    assert.equal(formatNumber(0.266827932), "0,266828")
    assert.equal(formatNumber(2.5), "2,5")
    assert.equal(formatNumber(1234.5678), "1234,57")
    assert.equal(formatNumber(0), "0")
    assert.equal(formatNumber(0.00001234), "1,234·10⁻⁵")
    assert.equal(formatNumber(Infinity), "—")
  })
  test("texNumber", () => {
    assert.equal(texNumber(0.3), "0{,}3")
    assert.equal(texNumber(0.00001234), "1{,}234\\cdot 10^{-5}")
    assert.equal(texNumber(120), "120")
  })
  test("formatPercent", () => {
    assert.equal(formatPercent(0.266827932), "26,68 %")
    assert.equal(formatPercent(1), "100 %")
  })
})

suite("registro", () => {
  test("slugs únicos y todos registrados", () => {
    assert.deepEqual(TOOLS.map((tool) => tool.slug).sort(), [...TOOL_SLUGS].sort())
    assert.equal(new Set(TOOLS.map((tool) => tool.slug)).size, TOOLS.length)
  })
  test("descripciones de 120 a 160 caracteres y distintas", () => {
    for (const tool of TOOLS) {
      assert.ok(tool.description.length >= 120 && tool.description.length <= 160, `${tool.slug}: ${tool.description.length}`)
    }
    assert.equal(new Set(TOOLS.map((tool) => tool.description)).size, TOOLS.length)
  })
  test("cada herramienta lleva texto propio y fecha válida", () => {
    for (const tool of TOOLS) {
      assert.ok(tool.sections.length >= 3, tool.slug)
      assert.ok(tool.sections.every((section) => section.title && section.body.length > 80), tool.slug)
      assert.ok(!Number.isNaN(new Date(tool.updated).getTime()), tool.slug)
    }
  })
})

suite("formulario discreto", () => {
  test("construye la consulta", () => {
    assert.deepEqual(buildDiscreteQuery("le", "3", "", "", 10), { ok: true, value: { type: "le", k: 3 } })
    assert.deepEqual(buildDiscreteQuery("between", "", "2", "5", 10), { ok: true, value: { type: "between", a: 2, b: 5 } })
  })
  test("rechaza lo inválido", () => {
    for (const [mode, k, a, b] of [["eq", "2,5", "", ""], ["eq", "-1", "", ""], ["eq", "11", "", ""], ["eq", "", "", ""], ["between", "", "5", "2"]] as const) {
      assert.equal(buildDiscreteQuery(mode, k, a, b, 10).ok, false, `${mode} ${k} ${a} ${b}`)
    }
  })
  test("notación y rangos", () => {
    assert.equal(queryTex({ type: "between", a: 2, b: 5 }), "P(2\\le X\\le 5)")
    assert.deepEqual(queryRange({ type: "lt", k: 0 }, 10), [0, -1])
    assert.deepEqual(queryRange({ type: "ge", k: 4 }, 10), [4, 10])
    assert.deepEqual(queryRange({ type: "gt", k: 4 }, Infinity), [5, Infinity])
  })
  test("ventana de la tabla", () => {
    assert.deepEqual(discreteWindow({ max: 10, mean: 2.5, sd: 1.4, focus: 2, limit: 41 }), [0, 10])
    const [lo, hi] = discreteWindow({ max: 10000, mean: 5000, sd: 50, focus: 5000, limit: 41 })
    assert.equal(hi - lo + 1, 41)
    assert.ok(lo <= 5000 && hi >= 5000)
    const [a, b] = discreteWindow({ max: 10000, mean: 5000, sd: 50, focus: 9000, limit: 41 })
    assert.ok(a <= 9000 || b <= 10000)
    assert.ok(b - a + 1 <= 41)
  })
  test("marcas del eje", () => {
    assert.deepEqual(niceTicks(0, 10, 6), [0, 2, 4, 6, 8, 10])
    assert.deepEqual(niceTicks(-4, 4, 5), [-4, -2, 0, 2, 4])
  })
})

suite("toolShortTitle", () => {
  test("quita «Calculadora de la / del / de» y pone la inicial en mayúscula", () => {
    assert.equal(toolShortTitle("Calculadora de la distribución binomial"), "Distribución binomial")
    assert.equal(toolShortTitle("Calculadora del tamaño de muestra"), "Tamaño de muestra")
    assert.equal(toolShortTitle("Calculadora de estadística descriptiva"), "Estadística descriptiva")
    assert.equal(toolShortTitle("Conversor IEEE 754"), "Conversor IEEE 754")
  })
})

suite("grupos del explorador (#527)", () => {
  test("cada herramienta tiene un grupo de su misma área", () => {
    const byId = new Map(TOOL_GROUPS.map((group) => [group.id, group]))
    assert.equal(byId.size, TOOL_GROUPS.length, "ids de grupo únicos")
    for (const tool of TOOLS) {
      assert.equal(byId.get(tool.group)?.category, tool.category, tool.slug)
    }
  })
  test("ningún grupo queda vacío ni pasa de 9", () => {
    for (const group of TOOL_GROUPS) {
      const size = TOOLS.filter((tool) => tool.group === group.id).length
      assert.ok(size >= 1 && size <= 9, `${group.id}: ${size}`)
    }
  })
  test("cada área con herramientas tiene frase y al menos un grupo", () => {
    for (const category of Object.keys(TOOL_CATEGORY_LABELS) as ToolCategory[]) {
      assert.ok(TOOL_CATEGORY_DESCRIPTIONS[category].length > 20, category)
      if (TOOLS.some((tool) => tool.category === category)) assert.ok(TOOL_GROUPS.some((group) => group.category === category), category)
    }
  })
  test("los grupos van agrupados por área, en el orden de las áreas", () => {
    const order = Object.keys(TOOL_CATEGORY_LABELS)
    const seen = TOOL_GROUPS.map((group) => order.indexOf(group.category))
    assert.deepEqual(seen, [...seen].sort((a, b) => a - b))
  })
})
