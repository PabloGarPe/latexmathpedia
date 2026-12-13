"use client";

import { BookOpen } from "lucide-react";
import { ResourceCard } from "@/components/resource-card";
import { formatDate } from "@/lib/utils";

interface BlogCardProps {
  title: string;
  description: string;
  date: string;
  estimatedReadTime: string;
  link: string;
  // Asignatura del post (frontmatter); con `subjectId` se pinta con su color.
  subject?: string;
  subjectId?: number;
}

// Artículo del blog (#368): la misma tarjeta que apuntes y tests, con la hojita de artículo. Las
// etiquetas ya no salen en la tarjeta (siguen en el post).
export default function BlogCard({ title, description, date, estimatedReadTime, link, subject, subjectId }: BlogCardProps) {
  return (
    <ResourceCard
      href={`/blog/${link}`}
      kind="blog"
      title={title}
      subjectId={subjectId}
      kicker={subject ? `Blog · ${subject}` : "Blog"}
      description={description}
      date={formatDate(date)}
      verb={
        <>
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Leer artículo
        </>
      }
      aside={<span>{estimatedReadTime} de lectura</span>}
    />
  );
}
