"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { curriculumHref, formatYearLong } from "@/lib/degrees";
import { defaultDegreeId, degreeShortName, subjectMeta, type HomeDegree } from "@/lib/home";
import { getSubjectTheme } from "@/lib/subject-theme";
import { cn } from "@/lib/utils";

// En el móvil cada curso es un acordeón y solo se enseñan las primeras asignaturas del abierto.
const MOBILE_VISIBLE = 3;

// "Tu grado, curso a curso" (#348): una píldora por grado y, debajo, una columna por curso con sus
// asignaturas. El cambio de grado es en el cliente, pero las asignaturas de TODOS los grados van
// en el HTML (ocultando las de los demás con `hidden`) para que Google enlace cada una.
export function HomeDegrees({ degrees }: { degrees: HomeDegree[] }) {
  const [selected, setSelected] = useState(() => defaultDegreeId(degrees));
  // Curso abierto en el móvil, por grado: el segundo por defecto (el primero, si solo hay uno).
  const [openCourses, setOpenCourses] = useState<Record<number, number | null>>(() =>
    Object.fromEntries(degrees.map((degree) => [degree.id, degree.courses.length >= 2 ? 2 : (degree.courses[0]?.year ?? null)])),
  );

  if (degrees.length === 0) return null;
  const current = degrees.find((degree) => degree.id === selected) ?? degrees[0];

  return (
    <section aria-labelledby="home-degrees-title" className="flex flex-col gap-3 md:gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="home-degrees-title" className="text-[19px] font-semibold md:text-[22px]">
          Tu grado, curso a curso
        </h2>
        <Link
          href={`/grados/${current.id}`}
          className="text-sm text-muted-foreground hover:text-foreground max-md:hidden"
        >
          Ver plan de estudios →
        </Link>
      </div>

      <div
        role="group"
        aria-label="Grado"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
      >
        {degrees.map((degree) => {
          const pressed = degree.id === current.id;
          return (
            <button
              key={degree.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => setSelected(degree.id)}
              className={cn(
                "min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm transition-colors",
                pressed
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background hover:bg-muted",
              )}
            >
              {degreeShortName(degree.name)}
            </button>
          );
        })}
      </div>

      {degrees.map((degree) => (
        <div key={degree.id} hidden={degree.id !== current.id}>
          <div className="grid gap-3 max-md:gap-0 max-md:overflow-hidden max-md:rounded-xl max-md:border max-md:*:not-last:border-b md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            {degree.courses.map((course) => {
              const label = formatYearLong(course.year);
              const total = course.subjects.length;
              const open = openCourses[degree.id] === course.year;
              const listId = `home-course-${degree.id}-${course.year}`;
              return (
                <div key={course.year} className="md:flex md:flex-col md:gap-1 md:rounded-xl md:border md:p-3.5">
                  <h3 className="mb-1.5 hidden text-sm font-semibold md:block">{label}</h3>
                  <button
                    type="button"
                    aria-expanded={total > 0 ? open : undefined}
                    aria-controls={total > 0 ? listId : undefined}
                    disabled={total === 0}
                    onClick={() => setOpenCourses((prev) => ({ ...prev, [degree.id]: open ? null : course.year }))}
                    className={cn(
                      "flex min-h-12 w-full items-center justify-between px-3.5 text-left text-[15px] md:hidden",
                      open ? "font-semibold" : "cursor-pointer",
                      total === 0 && "cursor-default",
                    )}
                  >
                    <span>{label}</span>
                    <span className="flex items-center gap-1 text-[13px] font-normal text-muted-foreground">
                      {total === 0 ? "Aún sin asignaturas" : `${total} ${total === 1 ? "asignatura" : "asignaturas"}`}
                      {total > 0 &&
                        (open ? (
                          <ChevronDown className="size-4" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="size-4" aria-hidden="true" />
                        ))}
                    </span>
                  </button>

                  {total === 0 ? (
                    <p className="px-1 py-1 text-[13px] text-muted-foreground max-md:hidden">
                      Aún no hay asignaturas de este curso.
                    </p>
                  ) : (
                    <ul
                      id={listId}
                      className={cn("flex-col gap-0.5 max-md:px-3.5 max-md:pb-2 md:flex", open ? "flex" : "hidden")}
                    >
                      {course.subjects.map((subject, index) => (
                        <li key={subject.id} className={index >= MOBILE_VISIBLE ? "max-md:hidden" : undefined}>
                          <Link
                            href={`/asignaturas/${subject.id}`}
                            className="flex gap-2.5 rounded-md px-1 py-1.5 hover:bg-muted/60"
                          >
                            <span
                              aria-hidden="true"
                              className={cn("mt-1.5 size-2 shrink-0 rounded-full", getSubjectTheme(subject.id).accent)}
                            />
                            <span className="flex min-w-0 flex-col gap-px">
                              <span className="text-sm leading-snug font-medium">{subject.name}</span>
                              <span className="text-xs text-muted-foreground">{subjectMeta(subject)}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                      {open && total > MOBILE_VISIBLE && (
                        <li className="md:hidden">
                          <Link
                            href={curriculumHref(degree.id, course.year)}
                            className="block py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
                          >
                            Ver las {total} →
                          </Link>
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
          <Link
            href={`/grados/${degree.id}`}
            className="mt-3 block text-sm text-muted-foreground hover:text-foreground md:hidden"
          >
            Ver plan de estudios →
          </Link>
        </div>
      ))}
    </section>
  );
}
