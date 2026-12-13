import PDFCard from "@/components/pdf-card";
import BlogCard from "@/components/blog-card";
import { QuizCard } from "@/components/quiz-card";
import { CONTENT_TYPES } from "@/lib/content/registry";
import { formatPdfAuthors, type ContentItem } from "@/lib/content/types";
import { formatRecentDate } from "@/lib/utils";

// `actions`: controles de gestión del admin (modo edición), en la cabecera de la tarjeta.
export function ContentCard({ item, actions }: { item: ContentItem; actions?: React.ReactNode }) {
  return (
    <div className="h-full">
      {item.kind === "pdf" && (
        <PDFCard
          title={item.data.title}
          href={CONTENT_TYPES.pdf.href(item)}
          date={formatRecentDate(item.data.lastTimeEdited)}
          subjectId={item.data.subjectId}
          subjectName={item.data.subjectName}
          subjectUnitName={item.data.subjectUnitName}
          description={item.data.description}
          authors={formatPdfAuthors(item.data.authors)}
          viewCount={item.data.viewCount}
          rating={item.data.rating}
          keywords={item.data.keywords}
          actions={actions}
        />
      )}
      {item.kind === "quiz" && <QuizCard quiz={item.data} actions={actions} />}
      {item.kind === "blog" && (
        <BlogCard
          title={item.data.title}
          description={item.data.description}
          date={item.data.date}
          estimatedReadTime={item.data.estimatedReadTime}
          link={item.data.slug}
          subject={item.data.subject}
        />
      )}
    </div>
  );
}

export default ContentCard;
