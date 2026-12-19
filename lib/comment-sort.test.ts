import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { COMMENT_SORT_OPTIONS, defaultCommentSort, showCommentSort } from "./comment-sort.ts"

describe("defaultCommentSort", () => {
  it("«Más útiles» desde 5 comentarios publicados; con menos, «Recientes»", () => {
    assert.equal(defaultCommentSort(5), "top")
    assert.equal(defaultCommentSort(40), "top")
    assert.equal(defaultCommentSort(4), "recent")
    assert.equal(defaultCommentSort(0), "recent")
  })
  it("sin saber el total, «Recientes»", () => {
    assert.equal(defaultCommentSort(undefined), "recent")
  })
})

describe("showCommentSort", () => {
  it("se oculta con menos de 2 comentarios o sin saber el total", () => {
    assert.equal(showCommentSort(undefined), false)
    assert.equal(showCommentSort(0), false)
    assert.equal(showCommentSort(1), false)
    assert.equal(showCommentSort(2), true)
    assert.equal(showCommentSort(30), true)
  })
})

describe("COMMENT_SORT_OPTIONS", () => {
  it("«Más útiles» primero y «Recientes» después", () => {
    assert.deepEqual(COMMENT_SORT_OPTIONS.map((option) => option.label), ["Más útiles", "Recientes"])
  })
})
