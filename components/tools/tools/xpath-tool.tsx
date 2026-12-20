"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { Button } from "@/components/ui/button"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { ATTRIBUTE, buildTree, evaluateXPath, nodePath, nodeValue, parseXml, type TreeNode, type XAttr, type XmlError, type XNode } from "@/lib/tools/web/xml"
import { validateAgainstSchema, type ValidateFn, type Validation } from "@/lib/tools/web/validate"
import { cn } from "@/lib/utils"

const DEFAULTS = {
  xml: `<?xml version="1.0" encoding="UTF-8"?>
<biblioteca>
  <libro id="a1" anyo="1999">
    <titulo>Rayuela</titulo>
    <precio>12.5</precio>
  </libro>
  <libro id="b2" anyo="2005">
    <titulo>El túnel</titulo>
    <precio>8</precio>
  </libro>
  <libro id="c3" anyo="2010">
    <titulo>Ficciones</titulo>
    <precio>15</precio>
  </libro>
</biblioteca>`,
  xsd: `<?xml version="1.0"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xs:element name="biblioteca">
    <xs:complexType>
      <xs:sequence>
        <xs:element name="libro" maxOccurs="unbounded">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="titulo" type="xs:string"/>
              <xs:element name="precio" type="xs:decimal"/>
            </xs:sequence>
            <xs:attribute name="id" type="xs:ID" use="required"/>
            <xs:attribute name="anyo" type="xs:gYear"/>
          </xs:complexType>
        </xs:element>
      </xs:sequence>
    </xs:complexType>
  </xs:element>
</xs:schema>`,
  xp: "//libro[@anyo > 2000]/titulo",
}

// En el servidor no hay `DOMParser`: se calcula solo en el cliente, y el primer render del cliente coincide con el del servidor.
const subscribe = () => () => {}
const useIsClient = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

export function XPathTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const client = useIsClient()

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Documento XML" value={values.xml} onChange={(v) => setValue("xml", v)} rows={16} hint="Se comprueba mientras escribes. No se envía a ningún sitio." />
          <TextField label="Expresión XPath 1.0" value={values.xp} onChange={(v) => setValue("xp", v)} hint="Por ejemplo //libro[@anyo > 2000]/titulo o count(//libro)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {client ? <Results xml={values.xml} expression={values.xp} xsd={values.xsd} onXsd={(v) => setValue("xsd", v)} /> : <Callout>Cargando el analizador XML del navegador…</Callout>}
    </ToolLayout>
  )
}

function Results({ xml, expression, xsd, onXsd }: { xml: string; expression: string; xsd: string; onXsd: (value: string) => void }) {
  const parsed = useMemo(() => parseXml(new DOMParser() as never, xml), [xml])
  if (!parsed.ok) return <WellFormedError xml={xml} error={parsed.error} />
  return <Document doc={parsed.doc as unknown as XNode & Parameters<typeof evaluateXPath>[0]} xml={xml} expression={expression} xsd={xsd} onXsd={onXsd} />
}

function WellFormedError({ xml, error }: { xml: string; error: XmlError }) {
  const lines = xml.replace(/\r\n?/g, "\n").split("\n")
  const from = error.line ? Math.max(1, error.line - 2) : 1
  const to = error.line ? Math.min(lines.length, error.line + 2) : 0
  return (
    <>
      <ResultCard
        label="Comprobación de buena formación"
        value="Mal formado"
        detail={
          <>
            {error.line != null && (
              <span className="font-medium">
                Línea {error.line}
                {error.column != null && `, columna ${error.column}`}:{" "}
              </span>
            )}
            {error.message}
          </>
        }
      />
      {error.line != null && to >= from && (
        <pre className="overflow-x-auto rounded-xl border bg-card py-2 font-mono text-sm leading-6" aria-label="Fragmento del documento donde está el error">
          {lines.slice(from - 1, to).map((text, i) => {
            const number = from + i
            const bad = number === error.line
            return (
              <code key={number} className={cn("block px-3", bad && "bg-destructive/10")}>
                <span className="mr-3 inline-block w-6 text-right text-xs text-muted-foreground select-none">{number}</span>
                {text || " "}
                {bad && error.column != null && (
                  <span className="block text-destructive" aria-hidden="true">
                    <span className="mr-3 inline-block w-6" />
                    {" ".repeat(Math.max(0, error.column - 1))}^
                  </span>
                )}
              </code>
            )
          })}
        </pre>
      )}
      <Callout>Mientras el documento no esté bien formado no se puede evaluar XPath: arregla el error y vuelve a probar.</Callout>
    </>
  )
}

function Document({ doc, xml, expression, xsd, onXsd }: { doc: XNode & Parameters<typeof evaluateXPath>[0]; xml: string; expression: string; xsd: string; onXsd: (value: string) => void }) {
  const tree = useMemo(() => buildTree(doc), [doc])
  const outcome = useMemo(() => evaluateXPath(doc, expression), [doc, expression])
  const matches = useMemo(() => {
    const ids = new Set<number>()
    const attributes = new Set<string>()
    if (outcome.ok && outcome.kind === "nodes") {
      for (const node of outcome.nodes) {
        if (node.nodeType === ATTRIBUTE) {
          const owner = (node as XAttr).ownerElement
          const id = owner ? tree.ids.get(owner) : undefined
          if (id != null) attributes.add(`${id}@${(node as XAttr).name}`)
        } else {
          const id = tree.ids.get(node as XNode)
          if (id != null) ids.add(id)
        }
      }
    }
    return { ids, attributes }
  }, [outcome, tree])
  // Un espacio de nombres por defecto en la raíz hace que `//libro` no encuentre nada en XPath 1.0.
  const declaredNamespace = !!(doc.documentElement as unknown as { namespaceURI?: string | null } | null)?.namespaceURI

  return (
    <>
      <ResultCard
        label="Comprobación de buena formación"
        value="Bien formado"
        detail={`El elemento raíz es <${tree.root?.name ?? "?"}> y el árbol tiene ${tree.count} nodo${tree.count === 1 ? "" : "s"}${tree.truncated ? " (se dibujan los primeros)" : ""}.`}
      />
      {outcome.ok ? (
        outcome.kind === "nodes" ? (
          <>
            <ResultCard
              peek={false}
              label="Resultado de la expresión XPath"
              statement={<span className="font-mono text-sm break-all">{expression}</span>}
              value={`${outcome.total} nodo${outcome.total === 1 ? "" : "s"}`}
              detail={outcome.total === 0 && declaredNamespace ? "El documento declara un espacio de nombres por defecto (xmlns): en XPath 1.0 hay que usar //*[local-name()='libro']." : outcome.total > outcome.nodes.length ? `Se enseñan los primeros ${outcome.nodes.length}.` : undefined}
            />
            {outcome.nodes.length > 0 && (
              <DataTable
                caption="Nodos seleccionados, en orden del documento"
                columns={["Ruta", "Valor"]}
                rows={outcome.nodes.map((node, i) => ({
                  key: i,
                  cells: [
                    <code key="p" className="block text-left font-mono text-xs break-all">
                      {nodePath(node)}
                    </code>,
                    <span key="v" className="block text-left break-words">
                      {nodeValue(node) || <span className="text-muted-foreground">(vacío)</span>}
                    </span>,
                  ],
                }))}
              />
            )}
          </>
        ) : (
          <ResultCard
            peek={false}
            label={outcome.kind === "number" ? "Resultado numérico" : outcome.kind === "string" ? "Resultado de texto" : "Resultado lógico"}
            statement={<span className="font-mono text-sm break-all">{expression}</span>}
            value={outcome.kind === "string" ? `«${outcome.value}»` : outcome.kind === "boolean" ? (outcome.value ? "verdadero" : "falso") : String(outcome.value).replace(".", ",")}
          />
        )
      ) : (
        <Callout tone="warning">{outcome.error}</Callout>
      )}
      <StatGrid>
        <Stat label="Nodos coincidentes en el árbol" value={matches.ids.size + matches.attributes.size} />
        <Stat label="Elementos con atributos" value={countAttributed(tree.root)} />
      </StatGrid>
      <Steps title="Validar contra un esquema XSD">
        <SchemaValidation xml={xml} xsd={xsd} onXsd={onXsd} />
      </Steps>
      <Steps title="Ver el árbol DOM">
        {tree.root ? (
          <ul className="font-mono text-xs leading-6" aria-label="Árbol DOM del documento">
            <TreeItem node={tree.root} matches={matches} />
          </ul>
        ) : (
          <p>El documento no tiene elemento raíz.</p>
        )}
        {tree.truncated && <p className="text-muted-foreground">El documento es muy grande: se dibujan los primeros {tree.count} nodos.</p>}
      </Steps>
    </>
  )
}

function countAttributed(node: TreeNode | null): number {
  if (!node) return 0
  return (node.attrs.length ? 1 : 0) + node.children.reduce((sum, child) => sum + countAttributed(child), 0)
}

function TreeItem({ node, matches }: { node: TreeNode; matches: { ids: Set<number>; attributes: Set<string> } }) {
  const hit = matches.ids.has(node.id)
  if (node.kind !== "element") {
    const label = node.kind === "comment" ? `<!-- ${node.text.trim()} -->` : node.kind === "cdata" ? `<![CDATA[${node.text}]]>` : node.kind === "pi" ? `<?${node.name} ${node.text}?>` : `«${node.text.trim().replace(/\s+/g, " ")}»`
    return (
      <li className={cn("rounded px-1 break-words", hit && "bg-primary/20 font-semibold", node.kind !== "text" && "text-muted-foreground")}>
        <span className="mr-1.5 text-muted-foreground">{node.kind === "text" ? "texto" : node.kind}</span>
        {label}
      </li>
    )
  }
  return (
    <li>
      <span className={cn("rounded px-1", hit && "bg-primary/20 font-semibold")}>
        &lt;{node.name}
        {node.attrs.map((attr) => (
          <span key={attr.name} className={cn("ml-1.5 rounded px-0.5", matches.attributes.has(`${node.id}@${attr.name}`) && "bg-primary/20 font-semibold")}>
            <span className="text-sky-700 dark:text-sky-300">{attr.name}</span>=<span className="text-emerald-700 dark:text-emerald-300">&quot;{attr.value}&quot;</span>
          </span>
        ))}
        {node.children.length ? "" : "/"}&gt;
      </span>
      {node.children.length > 0 && (
        <ul className="ml-3 border-l pl-3">
          {node.children.map((child) => (
            <TreeItem key={child.id} node={child} matches={matches} />
          ))}
        </ul>
      )}
    </li>
  )
}

type Outcome = { xml: string; xsd: string; result: Validation } | { xml: string; xsd: string; error: string }

// El validador es libxml2 compilado a WebAssembly (~780 KB): se descarga al pulsar «Validar», no antes.
function SchemaValidation({ xml, xsd, onXsd }: { xml: string; xsd: string; onXsd: (value: string) => void }) {
  const [running, setRunning] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const current = outcome && outcome.xml === xml && outcome.xsd === xsd ? outcome : null

  const run = async () => {
    setRunning(true)
    try {
      const { validateXML } = await import("xmllint-wasm")
      setOutcome({ xml, xsd, result: await validateAgainstSchema(validateXML as unknown as ValidateFn, xml, xsd) })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      setOutcome({ xml, xsd, error: /schema|xsd|parser/i.test(detail) ? `El esquema no se puede leer: ${detail}` : detail })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-3">
      <TextAreaField label="Esquema XSD" value={xsd} onChange={onXsd} rows={12} hint="La validación la hace libxml2 en tu navegador (se descarga al pulsar el botón). Los mensajes salen en inglés. Los DTD no están disponibles." />
      <Button type="button" onClick={run} disabled={running} className="cursor-pointer">
        {running ? "Validando…" : "Validar el documento"}
      </Button>
      {current && "error" in current && <Callout tone="warning">{current.error}</Callout>}
      {current && "result" in current && (
        <div className="space-y-2" aria-live="polite">
          <p className={cn("rounded-lg border p-3 font-medium", current.result.valid ? "border-emerald-500/40 bg-emerald-500/8" : "border-destructive/40 bg-destructive/6")}>
            {current.result.valid ? "El documento es válido según el esquema." : `El documento no es válido: ${current.result.errors.length} error${current.result.errors.length === 1 ? "" : "es"}.`}
          </p>
          {current.result.errors.length > 0 && (
            <ul className="space-y-1 text-sm">
              {current.result.errors.map((error, i) => (
                <li key={i} className="rounded border px-2 py-1.5">
                  {error.line != null && <span className="mr-2 font-medium">Línea {error.line}:</span>}
                  <span className="break-words">{error.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {outcome && !current && <p className="text-xs text-muted-foreground">El documento o el esquema han cambiado: vuelve a validar.</p>}
    </div>
  )
}
