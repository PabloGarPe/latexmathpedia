import { MDXRemote } from "next-mdx-remote/rsc";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import "katex/dist/katex.min.css";
import { rehypeHeadingIds, type Outline } from "@/lib/content/headings";
import { cn } from "@/lib/utils";

interface MDXContentProps {
  source: string;
  className?: string;
  components?: Record<string, React.ComponentType<any>>;
  // Títulos del índice, con el id que lleva cada uno.
  outline?: Outline;
}

// Las imágenes de los posts pesan mucho y casi siempre quedan bajo el primer pantallazo:
// se piden al acercarse y se decodifican sin bloquear.
function PostImage(props: React.ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading="lazy" decoding="async" {...props} />;
}

export default function MDXContent({ source, className, components = {}, outline }: MDXContentProps) {
  return (
    <div className={cn(
      "prose dark:prose-invert max-w-none",
      // Personalizaciones para fórmulas matemáticas
      "[&_.math-display]:my-6 [&_.math-display]:overflow-x-auto [&_.math]:text-primary",
      // Personalizaciones para títulos
      "[&_h2]:scroll-mt-20 [&_h2]:text-3xl [&_h2]:font-bold [&_h2]:mt-20 [&_h2]:mb-10",
      "[&_h3]:scroll-mt-20 [&_h3]:text-2xl [&_h3]:font-semibold [&_h3]:mt-14 [&_h3]:mb-6",
      "[&_h4]:text-xl [&_h4]:font-semibold [&_h4]:mt-10 [&_h4]:mb-4",
      "[&_h5]:text-lg [&_h5]:font-semibold [&_h5]:mt-6 [&_h5]:mb-2",
      // Una tabla ancha se desplaza dentro de su hueco en el móvil
      "max-sm:[&_table]:block max-sm:[&_table]:overflow-x-auto",
      // Personalizaciones para párrafos y listas
      "[&_p]:my-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:ml-6",
      "[&_ol]:my-4 [&_ol]:list-decimal [&_ol]:ml-6",
      "[&_li]:my-2 [&_li]:ml-2",
      // Código en línea sin las comillas invertidas que añade `prose`
      "prose-code:before:content-none prose-code:after:content-none",
      // Clase adicional personalizada
      className
    )}>
      <MDXRemote
        source={source}
        options={{
          mdxOptions: {
            remarkPlugins: [remarkMath, remarkGfm],
            rehypePlugins: [...(outline ? [rehypeHeadingIds(outline)] : []), [rehypeKatex, { strict: false }]],
          },
        }}
        components={{ img: PostImage, ...components }}
      />
    </div>
  );
}
