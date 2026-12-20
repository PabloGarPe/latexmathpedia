import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { validateXML } from "xmllint-wasm"
import { validateAgainstSchema, type ValidateFn } from "./validate.ts"

const validate = validateXML as unknown as ValidateFn

const XSD = `<?xml version="1.0"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:element name="pedido">
    <xs:complexType><xs:sequence>
      <xs:element name="cantidad" type="xs:positiveInteger"/>
    </xs:sequence></xs:complexType>
  </xs:element>
</xs:schema>`

suite("validación contra un XSD con xmllint (libxml2)", () => {
  test("un documento válido y otro con un valor fuera de tipo", async () => {
    assert.deepEqual(await validateAgainstSchema(validate, "<pedido><cantidad>3</cantidad></pedido>", XSD), { valid: true, errors: [] })
    const bad = await validateAgainstSchema(validate, "<pedido>\n<cantidad>-5</cantidad>\n</pedido>", XSD)
    assert.equal(bad.valid, false)
    assert.equal(bad.errors[0].line, 2)
    assert.match(bad.errors[0].message, /cantidad/)
  })
  test("falta un elemento obligatorio", async () => {
    const bad = await validateAgainstSchema(validate, "<pedido/>", XSD)
    assert.equal(bad.valid, false)
    assert.match(bad.errors[0].message, /cantidad/)
  })
  test("un esquema mal escrito rechaza la promesa", async () => {
    await assert.rejects(validateAgainstSchema(validate, "<a/>", "<esto no es un esquema>"))
  })
})
