"use client"

import { useEffect, useRef, useState } from "react"
import { Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AnimationFrame } from "./animation-frame"

// La misma escena del vídeo de Manim, dibujada en el navegador con manim-web. Es solo una prueba para comparar
// (#632): la librería pesa 0,55 MB comprimida, así que no es dependencia del proyecto; se baja de un CDN, con la
// versión fija, al pulsar el botón, y solo desde la galería del admin.
const LIBRARY = "https://cdn.jsdelivr.net/npm/manim-web@0.42.0/dist/manim-web.browser.js"
const WIDTH = 800
const HEIGHT = 450

type Point = [number, number, number]
type Tracker = { getValue(): number; animateTo(value: number, options?: { duration?: number }): object }
type Axes = { c2p(x: number, y: number): Point; plot(f: (x: number) => number, options: object): object }
type Scene = { add(...items: object[]): void; play(...animations: object[]): Promise<void>; wait(seconds?: number): Promise<void>; dispose(): void }
type ManimWeb = {
  Scene: new (container: HTMLElement, options: object) => Scene
  Axes: new (options: object) => Axes
  Dot: new (options: object) => object
  Line: new (options: object) => object
  MathTex: new (options: object) => { waitForRender(): Promise<void> }
  ValueTracker: new (value: number) => Tracker
  Create: new (target: object, options?: object) => object
  FadeIn: new (target: object, options?: object) => object
  alwaysRedraw(build: () => object): object
}

const f = (x: number) => (x * x) / 2
const A = 1

async function run(manim: ManimWeb, scene: Scene) {
  const h = new manim.ValueTracker(2)
  const axes = new manim.Axes({ xRange: [-1, 4, 1], yRange: [-1, 6, 1], xLength: 7, yLength: 6, tips: false, color: "#94a3b8" })
  const curve = axes.plot(f, { xRange: [-1, 3.4], color: "#60a5fa", strokeWidth: 5 })
  const formula = new manim.MathTex({ latex: "f(x)=\\tfrac{1}{2}x^2", color: "#60a5fa", fontSize: 36, position: [-0.6, 2.4, 0] })
  await formula.waitForRender()

  const secant = manim.alwaysRedraw(() => {
    const m = (f(A + h.getValue()) - f(A)) / h.getValue()
    const at = (y: number) => A + (y - f(A)) / m
    const from = Math.max(-1, at(-1))
    const to = Math.min(4, at(6))
    return new manim.Line({ start: axes.c2p(from, f(A) + m * (from - A)), end: axes.c2p(to, f(A) + m * (to - A)), color: "#fb923c", strokeWidth: 4 })
  })
  const p = new manim.Dot({ point: axes.c2p(A, f(A)), color: "#facc15", radius: 0.1 })
  const q = manim.alwaysRedraw(() => new manim.Dot({ point: axes.c2p(A + h.getValue(), f(A + h.getValue())), color: "#fb923c", radius: 0.1 }))

  await scene.play(new manim.Create(axes as object))
  await scene.play(new manim.Create(curve), new manim.FadeIn(formula))
  scene.add(secant, p, q)
  await scene.wait(0.6)
  await scene.play(h.animateTo(0.01, { duration: 4 }))
}

export function ManimWebScene() {
  const container = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const [state, setState] = useState<"idle" | "loading" | "playing" | "done" | "error">("idle")

  useEffect(() => () => scene.current?.dispose(), [])

  const start = async () => {
    if (!container.current) return
    setState("loading")
    try {
      const manim = (await import(/* turbopackIgnore: true */ /* webpackIgnore: true */ LIBRARY)) as ManimWeb
      if (!container.current) return
      scene.current?.dispose()
      container.current.replaceChildren()
      scene.current = new manim.Scene(container.current, { width: WIDTH, height: HEIGHT, backgroundColor: "#0f172a" })
      setState("playing")
      await run(manim, scene.current)
      setState("done")
    } catch (error) {
      console.error("manim-web no ha podido dibujar la escena:", error)
      setState("error")
    }
  }

  const busy = state === "loading" || state === "playing"
  return (
    <AnimationFrame title="La misma escena con manim-web">
      <div ref={container} className="w-full overflow-hidden rounded-lg bg-slate-900 [&_canvas]:!h-full [&_canvas]:!w-full" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={start} disabled={busy} className="cursor-pointer">
          <Play aria-hidden="true" />
          {state === "loading" ? "Descargando…" : state === "playing" ? "Reproduciendo…" : state === "done" ? "Repetir" : "Descargar y reproducir"}
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {state === "error" ? "No se ha podido cargar o dibujar. El detalle está en la consola." : "Se baja al pulsar: 0,55 MB."}
        </span>
      </div>
    </AnimationFrame>
  )
}
