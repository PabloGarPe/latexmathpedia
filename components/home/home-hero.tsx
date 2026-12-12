import { HomeSearchButton } from "@/components/home/home-search-button";

export type HomeCounts = { subjects: number; pdfs: number; quizzes: number; posts: number };

// Cabecera de la portada sin sesión (#348): qué es la web, el buscador y los recuentos reales.
// Componente de servidor: el <h1> y el texto salen en el HTML.
export function HomeHero({ counts }: { counts: HomeCounts }) {
  const stats: [number, string][] = [
    [counts.subjects, "asignaturas"],
    [counts.pdfs, "apuntes"],
    [counts.quizzes, "cuestionarios"],
    [counts.posts, "artículos"],
  ];
  return (
    <section className="flex max-w-3xl flex-col gap-3.5 md:gap-5">
      <span className="text-xs font-medium text-muted-foreground md:text-[13px]">
        Universidad de Oviedo · Matemáticas e Informática
      </span>
      <h1 className="text-[28px] leading-[1.15] font-bold tracking-tight md:text-[44px] md:leading-[1.1]">
        Apuntes, cuestionarios y ejercicios de tu carrera, ordenados por asignatura
      </h1>
      <p className="text-[15px] leading-normal text-muted-foreground md:text-[17px] md:leading-relaxed">
        Apuntes en PDF por temas, cuestionarios para practicar y artículos con ejercicios resueltos. Hechos por
        estudiantes de la UniOvi y gratis.
      </p>
      <HomeSearchButton />
      {counts.subjects + counts.pdfs + counts.quizzes + counts.posts > 0 && (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] text-muted-foreground sm:flex sm:flex-wrap sm:gap-x-6 md:text-sm">
          {stats.map(([value, label]) => (
            <div key={label} className="flex gap-1">
              <dt className="font-semibold text-foreground">{value}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
