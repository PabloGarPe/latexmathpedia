import fs from "node:fs"
import path from "node:path"
import type { ReactNode } from "react"
import { AdminOnly } from "@/components/admin/admin-only"
import { ManimWebScene } from "@/components/animations/manim-web-scene"
import MDXContent from "@/components/mdx-content"
import { mdxComponents } from "@/components/mdx/components"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { Badge } from "@/components/ui/badge"

type Technique = {
  id: string
  title: string
  tool: string
  goodFor: string
  cost: string
  // Ejemplos escritos en `content/animaciones/<nombre>.mdx`: tal cual irían dentro de un post.
  examples: string[]
}

const TECHNIQUES: Technique[] = [
  {
    id: "codigo",
    title: "Código que se transforma",
    tool: "CodeSteps · Shiki Magic Move",
    goodFor: "Refactorizaciones, patrones de diseño, o cómo crece un programa. Marca las líneas nuevas y las que solo se mueven, y puede llevar el UML al lado.",
    cost: "La más fácil de repetir: se escribe el código de cada paso y la animación sale sola. Vale para cualquier lenguaje. El UML es opcional y las clases se colocan solas.",
    examples: ["codigo-factory-method"],
  },
  {
    id: "mensajes",
    title: "Diagrama de mensajes",
    tool: "MessageFlow · Motion",
    goodFor: "Quién habla con quién y en qué orden: protocolos de red, patrones de comportamiento, peticiones web, procesos.",
    cost: "Una línea de texto por mensaje. Los dos ejemplos son el mismo componente con otro texto.",
    examples: ["mensajes-abrir-una-web", "mensajes-observer"],
  },
  {
    id: "interactiva",
    title: "Matemáticas que se tocan",
    tool: "SVG propio, sin librería",
    goodFor: "Ideas que se entienden moviendo algo: arrastra P y Q, o suelta un punto en un campo de direcciones. Es la base de los gráficos de las herramientas.",
    cost: "Cada una se programa a medida, así que cuesta más que las anteriores.",
    examples: ["mates-secante-tangente", "mates-campo-de-direcciones"],
  },
  {
    id: "video",
    title: "Vídeo con Manim",
    tool: "AnimationVideo · Manim",
    goodFor: "Una explicación larga y cuidada, al estilo de 3Blue1Brown. También sirve para YouTube o para clase.",
    cost: "Se programa en Python y se genera en el ordenador. No se puede tocar, y cualquier corrección obliga a generarlo otra vez.",
    examples: ["video-manim"],
  },
]

const readExample = (name: string) => fs.readFileSync(path.join(process.cwd(), "content/animaciones", `${name}.mdx`), "utf-8")

function Section({ id, title, tool, goodFor, cost, children }: Omit<Technique, "examples"> & { children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t pt-8">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Badge variant="secondary">{tool}</Badge>
      </div>
      <dl className="mt-3 max-w-[75ch] space-y-1 text-sm text-muted-foreground">
        <div>
          <dt className="inline font-medium text-foreground">Para qué: </dt>
          <dd className="inline">{goodFor}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-foreground">Qué cuesta: </dt>
          <dd className="inline">{cost}</dd>
        </div>
      </dl>
      {children}
    </section>
  )
}

export default function AnimationsPage() {
  return (
    <AdminOnly>
      <PageContainer className="max-w-5xl">
        <PageHeader
          title="Animaciones"
          intro="Las formas que hay de animar algo en la web, con un ejemplo de cada una. Se escriben dentro de un artículo del blog, igual que un diagrama. Bajo cada ejemplo está el texto que lo genera."
        />
        <div className="space-y-10">
          {TECHNIQUES.map(({ examples, ...technique }) => (
            <Section key={technique.id} {...technique}>
              {examples.map((name) => {
                const source = readExample(name)
                return (
                  <div key={name}>
                    <MDXContent source={source} components={mdxComponents({ source: name })} />
                    <details className="-mt-4 text-sm">
                      <summary className="cursor-pointer font-medium">Ver cómo está escrito</summary>
                      <pre className="mt-2 max-h-96 overflow-auto rounded-lg border bg-muted/40 p-4 text-xs leading-5">{source}</pre>
                    </details>
                  </div>
                )
              })}
            </Section>
          ))}
          <Section
            id="manim-web"
            title="Manim en el navegador"
            tool="manim-web · solo prueba"
            goodFor="Comparar con las dos anteriores: es la misma escena, con una adaptación no oficial de Manim que dibuja en directo."
            cost="Pesa mucho para una sola animación y es una librería joven. Por eso no está disponible en los artículos, solo aquí."
          >
            <ManimWebScene />
          </Section>
        </div>
      </PageContainer>
    </AdminOnly>
  )
}
