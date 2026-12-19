// Simulacros de examen (#390, backend#161): límites, reloj, temas más flojos y la sesión en curso.
// Lógica pura, sin React ni red.
import type { SimulationTopicResultDto } from "./api/simulations.ts";
import type { QuestionForAttemptDto } from "./api/quizzes.ts";

export const SIMULATION_MIN_QUESTIONS = 10;
export const SIMULATION_MAX_QUESTIONS = 50;
export const SIMULATION_DEFAULT_QUESTIONS = 20;
export const SIMULATION_MIN_MINUTES = 1;
export const SIMULATION_MAX_MINUTES = 180;
// Atajos para el tiempo límite (el campo admite cualquier valor de 1 a 180).
export const SIMULATION_TIME_PRESETS = [30, 60, 90, 120] as const;
export const SIMULATION_QUESTION_PRESETS = [10, 20, 30, 50] as const;

// El simulacro no se corrige como un cuestionario normal: no cuenta para clasificaciones ni ligas.
export const SIMULATION_NOT_COUNTED = "El simulacro no cuenta para la clasificación ni para la liga.";

// Parámetros fijados por un paso de la ruta de estudio (#460): el simulacro llega con el formulario ya rellenado.
export type SimulationPreset = { questionCount: number; timeLimitMinutes: number | null };

export function simulationHref(subjectId: number, preset?: { questionCount?: number | null; timeLimitMinutes?: number | null }) {
  const base = `/asignaturas/${subjectId}/simulacro`;
  if (preset?.questionCount == null) return base;
  const params = new URLSearchParams({ preguntas: String(preset.questionCount) });
  if (preset.timeLimitMinutes != null) params.set("minutos", String(preset.timeLimitMinutes));
  return `${base}?${params.toString()}`;
}

const inRange = (value: string | null, min: number, max: number) => {
  if (value == null || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= min && n <= max ? n : null;
};

// Lo contrario de `simulationHref`: sin `preguntas` válidas no hay preajuste; sin `minutos` válidos, sin límite de tiempo.
export function parseSimulationPreset(questions: string | null, minutes: string | null): SimulationPreset | undefined {
  const questionCount = inRange(questions, SIMULATION_MIN_QUESTIONS, SIMULATION_MAX_QUESTIONS);
  if (questionCount == null) return undefined;
  return { questionCount, timeLimitMinutes: inRange(minutes, SIMULATION_MIN_MINUTES, SIMULATION_MAX_MINUTES) };
}

// Tiempo razonable para n preguntas: minuto y medio cada una, redondeado a múltiplos de 5 y dentro de los límites.
export function suggestedMinutes(questionCount: number): number {
  const raw = Math.round((questionCount * 1.5) / 5) * 5;
  return Math.min(Math.max(raw, 5), SIMULATION_MAX_MINUTES);
}

// «45 min», «1 h», «1 h 30 min».
export function durationLabel(minutes: number | null | undefined): string {
  if (minutes == null) return "Sin límite";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

// Milisegundos que quedan hasta `deadline` (nunca negativos). `deadline` nulo = sin límite.
export function remainingMs(deadline: number | null, now: number): number | null {
  return deadline == null ? null : Math.max(0, deadline - now);
}

// «12:05» o «1:02:05». Redondea hacia arriba: con 400 ms por delante aún se ve «0:01».
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

export type ClockTone = "ok" | "warn" | "danger";

// Aviso visual: ámbar en los últimos 5 minutos, rojo en el último.
export function clockTone(ms: number): ClockTone {
  if (ms <= 60_000) return "danger";
  if (ms <= 5 * 60_000) return "warn";
  return "ok";
}

// Aciertos de un tema sobre 0-100, o null si no tuvo preguntas.
export function topicRate(topic: Pick<SimulationTopicResultDto, "totalQuestions" | "correctAnswers">): number | null {
  const total = topic.totalQuestions ?? 0;
  return total > 0 ? ((topic.correctAnswers ?? 0) / total) * 100 : null;
}

export const topicName = (topic: Pick<SimulationTopicResultDto, "subjectUnitName">) => topic.subjectUnitName?.trim() || "Sin tema";

// Los temas más flojos: los de menor porcentaje de aciertos entre los que no se sacaron al 100 %. Solo los
// que tienen tema (son los que se pueden enlazar); a igualdad, el que tuvo más preguntas.
export function weakestTopics(topics: SimulationTopicResultDto[] | undefined, max = 3) {
  return (topics ?? [])
    .flatMap((topic) => {
      const rate = topicRate(topic);
      return topic.subjectUnitId != null && rate != null && rate < 100 ? [{ topic, rate }] : [];
    })
    .sort((a, b) => a.rate - b.rate || (b.topic.totalQuestions ?? 0) - (a.topic.totalQuestions ?? 0))
    .slice(0, max);
}

// Apuntes y cuestionarios de un tema, para enlazarlos desde el resultado. Los PDF se limitan a `max`
// (los más vistos primero); `total` dice cuántos hay.
type WithUnit = { id?: number; name?: string; subjectUnit?: { id?: number } | null };
export function materialOfUnit<P extends WithUnit & { viewCount?: number }, Q extends WithUnit>(
  unitId: number,
  pdfs: P[] | undefined,
  quizzes: Q[] | undefined,
  max = 2,
) {
  const pdfsOfUnit = (pdfs ?? []).filter((pdf) => pdf.id != null && pdf.subjectUnit?.id === unitId);
  const quizzesOfUnit = (quizzes ?? []).filter((quiz) => quiz.id != null && quiz.subjectUnit?.id === unitId);
  return {
    pdfs: [...pdfsOfUnit].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0)).slice(0, max),
    pdfTotal: pdfsOfUnit.length,
    quizzes: quizzesOfUnit.slice(0, max),
    quizTotal: quizzesOfUnit.length,
  };
}

// Enlace al tema dentro de la ficha de la asignatura (la ficha abre el tema de `?unit=`).
export const unitHref = (subjectId: number, unitId: number) => `/asignaturas/${subjectId}?unit=${unitId}`;

// Los temas elegidos van al back; todos (o ninguno) = sin filtro.
export function buildStartBody(input: {
  subjectId: number;
  unitIds: number[];
  allUnits: number;
  questionCount: number;
  timeLimitMinutes: number | null;
}) {
  const subset = input.unitIds.length > 0 && input.unitIds.length < input.allUnits;
  return {
    subjectId: input.subjectId,
    ...(subset ? { subjectUnitIds: input.unitIds } : {}),
    questionCount: input.questionCount,
    ...(input.timeLimitMinutes != null ? { timeLimitMinutes: input.timeLimitMinutes } : {}),
  };
}

// ---- Simulacro en curso (sessionStorage) -------------------------------------------------------
// El back no tiene un GET del simulacro empezado: si se recarga la pestaña, las preguntas y las
// respuestas dadas se perderían con el reloj corriendo. Se guardan aquí. `deadline` es el instante
// (reloj del navegador) en que acaba: se calcula al empezar con la duración que dice el servidor,
// así que no depende de que los dos relojes vayan a la par.

export type SimulationSession = {
  simulationId: number;
  subjectId: number;
  deadline: number | null;
  timeLimitMinutes: number | null;
  questions: QuestionForAttemptDto[];
  answers: Record<number, number>;
};

export const sessionKey = (subjectId: number) => `simulation:${subjectId}`;

export function deadlineFrom(
  startedAt: string | undefined,
  expiresAt: string | null | undefined,
  now: number,
): number | null {
  if (!expiresAt) return null;
  const duration = Date.parse(expiresAt) - Date.parse(startedAt ?? "");
  return Number.isFinite(duration) && duration > 0 ? now + duration : Date.parse(expiresAt);
}

export function parseSession(raw: string | null, subjectId: number): SimulationSession | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SimulationSession> | null;
    if (
      !value ||
      value.subjectId !== subjectId ||
      !Number.isInteger(value.simulationId) ||
      !Array.isArray(value.questions) ||
      value.questions.length === 0 ||
      !(value.deadline === null || Number.isFinite(value.deadline)) ||
      typeof value.answers !== "object" ||
      value.answers === null
    ) {
      return null;
    }
    return {
      simulationId: value.simulationId as number,
      subjectId,
      deadline: value.deadline ?? null,
      timeLimitMinutes: value.timeLimitMinutes ?? null,
      questions: value.questions,
      answers: value.answers as Record<number, number>,
    };
  } catch {
    return null;
  }
}
