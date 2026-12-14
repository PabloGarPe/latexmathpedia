import { test } from "node:test";
import assert from "node:assert/strict";
import { needsRefresh, tokenSecondsLeft } from "./token.ts";

const jwt = (payload: object) =>
  ["e30", Buffer.from(JSON.stringify(payload)).toString("base64url"), "firma"].join(".");

const NOW = 1_797_265_751_000;

test("tokenSecondsLeft lee exp en base64url", () => {
  assert.equal(tokenSecondsLeft(jwt({ exp: NOW / 1000 + 300, name: "ñú?>>" }), NOW), 300);
  assert.equal(tokenSecondsLeft(jwt({ exp: NOW / 1000 - 10 }), NOW), -10);
});

test("tokenSecondsLeft devuelve null si no se puede leer", () => {
  assert.equal(tokenSecondsLeft("no-es-un-jwt", NOW), null);
  assert.equal(tokenSecondsLeft("a.%%%.b", NOW), null);
  assert.equal(tokenSecondsLeft(jwt({ sub: "x" }), NOW), null);
});

test("needsRefresh con margen", () => {
  assert.equal(needsRefresh(jwt({ exp: NOW / 1000 + 300 }), 60, NOW), false);
  assert.equal(needsRefresh(jwt({ exp: NOW / 1000 + 60 }), 60, NOW), true);
  assert.equal(needsRefresh(jwt({ exp: NOW / 1000 - 5 }), 60, NOW), true);
  assert.equal(needsRefresh("opaco", 60, NOW), false);
});
