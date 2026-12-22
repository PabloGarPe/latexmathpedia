import { AnimationFrame } from "./animation-frame"

// Vídeo generado (Manim) guardado en `public/animaciones/` (#632). No se descarga hasta que se pulsa y reserva su
// hueco con el tamaño real. `description` cuenta lo que se ve: el vídeo no tiene voz ni texto que leer.
export function AnimationVideo({ title, src, poster, width, height, description }: { title: string; src: string; poster: string; width: number; height: number; description: string }) {
  return (
    <AnimationFrame title={title}>
      <video src={src} poster={poster} width={width} height={height} controls muted playsInline preload="none" aria-label={description} className="block h-auto w-full rounded-lg bg-slate-900">
        <a href={src}>Descargar el vídeo</a>
      </video>
      <p className="text-sm text-muted-foreground">{description}</p>
    </AnimationFrame>
  )
}
