import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import QuizzesPage from "./quizzes-client"

export const metadata: Metadata = pageMetadata({
  title: "Cuestionarios de práctica",
  description: "Cuestionarios tipo test de asignaturas universitarias para practicar, medir tu nivel y compararte en la tabla de líderes.",
  path: "/cuestionarios",
})

export default function Page() {
  return <QuizzesPage />
}
