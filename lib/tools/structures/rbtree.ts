// Árbol rojinegro: inserción de Cormen (CLRS) con el nombre de cada caso (recoloreo o rotación).

export type Color = "R" | "N"

export type RbNode = { key: number; color: Color; left: RbNode | null; right: RbNode | null }

type Mutable = { key: number; color: Color; left: Mutable | null; right: Mutable | null; parent: Mutable | null }

export type RbStep = {
  key: number | null
  tree: RbNode | null
  events: string[]
  recolorings: number
  rotations: number
  touched: number[]
  changed: boolean
}

function freeze(node: Mutable | null): RbNode | null {
  return node ? { key: node.key, color: node.color, left: freeze(node.left), right: freeze(node.right) } : null
}

function insert(root: Mutable | null, key: number, events: string[], counters: { recolorings: number; rotations: number }, touched: Set<number>): Mutable {
  const node: Mutable = { key, color: "R", left: null, right: null, parent: null }
  touched.add(key)
  // Inserción de búsqueda binaria.
  let parent: Mutable | null = null
  let cursor = root
  const path: number[] = []
  while (cursor) {
    parent = cursor
    path.push(cursor.key)
    cursor = key < cursor.key ? cursor.left : cursor.right
  }
  node.parent = parent
  if (!parent) root = node
  else if (key < parent.key) parent.left = node
  else parent.right = node
  events.push(`${path.length > 0 ? `Camino: ${path.join(" → ")}. ` : ""}Se inserta ${key} como hoja roja.`)

  const rotateLeft = (x: Mutable) => {
    const y = x.right!
    x.right = y.left
    if (y.left) y.left.parent = x
    y.parent = x.parent
    if (!x.parent) root = y
    else if (x === x.parent.left) x.parent.left = y
    else x.parent.right = y
    y.left = x
    x.parent = y
    counters.rotations++
  }
  const rotateRight = (x: Mutable) => {
    const y = x.left!
    x.left = y.right
    if (y.right) y.right.parent = x
    y.parent = x.parent
    if (!x.parent) root = y
    else if (x === x.parent.right) x.parent.right = y
    else x.parent.left = y
    y.right = x
    x.parent = y
    counters.rotations++
  }

  let z = node
  while (z.parent && z.parent.color === "R") {
    const father = z.parent
    const grandfather = father.parent!
    const fatherIsLeft = father === grandfather.left
    const uncle = fatherIsLeft ? grandfather.right : grandfather.left
    touched.add(father.key)
    touched.add(grandfather.key)
    if (uncle && uncle.color === "R") {
      events.push(`${z.key} y su padre ${father.key} son rojos y el tío ${uncle.key} también: recoloreo. Padre y tío pasan a negro y el abuelo ${grandfather.key} a rojo; el problema sube al abuelo.`)
      father.color = "N"
      uncle.color = "N"
      grandfather.color = "R"
      counters.recolorings++
      touched.add(uncle.key)
      z = grandfather
      continue
    }
    const unclePhrase = uncle ? `el tío ${uncle.key} es negro` : "el tío es nulo (cuenta como negro)"
    if (fatherIsLeft) {
      if (z === father.right) {
        events.push(`${z.key} y su padre ${father.key} son rojos y ${unclePhrase}, y ${z.key} es hijo derecho de un hijo izquierdo (caso en triángulo): rotación izquierda en ${father.key}.`)
        z = father
        rotateLeft(z)
      }
      const parentNow = z.parent!
      events.push(`${z.key === father.key ? `Ahora ${z.key} y ${parentNow.key}` : `${z.key} y ${parentNow.key}`} forman una línea a la izquierda: ${parentNow.key} pasa a negro, ${grandfather.key} a rojo y se hace una rotación derecha en ${grandfather.key}.`)
      parentNow.color = "N"
      grandfather.color = "R"
      counters.recolorings++
      rotateRight(grandfather)
    } else {
      if (z === father.left) {
        events.push(`${z.key} y su padre ${father.key} son rojos y ${unclePhrase}, y ${z.key} es hijo izquierdo de un hijo derecho (caso en triángulo): rotación derecha en ${father.key}.`)
        z = father
        rotateRight(z)
      }
      const parentNow = z.parent!
      events.push(`${z.key === father.key ? `Ahora ${z.key} y ${parentNow.key}` : `${z.key} y ${parentNow.key}`} forman una línea a la derecha: ${parentNow.key} pasa a negro, ${grandfather.key} a rojo y se hace una rotación izquierda en ${grandfather.key}.`)
      parentNow.color = "N"
      grandfather.color = "R"
      counters.recolorings++
      rotateLeft(grandfather)
    }
  }
  if (root!.color === "R") {
    root!.color = "N"
    if (root !== node || events.length > 1) events.push(`La raíz ${root!.key} se pinta de negro.`)
    else events.push("La raíz siempre es negra: se pinta de negro.")
    counters.recolorings++
  }
  if (events.length === 1) events.push("El padre es negro: no hace falta recolorear ni rotar.")
  return root!
}

// Una operación por clave: el árbol vacío y un paso por inserción.
export function runRedBlack(keys: number[]): RbStep[] {
  const steps: RbStep[] = [{ key: null, tree: null, events: ["Árbol vacío."], recolorings: 0, rotations: 0, touched: [], changed: false }]
  let root: Mutable | null = null
  const present = new Set<number>()
  for (const key of keys) {
    const previous = steps[steps.length - 1]
    if (present.has(key)) {
      steps.push({ ...previous, key, events: [`${key} ya está en el árbol: no se inserta.`], touched: [], changed: false })
      continue
    }
    present.add(key)
    const events: string[] = []
    const counters = { recolorings: 0, rotations: 0 }
    const touched = new Set<number>()
    root = insert(root, key, events, counters, touched)
    steps.push({ key, tree: freeze(root), events, recolorings: previous.recolorings + counters.recolorings, rotations: previous.rotations + counters.rotations, touched: [...touched], changed: true })
  }
  return steps
}

export const blackHeight = (node: RbNode | null): number => (node ? blackHeight(node.left) + (node.color === "N" ? 1 : 0) : 0)
