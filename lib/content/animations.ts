import fs from "node:fs"
import path from "node:path"
import matter from "gray-matter"
import { findCodeSteps, type CodeStepsBlock } from "@/lib/animations/code-steps-source"

// Solo servidor. Animaciones de código que tienen página propia: las de los artículos y las de la galería.
export type CodeAnimation = CodeStepsBlock & { source: string; back: { href: string; label: string } }

function readFolder(folder: string, back: (name: string, title: string) => CodeAnimation["back"]): CodeAnimation[] {
  const dir = path.join(process.cwd(), folder)
  return fs.readdirSync(dir).flatMap((file) => {
    const source = file.replace(/\.mdx?$/, "")
    const { content, data } = matter(fs.readFileSync(path.join(dir, file), "utf-8"))
    return findCodeSteps(content).map((block) => ({ ...block, source, back: back(source, String(data.title ?? "")) }))
  })
}

export const getCodeAnimations = (): CodeAnimation[] => [
  ...readFolder("content/posts", (slug, title) => ({ href: `/blog/${slug}`, label: title })),
  ...readFolder("content/animaciones", () => ({ href: "/admin/animaciones", label: "Galería de animaciones" })),
]
