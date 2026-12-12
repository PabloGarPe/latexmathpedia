"use client";

import Link from "next/link";
import { getSubjectTheme } from "@/lib/subject-theme";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { formatDate } from "@/lib/utils";

interface BlogCardProps {
  title: string;
  description: string;
  date: string;
  estimatedReadTime: string;
  tags: string[];
  link: string;
  // Asignatura del post (frontmatter); con `subjectId` se pinta con su color.
  subject?: string;
  subjectId?: number;
}

const MAX_TAGS = 2;

export default function BlogCard({
  title,
  description,
  date,
  estimatedReadTime,
  tags,
  link,
  subject,
  subjectId,
}: BlogCardProps) {
  // La asignatura ya va como antetítulo: no se repite entre las etiquetas.
  const visibleTags = tags.filter((tag) => tag.toLowerCase() !== subject?.toLowerCase());

  const { isAdmin } = useAuth();
  
  return (
    <Link href={`/dashboard/blog/${link}`} className="group block h-full">
      <Card className="flex flex-col h-full transition-all duration-200 hover:shadow-md hover:scale-102">
        <CardHeader className="p-4 pb-0">
            {subject && (
              <span
                className={cn(
                  "mb-1 w-fit max-w-full truncate rounded-full px-2 py-0.5 text-xs font-medium",
                  subjectId != null ? getSubjectTheme(subjectId).chip : "bg-muted text-muted-foreground",
                )}
              >
                {subject}
              </span>
            )}
            <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors duration-200">
              {title}
            </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2 grow">
          <p className="text-sm text-muted-foreground line-clamp-2">
            {description}
          </p>
        </CardContent>
        <CardFooter className="p-4 pt-0 flex flex-col items-start gap-2">
          <div className="flex flex-wrap gap-1">
            {visibleTags.slice(0, MAX_TAGS).map((tag) => (
              <Badge key={tag} variant="secondary" className="font-normal text-xs">
                {tag}
              </Badge>
            ))}
            {visibleTags.length > MAX_TAGS && (
              <Badge variant="outline" className="font-normal text-xs" title={visibleTags.slice(MAX_TAGS).join(", ")}>
                +{visibleTags.length - MAX_TAGS}
              </Badge>
            )}
          </div>
          <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
            <span>{formatDate(date)}</span>
            <span>{estimatedReadTime} de lectura</span>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
