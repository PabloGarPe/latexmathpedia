import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { categoryUnread, emptyUnreadSummary, filterHref, filterQuery, parseFilter } from "./filters.ts"

describe("parseFilter", () => {
  it("entiende «No leídas» con o sin categorías", () => {
    assert.equal(parseFilter("UNREAD", true), "UNREAD")
    assert.equal(parseFilter("UNREAD", false), "UNREAD")
  })

  it("acepta una categoría solo si el backend las soporta", () => {
    assert.equal(parseFilter("PERSONAL", true), "PERSONAL")
    assert.equal(parseFilter("PERSONAL", false), "ALL")
  })

  it("lo desconocido o ausente es «Todas»", () => {
    assert.equal(parseFilter(null, true), "ALL")
    assert.equal(parseFilter("", true), "ALL")
    assert.equal(parseFilter("personal", true), "ALL")
    assert.equal(parseFilter("OTRA", true), "ALL")
  })
})

describe("filterHref / filterQuery", () => {
  it("«Todas» no lleva parámetro", () => {
    assert.equal(filterHref("ALL"), "/notificaciones")
    assert.equal(filterHref("CONTENT"), "/notificaciones?filtro=CONTENT")
  })

  it("traduce el filtro a parámetros de la petición", () => {
    assert.deepEqual(filterQuery("ALL"), { unreadOnly: false })
    assert.deepEqual(filterQuery("UNREAD"), { unreadOnly: true })
    assert.deepEqual(filterQuery("SYSTEM"), { unreadOnly: false, category: "SYSTEM" })
  })
})

describe("contadores", () => {
  it("categoryUnread da 0 si falta", () => {
    assert.equal(categoryUnread({ CONTENT: 2 }, "CONTENT"), 2)
    assert.equal(categoryUnread({ CONTENT: 2 }, "SYSTEM"), 0)
    assert.equal(categoryUnread(undefined, "SYSTEM"), 0)
  })

  it("emptyUnreadSummary pone a cero cada categoría y respeta que no haya", () => {
    assert.deepEqual(emptyUnreadSummary({ byCategory: { CONTENT: 2, PERSONAL: 1 } }), {
      count: 0,
      byCategory: { CONTENT: 0, PERSONAL: 0 },
    })
    assert.deepEqual(emptyUnreadSummary(undefined), { count: 0, byCategory: undefined })
  })
})
