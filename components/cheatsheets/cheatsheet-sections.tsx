import { BookOpen, FlaskConical, Lightbulb, ListOrdered, Sigma, StickyNote, type LucideIcon } from "lucide-react"
import { RichText } from "@/components/rich-text/rich-text"
import { BLOCK_LABELS, sectionAnchor, type BlockType, type SectionDto } from "@/lib/cheatsheet"
import { cn } from "@/lib/utils"

// Estilo de cada tipo de bloque (#379): un borde de color a la izquierda, una etiqueta con icono y un tinte muy
// suave. El color es una pista, no la única: la etiqueta lleva siempre el nombre del tipo.
const BLOCK_STYLES: Record<BlockType, { icon: LucideIcon; box: string; label: string }> = {
  definition: { icon: BookOpen, box: "border-l-sky-600 bg-sky-50/60 dark:border-l-sky-400 dark:bg-sky-400/[0.06]", label: "text-sky-800 dark:text-sky-300" },
  theorem: { icon: Sigma, box: "border-l-violet-600 bg-violet-50/60 dark:border-l-violet-400 dark:bg-violet-400/[0.06]", label: "text-violet-800 dark:text-violet-300" },
  formula: { icon: FlaskConical, box: "border-l-emerald-600 bg-emerald-50/60 dark:border-l-emerald-400 dark:bg-emerald-400/[0.06]", label: "text-emerald-800 dark:text-emerald-300" },
  procedure: { icon: ListOrdered, box: "border-l-amber-600 bg-amber-50/60 dark:border-l-amber-400 dark:bg-amber-400/[0.06]", label: "text-amber-800 dark:text-amber-300" },
  example: { icon: Lightbulb, box: "border-l-rose-500 bg-rose-50/60 dark:border-l-rose-400 dark:bg-rose-400/[0.06]", label: "text-rose-800 dark:text-rose-300" },
  note: { icon: StickyNote, box: "border-l-zinc-400 bg-muted/50 dark:border-l-zinc-500", label: "text-muted-foreground" },
}

export function ChuletaBlock({ block }: { block: SectionDto["blocks"][number] }) {
  const style = BLOCK_STYLES[block.type] ?? BLOCK_STYLES.note
  const Icon = style.icon
  return (
    <div className={cn("mb-3 break-inside-avoid rounded-md border border-l-[3px] px-3 py-2.5", style.box)}>
      <p className={cn("mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide", style.label)}>
        <Icon className="size-3.5" aria-hidden="true" />
        {BLOCK_LABELS[block.type] ?? "Nota"}
      </p>
      {block.title && <p className="mb-1 text-sm font-semibold leading-snug">{block.title}</p>}
      <RichText content={block.content} className="text-[13.5px] leading-relaxed [&_.katex-display]:my-1.5 [&>*:last-child]:mb-0" />
    </div>
  )
}

// Las secciones de una chuleta: cada una con su título (ancla del índice) y sus bloques en columnas densas (1 en
// móvil, 2 y 3 según el ancho del propio contenedor, no el de la ventana: el menú lateral se come 256 px).
// Sin hooks: sirve en el servidor (chuletas PUBLIC en el HTML) y en el cliente.
export function ChuletaSections({ sections }: { sections: readonly SectionDto[] }) {
  return (
    <div className="cheatsheet-sections @container space-y-7">
      {sections.map((section, index) => (
        <section key={index} id={sectionAnchor(index)} className="scroll-mt-20">
          <h2 className="mb-3 border-b pb-1.5 text-lg font-semibold tracking-tight">{section.title}</h2>
          <div className="cheatsheet-blocks gap-4 @2xl:columns-2 @5xl:columns-3">
            {section.blocks.map((block, blockIndex) => (
              <ChuletaBlock key={blockIndex} block={block} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
