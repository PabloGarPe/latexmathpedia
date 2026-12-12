"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useAuth } from "@/contexts/auth-context"
import {
  DEFAULT_REVIEW_MODE,
  DEFAULT_REVIEW_SIZE,
  REVIEW_MODES,
  REVIEW_MODE_HINT,
  REVIEW_MODE_LABEL,
  REVIEW_SIZES,
  REVIEW_NOT_COUNTED,
  reviewHref,
  type ReviewMode,
  type ReviewSize,
} from "@/lib/review"
import { cn } from "@/lib/utils"

type ReviewButtonProps = {
  // null/undefined = fallos de todas las asignaturas.
  subjectId?: number | null
  subjectName?: string
  label?: string
  variant?: React.ComponentProps<typeof Button>["variant"]
  size?: React.ComponentProps<typeof Button>["size"]
  className?: string
}

// «Repasar mis fallos»: abre un diálogo con el modo (las que más fallo / al azar) y cuántas
// preguntas, y lleva a /cuestionarios/repaso. Solo con sesión (el repaso es de cada usuario).
export function ReviewButton({
  subjectId = null,
  subjectName,
  label = "Repasar mis fallos",
  variant = "outline",
  size = "sm",
  className,
}: ReviewButtonProps) {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<ReviewMode>(DEFAULT_REVIEW_MODE)
  const [count, setCount] = useState<ReviewSize>(DEFAULT_REVIEW_SIZE)

  if (!isAuthenticated) return null

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={cn("cursor-pointer", className)}
        onClick={() => setOpen(true)}
      >
        <RotateCcw className="h-4 w-4" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Repasar mis fallos</DialogTitle>
            <DialogDescription>
              Preguntas que has respondido mal{subjectName ? ` en ${subjectName}` : " en cualquier asignatura"}.{" "}
              {REVIEW_NOT_COUNTED}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <RadioGroup value={mode} onValueChange={(value) => setMode(value as ReviewMode)} className="gap-2">
              {REVIEW_MODES.map((value) => (
                <Label
                  key={value}
                  htmlFor={`review-mode-${value}`}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 font-normal has-data-[state=checked]:border-purple-500 has-data-[state=checked]:bg-purple-500/10"
                >
                  <RadioGroupItem value={value} id={`review-mode-${value}`} className="mt-0.5" />
                  <span className="space-y-0.5">
                    <span className="block text-sm font-medium">{REVIEW_MODE_LABEL[value]}</span>
                    <span className="block text-xs text-muted-foreground">{REVIEW_MODE_HINT[value]}</span>
                  </span>
                </Label>
              ))}
            </RadioGroup>

            <div className="space-y-2">
              <p id="review-count-label" className="text-sm font-medium">
                Número de preguntas
              </p>
              <div role="radiogroup" aria-labelledby="review-count-label" className="flex gap-2">
                {REVIEW_SIZES.map((value) => (
                  <Button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={count === value}
                    variant={count === value ? "default" : "outline"}
                    className="flex-1 cursor-pointer tabular-nums"
                    onClick={() => setCount(value)}
                  >
                    {value}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" className="cursor-pointer" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              className="cursor-pointer"
              onClick={() => {
                setOpen(false)
                router.push(reviewHref({ subjectId, mode, size: count }))
              }}
            >
              Empezar repaso
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
