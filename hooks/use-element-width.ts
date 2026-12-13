"use client"

import { useLayoutEffect, useRef, useState } from "react"

// Ancho de un elemento, al día con `ResizeObserver`. En el servidor y en el primer render vale `initial`
// (el mismo valor en los dos, para no romper la hidratación); se corrige antes de pintar.
export function useElementWidth<T extends HTMLElement>(initial = 480) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(initial)

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const update = () => {
      const next = Math.round(node.getBoundingClientRect().width)
      if (next > 0) setWidth(next)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [ref, width] as const
}
