"use client";

import { ArrowRight } from "lucide-react";
import { ResourceCard } from "@/components/resource-card";
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge";
import type { QuizDto } from "@/lib/api/quizzes";
import { formatCompactCount, formatRecentDate } from "@/lib/utils";

// Tarjeta de test (#368): teñida con el color de la asignatura y barra sólida «Hacer test →». Cuenta
// envíos de todos los usuarios (no personas distintas), de ahí "intentos" en el copy. La dificultad
// va como texto, no como el badge de color.
export function QuizCard({ quiz, actions }: { quiz: QuizDto; actions?: React.ReactNode }) {
  const attempts = quiz.attemptCount ?? 0;
  const difficulty = quiz.difficulty ? DIFFICULTY_LABEL[quiz.difficulty] ?? quiz.difficulty : null;
  const attemptsLabel = attempts === 0 ? "sin intentos aún" : `${formatCompactCount(attempts)} ${attempts === 1 ? "intento" : "intentos"}`;
  return (
    <ResourceCard
      href={`/cuestionarios/${quiz.id}`}
      kind="quiz"
      title={quiz.name ?? ""}
      subjectId={quiz.subject?.id}
      kicker={[quiz.subject?.name, quiz.subjectUnit?.name].filter(Boolean).join(" · ")}
      description={quiz.description}
      date={formatRecentDate(quiz.lastTimeEdited)}
      // Solo el admin recibe cuestionarios ocultos: se distinguen de los publicados.
      hidden={quiz.visible === false}
      keywords={quiz.keywords}
      actions={actions}
      verb={
        <>
          Hacer test
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </>
      }
      fill={<span title={`${attempts} en total`}>{[difficulty, attemptsLabel].filter(Boolean).join(" · ")}</span>}
    />
  );
}
