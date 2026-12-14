"use client"

import { Button } from "@/components/ui/button"

// Botones para escribir símbolos que no están en el teclado (∧, →, ε…): añaden el símbolo al final del campo.
export function SymbolButtons({ symbols, onInsert, label }: { symbols: readonly { symbol: string; title: string }[]; onInsert: (symbol: string) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {symbols.map(({ symbol, title }) => (
        <Button key={symbol} type="button" variant="outline" size="sm" title={title} aria-label={title} onClick={() => onInsert(symbol)} className="h-8 min-w-8 cursor-pointer px-2 font-mono">
          {symbol}
        </Button>
      ))}
    </div>
  )
}
