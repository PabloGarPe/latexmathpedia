// Validación de un XML contra un esquema XSD con `xmllint-wasm` (libxml2 en WebAssembly: unos 780 KB, que solo
// se descargan al pulsar «Validar»). La compilación de la biblioteca no trae la validación con DTD
// (`--dtdvalid` y `--valid` dan «Unknown option»), así que solo hay XSD. El módulo recibe la función
// `validateXML` ya cargada para poder probarse en Node con la misma biblioteca. Puro y sin React.

export type RawError = { rawMessage: string; message: string; loc: { fileName: string; lineNumber: number } | null }
export type RawResult = { valid: boolean; errors: RawError[]; rawOutput?: string }
export type ValidateFn = (options: { xml: { fileName: string; contents: string }[]; schema: { fileName: string; contents: string }[] }) => Promise<RawResult>

export type Validation = { valid: boolean; errors: { message: string; line: number | null }[] }

export const MAX_INPUT = 200_000

export async function validateAgainstSchema(validate: ValidateFn, xml: string, schema: string): Promise<Validation> {
  if (xml.length > MAX_INPUT || schema.length > MAX_INPUT) throw new Error(`El documento o el esquema pasan de ${MAX_INPUT.toLocaleString("es-ES")} caracteres.`)
  const result = await validate({ xml: [{ fileName: "documento.xml", contents: xml }], schema: [{ fileName: "esquema.xsd", contents: schema }] })
  return {
    valid: result.valid,
    errors: result.errors.map((error) => ({ message: error.message.replace(/^documento\.xml:\d+:\s*/, ""), line: error.loc?.lineNumber ?? null })),
  }
}
