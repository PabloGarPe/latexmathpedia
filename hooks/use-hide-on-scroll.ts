"use client"

import { useEffect, useState } from "react"

const THRESHOLD = 8
const TOP_ZONE = 80

// `true` mientras el usuario baja por la página; vuelve a `false` al subir o cerca del inicio.
export function useHideOnScroll(enabled = true) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setHidden(false)
      return
    }
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (y < TOP_ZONE) setHidden(false)
      else if (y - lastY > THRESHOLD) setHidden(true)
      else if (lastY - y > THRESHOLD) setHidden(false)
      else return
      lastY = y
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [enabled])

  return hidden
}
