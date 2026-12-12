import {
  Award,
  BookOpen,
  CheckCheck,
  Flame,
  GraduationCap,
  ListChecks,
  Medal,
  MessageSquare,
  Star,
  ThumbsUp,
  Trophy,
  UserCheck,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { BadgeDto, UserBadgesDto } from "@/lib/api/badges";

// Insignias (backend#87). El back solo manda el `code` y la `metric`: icono, nombre y frases los
// pone el front. Se agrupan por FAMILIA (la métrica: «cuestionarios completados» con sus niveles) y
// el nivel dentro de la familia (bronce, plata…) sale del orden de umbrales. Como el catálogo del back
// crecerá, todo tiene fallback para métricas nuevas. Lógica pura, sin React.

export const BADGES_HREF = "/perfil/insignias";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString("es-ES")} mil` : String(n));

type FamilyDef = {
  name: string;
  icon: LucideIcon;
  // Lo que se cuenta, en plural: «14 de 50 cuestionarios completados».
  unit: string;
  // Qué hay que hacer para el umbral n.
  phrase: (n: number) => string;
  // Lo conseguido al llegar a n (aviso): «10 cuestionarios completados».
  got: (n: number) => string;
  // Lo que falta, ya con el verbo: «completa 4 cuestionarios más».
  remaining: (n: number) => string;
};

const FAMILIES: Record<string, FamilyDef> = {
  QUIZZES_COMPLETED: {
    name: "Cuestionarios",
    icon: ListChecks,
    unit: "cuestionarios completados",
    phrase: (n) => `Completa ${n} cuestionarios sin dejar preguntas en blanco.`,
    got: (n) => `${n} ${plural(n, "cuestionario completado", "cuestionarios completados")}`,
    remaining: (n) => `completa ${n} ${plural(n, "cuestionario", "cuestionarios")} más`,
  },
  PERFECT_QUIZZES: {
    name: "Sin un fallo",
    icon: Star,
    unit: "cuestionarios perfectos",
    phrase: (n) => `Saca un 10 en ${n} cuestionarios.`,
    got: (n) => `${n} ${plural(n, "cuestionario perfecto", "cuestionarios perfectos")}`,
    remaining: (n) => `saca un 10 en ${n} ${plural(n, "cuestionario", "cuestionarios")} más`,
  },
  CORRECT_ANSWERS: {
    name: "Respuestas correctas",
    icon: CheckCheck,
    unit: "respuestas correctas",
    phrase: (n) => `Acierta ${fmt(n)} preguntas en total.`,
    got: (n) => `${fmt(n)} respuestas correctas`,
    remaining: (n) => `acierta ${fmt(n)} ${plural(n, "pregunta", "preguntas")} más`,
  },
  BEST_STREAK: {
    name: "Racha de aciertos",
    icon: Zap,
    unit: "aciertos seguidos, tu mejor racha",
    phrase: (n) => `Acierta ${n} preguntas seguidas, sin fallos ni en blanco.`,
    got: (n) => `${n} aciertos seguidos`,
    remaining: (n) => `encadena ${n} ${plural(n, "acierto", "aciertos")} más`,
  },
  STUDY_STREAK: {
    name: "Racha de estudio",
    icon: Flame,
    unit: "días seguidos, tu mejor racha",
    phrase: (n) => `Estudia ${n} días seguidos.`,
    got: (n) => `${n} días seguidos estudiando`,
    remaining: (n) => `estudia ${n} ${plural(n, "día", "días")} más seguidos`,
  },
  SUBJECTS_COMPLETED: {
    name: "Asignatura completa",
    icon: GraduationCap,
    unit: "asignaturas completas",
    phrase: (n) => (n === 1 ? "Haz todos los cuestionarios de una asignatura." : `Haz todos los cuestionarios de ${n} asignaturas.`),
    got: (n) => `${n} ${plural(n, "asignatura completa", "asignaturas completas")}`,
    remaining: (n) => `completa ${n} ${plural(n, "asignatura", "asignaturas")} más`,
  },
  PDFS_VIEWED: {
    name: "Lector",
    icon: BookOpen,
    unit: "apuntes distintos abiertos",
    phrase: (n) => `Abre ${n} apuntes distintos.`,
    got: (n) => `${n} ${plural(n, "apunte abierto", "apuntes abiertos")}`,
    remaining: (n) => `abre ${n} ${plural(n, "apunte", "apuntes")} más`,
  },
  COMMENTS_PUBLISHED: {
    name: "Comentarista",
    icon: MessageSquare,
    unit: "comentarios publicados",
    phrase: (n) => `Publica ${n} comentarios en los apuntes.`,
    got: (n) => `${n} ${plural(n, "comentario publicado", "comentarios publicados")}`,
    remaining: (n) => `publica ${n} ${plural(n, "comentario", "comentarios")} más`,
  },
  PDF_VOTES: {
    name: "Valoraciones",
    icon: ThumbsUp,
    unit: "apuntes votados",
    phrase: (n) => `Vota ${n} apuntes.`,
    got: (n) => `${n} ${plural(n, "apunte votado", "apuntes votados")}`,
    remaining: (n) => `vota ${n} ${plural(n, "apunte", "apuntes")} más`,
  },
  LEAGUE_PODIUMS: {
    name: "Podio de liga",
    icon: Medal,
    unit: "podios en ligas mensuales",
    phrase: (n) => (n === 1 ? "Queda entre los tres primeros de una liga mensual." : `Queda ${n} veces en el podio de una liga.`),
    got: (n) => `${n} ${plural(n, "podio de liga", "podios de liga")}`,
    remaining: (n) => `consigue ${n} ${plural(n, "podio", "podios")} más`,
  },
  LEAGUE_WINS: {
    name: "Campeón de liga",
    icon: Trophy,
    unit: "ligas ganadas",
    phrase: (n) => (n === 1 ? "Gana una liga mensual." : `Gana ${n} ligas mensuales.`),
    got: (n) => `${n} ${plural(n, "liga ganada", "ligas ganadas")}`,
    remaining: (n) => `gana ${n} ${plural(n, "liga", "ligas")} más`,
  },
  PROFILE_COMPLETED: {
    name: "Perfil completo",
    icon: UserCheck,
    unit: "perfil completado",
    phrase: () => "Completa tu perfil.",
    got: () => "Perfil completado",
    remaining: () => "completa tu perfil",
  },
};

// Métrica que el front aún no conoce: icono genérico y frases neutras.
const FALLBACK: FamilyDef = {
  name: "Insignia",
  icon: Award,
  unit: "",
  phrase: (n) => `Llega a ${fmt(n)}.`,
  got: (n) => `Llegar a ${fmt(n)}`,
  remaining: (n) => `te faltan ${fmt(n)}`,
};

// Niveles dentro de una familia, por orden de umbral. Los nombres podrían cambiar: salen de aquí.
export const BADGE_TIERS = [
  {
    name: "Bronce",
    chip: "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300",
    bar: "bg-orange-600",
  },
  { name: "Plata", chip: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/25 dark:text-zinc-200", bar: "bg-zinc-500" },
  { name: "Oro", chip: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300", bar: "bg-amber-600" },
  { name: "Platino", chip: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300", bar: "bg-cyan-600" },
] as const;

// Lo que aún no se tiene: gris con borde discontinuo (se ve, no se oculta, para saber qué hay que hacer).
export const LOCKED_CHIP = "border border-dashed border-border bg-background text-muted-foreground";
export const DONE_BAR = "bg-green-600";

export const tierStyle = (index: number) => BADGE_TIERS[Math.min(Math.max(index, 0), BADGE_TIERS.length - 1)];

export type BadgeTierInfo = {
  badge: BadgeDto;
  // Posición en la familia (0 = el umbral más bajo).
  index: number;
  name: string;
  unlocked: boolean;
};

export type BadgeFamily = {
  metric: string;
  name: string;
  icon: LucideIcon;
  unit: string;
  tiers: BadgeTierInfo[];
  // Valor actual de la métrica del usuario (sin tope).
  current: number;
  unlockedCount: number;
  // El nivel más alto conseguido y el siguiente por conseguir (null si no hay).
  top: BadgeTierInfo | null;
  next: BadgeTierInfo | null;
  done: boolean;
  // Una familia de un solo umbral no tiene niveles: solo «Conseguida».
  single: boolean;
};

const defOf = (metric: string) => FAMILIES[metric] ?? FALLBACK;

export const badgePhrase = (metric: string, threshold: number) => defOf(metric).phrase(threshold);

// Agrupa el catálogo por métrica, en el orden en que aparece, con los niveles por umbral.
export function groupBadges(badges: BadgeDto[] | undefined): BadgeFamily[] {
  const byMetric = new Map<string, BadgeDto[]>();
  for (const badge of badges ?? []) {
    const metric = badge.metric ?? "UNKNOWN";
    byMetric.set(metric, [...(byMetric.get(metric) ?? []), badge]);
  }

  return [...byMetric.entries()].map(([metric, items]) => {
    const def = defOf(metric);
    const sorted = [...items].sort((a, b) => (a.threshold ?? 0) - (b.threshold ?? 0));
    const single = sorted.length === 1;
    const tiers = sorted.map((badge, index): BadgeTierInfo => ({
      badge,
      index,
      name: single ? "Conseguida" : tierStyle(index).name,
      unlocked: badge.unlocked === true,
    }));
    const unlocked = tiers.filter((tier) => tier.unlocked);
    return {
      metric,
      name: def.name,
      icon: def.icon,
      unit: def.unit,
      tiers,
      current: Math.max(0, ...sorted.map((badge) => badge.current ?? 0)),
      unlockedCount: unlocked.length,
      top: unlocked.at(-1) ?? null,
      next: tiers.find((tier) => !tier.unlocked) ?? null,
      done: unlocked.length === tiers.length,
      single,
    };
  });
}

export const nextPhrase = (family: BadgeFamily) =>
  family.next ? badgePhrase(family.metric, family.next.badge.threshold ?? 0) : "Has conseguido todos los niveles.";

// «14 de 50 cuestionarios completados».
export function progressText(family: BadgeFamily) {
  if (!family.next) return family.single ? "Hecho" : `${fmt(family.current)} ${family.unit}`.trim();
  const target = family.next.badge.threshold ?? 0;
  return `${fmt(Math.min(family.current, target))} de ${fmt(target)}${family.unit ? ` ${family.unit}` : ""}`;
}

// Porcentaje hacia el siguiente nivel (mínimo 3 % para que se vea algo de barra; 100 si está completa).
export function progressPercent(family: BadgeFamily) {
  if (!family.next) return 100;
  const target = family.next.badge.threshold ?? 0;
  if (target <= 0) return 0;
  return Math.min(100, Math.max(family.current > 0 ? 3 : 0, Math.round((100 * family.current) / target)));
}

export const formatThreshold = fmt;

// «Oro · +50 pts» o «+10 pts» (familia de un solo umbral).
export function nextPointsText(family: BadgeFamily) {
  if (!family.next) return "Completa";
  const points = `+${family.next.badge.points ?? 0} pts`;
  return family.single ? points : `${family.next.name} · ${points}`;
}

export function tierText(family: BadgeFamily) {
  if (!family.top) return "Aún no la tienes";
  if (family.single) return "Conseguida";
  return `${family.top.name} · ${family.unlockedCount} de ${family.tiers.length}`;
}

export type LevelProgress = {
  level: number;
  points: number;
  perLevel: number;
  toNext: number;
  // Puntos ganados dentro del nivel actual y porcentaje de la barra.
  into: number;
  percent: number;
};

export function levelProgress(dto: UserBadgesDto): LevelProgress {
  const perLevel = Math.max(dto.pointsPerLevel ?? 0, 1);
  const toNext = Math.min(Math.max(dto.pointsToNextLevel ?? perLevel, 0), perLevel);
  const into = perLevel - toNext;
  return {
    level: dto.level ?? 1,
    points: dto.points ?? 0,
    perLevel,
    toNext,
    into,
    percent: Math.round((100 * into) / perLevel),
  };
}

// La insignia más cercana de conseguir: la siguiente de cada familia con más progreso (≥ 1 %).
export function closestBadge(families: BadgeFamily[]) {
  let best: { family: BadgeFamily; tier: BadgeTierInfo; remaining: number; ratio: number } | null = null;
  for (const family of families) {
    if (!family.next) continue;
    const target = family.next.badge.threshold ?? 0;
    if (target <= 0 || family.current <= 0) continue;
    const ratio = family.current / target;
    if (!best || ratio > best.ratio) best = { family, tier: family.next, remaining: Math.max(target - family.current, 0), ratio };
  }
  return best;
}

export function closestText(closest: NonNullable<ReturnType<typeof closestBadge>>) {
  const { family, tier, remaining } = closest;
  const name = family.single ? family.name : `${family.name} · ${tier.name}`;
  return { name, action: defOf(family.metric).remaining(remaining), points: `+${tier.badge.points ?? 0} pts` };
}

// Las insignias conseguidas en `next` que no lo estaban en `previous` (por código). Con un código que
// `previous` no conoce (el catálogo creció) y ya conseguido también cuenta como nueva.
export function newlyUnlocked(previous: BadgeDto[] | undefined, next: BadgeDto[] | undefined): BadgeDto[] {
  const before = new Map((previous ?? []).map((badge) => [badge.code, badge.unlocked === true]));
  return (next ?? []).filter((badge) => badge.unlocked === true && before.get(badge.code) !== true);
}

export type BadgeNotice = {
  title: string;
  text: string;
  icon: LucideIcon;
  // Índice de nivel de la insignia (para el color del icono); null si son varias.
  tierIndex: number | null;
  points: number;
  levelUp: number | null;
};

// Texto del aviso: una insignia → «Nueva insignia: Cuestionarios · Plata»; varias → «3 insignias nuevas».
// Si a la vez sube el nivel, «¡Nivel 4!» delante.
export function buildNotice(unlocked: BadgeDto[], previous: UserBadgesDto | undefined, next: UserBadgesDto): BadgeNotice | null {
  if (unlocked.length === 0) return null;
  const points = unlocked.reduce((sum, badge) => sum + (badge.points ?? 0), 0);
  const levelUp = previous?.level != null && next.level != null && next.level > previous.level ? next.level : null;

  if (unlocked.length > 1) {
    return {
      title: `${unlocked.length} insignias nuevas`,
      text: `+${points} pts`,
      icon: Award,
      tierIndex: null,
      points,
      levelUp,
    };
  }

  const badge = unlocked[0];
  const metric = badge.metric ?? "UNKNOWN";
  const family = groupBadges(next.badges).find((item) => item.metric === metric);
  const tier = family?.tiers.find((item) => item.badge.code === badge.code);
  const def = defOf(metric);
  const label = !family || family.single ? def.name : `${def.name} · ${tier?.name ?? ""}`;
  return {
    title: `Nueva insignia: ${label}`,
    text: `${def.got(badge.threshold ?? 0)} · +${badge.points ?? 0} pts`,
    icon: def.icon,
    tierIndex: family?.single ? 1 : (tier?.index ?? 0),
    points,
    levelUp,
  };
}

// «Te faltan 21 días para la insignia de 30» (racha de estudio, para StudyStreakCard).
export function nextStudyStreakBadge(badges: BadgeDto[] | undefined) {
  const family = groupBadges(badges).find((item) => item.metric === "STUDY_STREAK");
  const target = family?.next?.badge.threshold;
  if (!family || target == null) return null;
  return { target, remaining: Math.max(target - family.current, 0) };
}
