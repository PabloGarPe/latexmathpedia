import { RichText } from "@/components/rich-text/rich-text"
import { TOOL_COLUMNS } from "@/components/tools/tool-layout"
import { cn } from "@/lib/utils"
import type { ToolSection } from "@/lib/tools/registry"

// Texto propio de cada herramienta, pintado en el servidor: una fila por apartado, con el título en la
// columna de los datos y el contenido en la de los resultados.
export function ToolExplanation({ sections }: { sections: readonly ToolSection[] }) {
  return (
    <article className="divide-y border-y">
      {sections.map((section) => (
        <section key={section.title} className={cn(TOOL_COLUMNS, "gap-y-2 py-6")}>
          <h2 className="text-lg font-semibold">{section.title}</h2>
          <RichText
            content={section.body}
            variant="full"
            // `!`: globals.css fuerza la barra de scroll en las fórmulas, también cuando caben.
            className="max-w-[75ch] text-sm leading-relaxed [&_.katex-display]:overflow-x-auto! [&_.katex-display]:py-1"
          />
        </section>
      ))}
    </article>
  )
}
