"use client"

import dynamic from "next/dynamic"

// Cada animación en su propio trozo de JavaScript: un post sin animaciones no descarga nada de esto. Se pintan
// también en el servidor, con su primer paso.
export const CodeStepsPlayer = dynamic(() => import("./code-steps-player"))
export const MessageFlowPlayer = dynamic(() => import("./message-flow-player"))
export const SecantTangent = dynamic(() => import("./secant-tangent"))
