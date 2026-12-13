"use client";

import { useMemo } from "react";
import { ContentRow } from "@/components/content-row";
import { useAuth } from "@/contexts/auth-context";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { HOME_TOOLS_LIMIT, HOME_TOOLS_MOBILE, pickHomeTools, type HomeTool } from "@/lib/home-tools";
import { cn } from "@/lib/utils";

// Las 6 herramientas de Inicio (#463). El servidor pinta la selección fija (`featured`) y, con sesión,
// el cliente la cambia por las de tus asignaturas suscritas, turnándose. Recibe solo lo mínimo de cada
// herramienta (no el registro, que lleva todos los textos) y siempre pinta 6 filas: no salta nada.
export function HomeToolRows({
  tools,
  featured,
  subjectNameById,
}: {
  tools: HomeTool[];
  featured: string[];
  subjectNameById: Record<number, string>;
}) {
  const { isAuthenticated } = useAuth();
  const subscriptions = useMySubscriptions();

  const picked = useMemo(() => {
    const subscribed = isAuthenticated
      ? (subscriptions.data ?? []).map((s) => s.subject?.id).filter((id): id is number => id != null)
      : [];
    return pickHomeTools(tools, subscribed, featured, HOME_TOOLS_LIMIT);
  }, [isAuthenticated, subscriptions.data, tools, featured]);

  return (
    <ul className="grid list-none grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
      {picked.map((tool, index) => {
        const subjectId = tool.subjectIds[0];
        return (
          <li key={tool.slug} className={cn(index >= HOME_TOOLS_MOBILE && "max-md:hidden")}>
            <ContentRow
              href={`/herramientas/${tool.slug}`}
              kind="tool"
              title={tool.title}
              subjectId={subjectId}
              meta={subjectId != null ? (subjectNameById[subjectId] ?? "Estadística") : "Utilidad general"}
            />
          </li>
        );
      })}
    </ul>
  );
}
