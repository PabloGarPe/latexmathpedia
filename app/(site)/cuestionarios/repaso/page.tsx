import { Suspense } from "react"
import { ReviewClient } from "./review-client"

// `useSearchParams` (asignatura, modo y n) obliga a una frontera de Suspense.
export default function ReviewPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Cargando repaso...</p>}>
      <ReviewClient />
    </Suspense>
  )
}
