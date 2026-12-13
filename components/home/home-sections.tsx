import type { ReactNode } from "react";
import Link from "next/link";
import { HomeToolRows } from "@/components/home/home-tools";
import { type HomeTool } from "@/lib/home-tools";
import {
  type HomeBlogItem,
  type HomeNewsItem,
  type HomeTopItem,
} from "@/lib/home";
import { getSubjectTheme } from "@/lib/subject-theme";
import { cn, formatCompactCount, formatRecentDate } from "@/lib/utils";

// Bloques de la portada (#348) sin estado ni hooks: sirven igual desde el servidor y desde los
// componentes cliente (las novedades personales reutilizan `NewsList`).

const KIND_LABEL: Record<HomeNewsItem["kind"], string> = {
  pdf: "Apunte",
  quiz: "Cuestionario",
  post: "Artículo",
};

export function SectionHeader({
  title,
  href,
  linkLabel = "Ver todo →",
  as: Heading = "h2",
  note,
  className,
}: {
  title: ReactNode;
  // Texto gris junto al título (no en el móvil).
  note?: ReactNode;
  href?: string;
  linkLabel?: ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <div className="flex min-w-0 items-baseline gap-3">
        <Heading className="text-[19px] font-semibold md:text-xl">{title}</Heading>
        {note && <span className="text-sm text-muted-foreground max-md:hidden">{note}</span>}
      </div>
      {href && (
        <Link href={href} className="text-[13px] text-muted-foreground hover:text-foreground md:text-sm">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

const LIST_BOX = "m-0 list-none overflow-hidden rounded-xl border p-0 *:not-last:border-b";
const ROW_LINK = "flex gap-3 px-3.5 py-2.5 hover:bg-muted/50";

// Lista mezclada de apuntes, cuestionarios y artículos. En el móvil, cuatro filas y sin fecha.
export function NewsList({ items, ariaLabel }: { items: HomeNewsItem[]; ariaLabel: string }) {
  return (
    <ul aria-label={ariaLabel} className={LIST_BOX}>
      {items.map((item, index) => (
        <li key={item.key} className={index >= 4 ? "max-md:hidden" : undefined}>
          <Link href={item.href} className={cn(ROW_LINK, "flex-col gap-0.5 md:flex-row md:items-center")}>
            <span className="text-xs text-muted-foreground md:w-23 md:shrink-0 md:font-medium md:text-foreground/80">
              {KIND_LABEL[item.kind]}
              {item.subject && <span className="md:hidden"> · {item.subject}</span>}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{item.title}</span>
              {item.subject && <span className="text-xs text-muted-foreground max-md:hidden">{item.subject}</span>}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground max-md:hidden">{formatRecentDate(item.date)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Top numerado. En el móvil, tres filas y las vistas junto a la asignatura.
export function TopList({ items }: { items: HomeTopItem[] }) {
  return (
    <ol aria-label="Apuntes más vistos" className={LIST_BOX}>
      {items.map((item, index) => (
        <li key={item.id} className={index >= 3 ? "max-md:hidden" : undefined}>
          <Link href={`/apuntes/${item.id}`} className={cn(ROW_LINK, "items-center gap-3.5 max-md:items-start")}>
            <span className="w-4.5 shrink-0 font-mono text-sm text-muted-foreground">{index + 1}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium">{item.title}</span>
              <span className="text-xs text-muted-foreground">
                {item.subject}
                <span className="md:hidden">
                  {item.subject ? " · " : ""}
                  {formatCompactCount(item.views)} vistas
                </span>
              </span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground max-md:hidden">
              {formatCompactCount(item.views)} vistas
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

// Herramientas interactivas (#380, #463): seis filas (la selección fija o, con sesión, las de tus
// asignaturas, en `HomeToolRows`) y un chip por área que lleva a su sección de `/herramientas` (#474).
export function ToolsSection({
  tools,
  featured,
  areas,
  total,
  subjectNameById,
}: {
  tools: HomeTool[];
  featured: string[];
  areas: { category: string; label: string; count: number }[];
  total: number;
  subjectNameById: Record<number, string>;
}) {
  return (
    <section aria-labelledby="home-tools-title" className="flex flex-col gap-3.5">
      <SectionHeader
        title={<span id="home-tools-title">Herramientas</span>}
        note="Funcionan en tu navegador, sin cuenta"
        href="/herramientas"
        linkLabel={`Ver las ${total} →`}
      />
      <HomeToolRows tools={tools} featured={featured} subjectNameById={subjectNameById} />
      <nav aria-label="Herramientas por área" className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted-foreground">Por área:</span>
        {areas.map((area) => (
          <Link
            key={area.category}
            href={`/herramientas#area-${area.category}`}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:bg-muted/60"
          >
            {area.label}
            <span className="text-xs tabular-nums text-muted-foreground">{area.count}</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

// Los últimos artículos del blog. En el móvil, solo el primero.
export function BlogSection({ items, total }: { items: HomeBlogItem[]; total: number }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="home-blog-title" className="flex flex-col gap-3.5">
      <SectionHeader
        title={<span id="home-blog-title">Del blog</span>}
        href="/blog"
        linkLabel={`${total} ${total === 1 ? "artículo" : "artículos"} →`}
      />
      <ul className="grid list-none gap-3 md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
        {items.map((post, index) => (
          <li key={post.slug} className={index >= 1 ? "max-md:hidden" : undefined}>
            <Link
              href={`/blog/${post.slug}`}
              className="flex h-full flex-col gap-1.5 rounded-xl border p-3.5 hover:bg-muted/50 md:p-4"
            >
              {post.subject && (
                <span
                  className={cn(
                    "text-xs font-medium",
                    post.subjectId != null ? getSubjectTheme(post.subjectId).text : "text-muted-foreground",
                  )}
                >
                  {post.subject}
                </span>
              )}
              <span className="leading-snug font-semibold">{post.title}</span>
              <span className="text-[13px] leading-normal text-muted-foreground">{post.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Pie del catálogo: los tres listados completos.
export function CatalogLinks({ counts }: { counts: { pdfs: number; quizzes: number; subjects: number } }) {
  const links: [string, string, number][] = [
    ["/apuntes", "Todos los apuntes", counts.pdfs],
    ["/cuestionarios", "Todos los cuestionarios", counts.quizzes],
    ["/asignaturas", "Todas las asignaturas", counts.subjects],
  ];
  return (
    <nav
      aria-label="Catálogo completo"
      className="grid gap-2 border-t pt-7 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-3"
    >
      {links.map(([href, label, count]) => (
        <Link
          key={href}
          href={href}
          className="flex min-h-12 items-center justify-between rounded-[10px] bg-muted px-4 font-medium hover:bg-muted/70 md:min-h-11"
        >
          {label}
          <span className="text-muted-foreground">{count > 0 ? `${count} →` : "→"}</span>
        </Link>
      ))}
    </nav>
  );
}
