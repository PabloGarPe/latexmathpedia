import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { HOME_ZONES_KEY, SESSION_MARK_KEY, SESSION_MARK_SCRIPT } from "./session-mark.ts"

// Ejecuta el script del `<head>` contra un `<html>` y un `localStorage` de mentira.
function run(store: Record<string, string>, width: number, throwing = false) {
  const attrs: Record<string, string> = {}
  const vars: Record<string, string> = {}
  const documentElement = {
    setAttribute: (name: string, value: string) => void (attrs[name] = value),
    style: { setProperty: (name: string, value: string) => void (vars[name] = value) },
  }
  const localStorage = {
    getItem: (key: string) => {
      if (throwing) throw new Error("bloqueado")
      return key in store ? store[key] : null
    },
  }
  new Function("localStorage", "document", "innerWidth", SESSION_MARK_SCRIPT)(localStorage, { documentElement }, width)
  return { attrs, vars }
}

const sizes = JSON.stringify({ d: { head: 453, follow: 318 }, m: { head: 539, follow: 794 } })

describe("SESSION_MARK_SCRIPT", () => {
  it("sin marca no toca nada", () => {
    assert.deepEqual(run({}, 1366), { attrs: {}, vars: {} })
    assert.deepEqual(run({ [SESSION_MARK_KEY]: "0", [HOME_ZONES_KEY]: sizes }, 1366), { attrs: {}, vars: {} })
  })

  it("con marca pone data-session y las alturas guardadas del tamaño de pantalla", () => {
    assert.deepEqual(run({ [SESSION_MARK_KEY]: "1", [HOME_ZONES_KEY]: sizes }, 1366), {
      attrs: { "data-session": "1" },
      vars: { "--home-head-h": "453px", "--home-follow-h": "318px" },
    })
    assert.deepEqual(run({ [SESSION_MARK_KEY]: "1", [HOME_ZONES_KEY]: sizes }, 390).vars, {
      "--home-head-h": "539px",
      "--home-follow-h": "794px",
    })
  })

  it("con marca pero sin alturas (o con basura) pone solo data-session", () => {
    assert.deepEqual(run({ [SESSION_MARK_KEY]: "1" }, 1366), { attrs: { "data-session": "1" }, vars: {} })
    assert.deepEqual(run({ [SESSION_MARK_KEY]: "1", [HOME_ZONES_KEY]: "{no es json" }, 1366), {
      attrs: { "data-session": "1" },
      vars: {},
    })
  })

  it("con el almacenamiento bloqueado no lanza", () => {
    assert.deepEqual(run({}, 1366, true), { attrs: {}, vars: {} })
  })
})
