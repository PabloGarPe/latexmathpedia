"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { ChevronDownIcon } from "lucide-react"
import { Accordion as AccordionPrimitive } from "radix-ui"

function Accordion({
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />
}

function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("border-b last:border-b-0", className)}
      {...props}
    />
  )
}

function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "flex flex-1 items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-all outline-none hover:underline focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180",
          className
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon className="pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-200" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  // Con forceMount el contenido cerrado sigue en el DOM (y en el HTML del servidor), así que
  // Radix no tiene nada que desmontar y la animación de cierre por keyframes no llega a verse.
  // Se anima con una transición: la fila del grid pasa de 1fr a 0fr y `visibility` cambia al
  // final (queda fuera del orden de tabulación y del árbol de accesibilidad). Como es una
  // transición y no un keyframe, un tema que ya está cerrado al cargar no reproduce nada.
  // La transición va en un div interior y no en el nodo de Radix: Radix pone en ese nodo
  // `transition-duration: 0s` mientras mide y la transición no llegaría a correr.
  if (props.forceMount) {
    return (
      <AccordionPrimitive.Content data-slot="accordion-content" className="group/acc text-sm" {...props}>
        <div className="grid grid-rows-[1fr] transition-[grid-template-rows,visibility] duration-200 ease-out group-data-[state=closed]/acc:invisible group-data-[state=closed]/acc:grid-rows-[0fr] motion-reduce:transition-none">
          <div className="min-h-0 overflow-hidden">
            <div className={cn("pt-0 pb-4", className)}>{children}</div>
          </div>
        </div>
      </AccordionPrimitive.Content>
    )
  }
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...props}
    >
      <div className={cn("pt-0 pb-4", className)}>{children}</div>
    </AccordionPrimitive.Content>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
