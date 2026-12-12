"use client"

import { createContext, useContext } from "react"

export type CommentPageRefs = { maxPage: number; onSelect: (page: number) => void }

// Lo da el visor: con él, "p. 12" en un comentario lleva a esa página. Sin él (o sin el PDF cargado)
// el texto se pinta tal cual.
const CommentPageRefsContext = createContext<CommentPageRefs | undefined>(undefined)

export const CommentPageRefsProvider = CommentPageRefsContext.Provider

export const useCommentPageRefs = () => useContext(CommentPageRefsContext)
