// Una red de tres números y lo que se equivoca cada uno (#746): h = a·x + b, y = c·h, error = (y − t)².
export type Weights = { a: number; b: number; c: number }
export const INPUT = 2
export const GOAL = 10
export const FIRST: Weights = { a: 1, b: 0.5, c: 2 }
export const forward = ({ a, b, c }: Weights) => { const h = a * INPUT + b; const y = c * h; return { h, y, error: (y - GOAL) ** 2 } }
// Hacia atrás: cada culpa es la de delante por lo que multiplica en medio.
export function backward(weights: Weights) {
  const { h, y } = forward(weights)
  const dy = 2 * (y - GOAL)
  const dh = dy * weights.c
  return { dy, dc: dy * h, dh, da: dh * INPUT, db: dh }
}
export const RATE = 0.01
export const correct = (weights: Weights): Weights => { const { da, db, dc } = backward(weights); return { a: weights.a - RATE * da, b: weights.b - RATE * db, c: weights.c - RATE * dc } }
export const LAYERS = 20
// La culpa que llega a cada capa si cada paso atrás la multiplica por `keep`.
export const fading = (keep: number) => Array.from({ length: LAYERS }, (_, i) => keep ** (LAYERS - 1 - i))
