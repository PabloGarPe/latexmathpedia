"use client";

import { EyeOff, ListChecks, Users } from "lucide-react";
import { ResourceCard } from "@/components/resource-card";
import { Badge } from "@/components/ui/badge";
import { QuizDifficultyBadge } from "@/components/ui/quiz-difficulty-badge";
import type { QuizDto } from "@/lib/api/quizzes";
import { formatCompactCount, formatRecentDate } from "@/lib/utils";

// Misma estructura que la tarjeta de PDF (ResourceCard); el icono indica el tipo. Cuenta envíos de
// todos los usuarios (no personas distintas), de ahí "intentos" en el copy.
export function QuizCard({ quiz, actions }: { quiz: QuizDto; actions?: React.ReactNode }) {
  const attempts = quiz.attemptCount ?? 0;
  // Solo el admin recibe cuestionarios ocultos: se distinguen de los publicados.
  const hidden = quiz.visible === false;
  return (
    <ResourceCard
      href={`/dashboard/quizzes/${quiz.id}`}
      icon={ListChecks}
      kind="Cuestionario"
      title={quiz.name ?? ""}
      subjectId={quiz.subject?.id}
      subjectName={quiz.subject?.name}
      subjectUnitName={quiz.subjectUnit?.name}
      description={quiz.description}
      dimmed={hidden}
      actions={actions}
      badges={
        hidden && (
          <Badge variant="secondary" className="shrink-0 gap-1">
            <EyeOff className="h-3 w-3" />
            Oculto
          </Badge>
        )
      }
      footer={
        <>
          <QuizDifficultyBadge difficulty={quiz.difficulty} />
          <span className="inline-flex shrink-0 items-center gap-1" title={`${attempts} en total`}>
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {formatCompactCount(attempts)} {attempts === 1 ? "intento" : "intentos"}
            </span>
          </span>
          <span className="shrink-0">{formatRecentDate(quiz.lastTimeEdited)}</span>
        </>
      }
    />
  );
}
