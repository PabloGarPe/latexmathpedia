import { grammarLines, type Grammar } from "@/lib/tools/grammar/cfg"

// Una gramática escrita como en los apuntes: una línea por no terminal con sus alternativas.
export function GrammarBlock({ grammar, label }: { grammar: Grammar; label: string }) {
  const lines = grammarLines(grammar)
  return (
    <pre aria-label={label} className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-[13px] leading-relaxed">
      {lines.length === 0 ? "(sin producciones)" : lines.join("\n")}
    </pre>
  )
}
