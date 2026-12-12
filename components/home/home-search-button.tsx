"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { OPEN_SEARCH_EVENT } from "@/lib/search";

// Buscador grande de la portada: no busca por sí mismo, abre el buscador global (el mismo del
// header y de Ctrl K).
export function HomeSearchButton() {
  const [isMac, setIsMac] = useState(false);
  useEffect(() => setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent)), []);

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
      aria-keyshortcuts="Control+K Meta+K"
      className="flex min-h-12 w-full cursor-pointer items-center gap-2.5 rounded-xl border bg-background px-3.5 text-left text-[15px] text-muted-foreground shadow-xs transition-colors hover:bg-muted/40 sm:px-4 sm:text-base md:py-3.5"
    >
      <Search className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="flex-1 truncate">
        <span className="sm:hidden">Busca asignatura, tema o apunte</span>
        <span className="max-sm:hidden">Busca una asignatura, un tema o un apunte</span>
      </span>
      <kbd className="pointer-events-none rounded border bg-muted px-1.5 font-mono text-xs max-sm:hidden">
        {isMac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}
