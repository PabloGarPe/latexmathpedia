import { Maximize2 } from "lucide-react";

interface DiagramProps {
  src: string;
  alt: string;
  // Tamaño real de la imagen: reserva su hueco antes de que llegue, para que la página no salte.
  width: number;
  height: number;
  caption?: string;
}

// Diagrama grande (UML, esquemas) que en el ancho del post no se lee entero: se ve completo
// y al pulsarlo se abre a tamaño real en otra pestaña, donde se puede ampliar.
// Lleva fondo blanco siempre: los diagramas se dibujan para fondo claro.
export function Diagram({ src, alt, width, height, caption }: DiagramProps) {
  return (
    <figure className="not-prose my-8">
      <a
        href={src}
        target="_blank"
        rel="noopener"
        className="block overflow-hidden rounded-lg border bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full" />
      </a>
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>{caption}</span>
        <a href={src} target="_blank" rel="noopener" className="inline-flex shrink-0 items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline">
          <Maximize2 aria-hidden className="size-3.5" />
          Ver a tamaño real
        </a>
      </figcaption>
    </figure>
  );
}
