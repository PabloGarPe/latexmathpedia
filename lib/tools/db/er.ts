// Modelo entidad-relación a tablas (Bases de Datos, diseño): entidades (con claves y atributos), entidades débiles y relaciones
// con la cardinalidad máxima de cada participante. Reglas: entidad → tabla; relación N:M o de grado ≥ 3 → tabla con las claves de
// los participantes; 1:N → clave foránea en el lado N; 1:1 → clave foránea (única) en el lado de participación total; entidad débil →
// tabla cuya clave incluye la de su propietaria.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Entity = { name: string; attrs: string[]; keys: string[]; owner: string | null }
export type Participant = { entity: string; max: "1" | "N"; total: boolean }
export type Relation = { name: string; participants: Participant[]; attrs: string[] }
export type Model = { entities: Entity[]; relations: Relation[] }

export type Column = { name: string; pk: boolean; fk: boolean; unique: boolean; nullable: boolean }
export type ForeignKey = { columns: string[]; table: string; refColumns: string[] }
export type Table = { name: string; columns: Column[]; fks: ForeignKey[]; origin: string }

const NAME = "[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_][\\wÁÉÍÓÚÜÑáéíóúüñ]*"

export const EXAMPLE = `entidad Alumno(*dni, nombre, edad)
entidad Asignatura(*codigo, titulo)
entidad Departamento(*id, nombre)
debil Grupo(*letra) de Asignatura
relacion Matricula(Alumno N, Asignatura N; nota)
relacion Adscrita(Asignatura N!, Departamento 1)`

export function parseModel(text: string): Parsed<Model> {
  const entities: Entity[] = []
  const relations: Relation[] = []
  const lines = text.split("\n")
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*/, "").trim()
    if (!line) continue
    const where = `Línea ${i + 1}`
    const ent = new RegExp(`^(entidad|debil|débil)\\s+(${NAME})\\s*\\(([^)]*)\\)(?:\\s+de\\s+(${NAME}))?$`, "i").exec(line)
    if (ent) {
      const attrList = ent[3].split(",").map((a) => a.trim()).filter(Boolean)
      const keys = attrList.filter((a) => a.startsWith("*")).map((a) => a.slice(1))
      const attrs = attrList.map((a) => a.replace(/^\*/, ""))
      const weak = /^d[eé]bil$/i.test(ent[1])
      if (attrs.length === 0 || attrs.some((a) => !new RegExp(`^${NAME}$`).test(a))) return { ok: false, error: `${where}: los atributos de ${ent[2]} no son válidos.` }
      if (keys.length === 0) return { ok: false, error: `${where}: ${ent[2]} necesita al menos un atributo clave (marcado con *).` }
      if (weak && !ent[4]) return { ok: false, error: `${where}: una entidad débil se declara «debil Nombre(*parcial) de Propietaria».` }
      if (entities.some((e) => e.name === ent[2])) return { ok: false, error: `${where}: ${ent[2]} está repetida.` }
      entities.push({ name: ent[2], attrs, keys, owner: weak ? ent[4] : null })
      continue
    }
    const rel = new RegExp(`^(relacion|relación)\\s+(${NAME})\\s*\\(([^;)]*)(?:;([^)]*))?\\)$`, "i").exec(line)
    if (rel) {
      const parts = rel[3].split(",").map((p) => p.trim()).filter(Boolean)
      const participants: Participant[] = []
      for (const p of parts) {
        const m = new RegExp(`^(${NAME})\\s+(1|N|M|n|m)(!)?$`).exec(p)
        if (!m) return { ok: false, error: `${where}: «${p}» debe ser «Entidad 1» o «Entidad N» (añade ! si la participación es total).` }
        participants.push({ entity: m[1], max: m[2] === "1" ? "1" : "N", total: !!m[3] })
      }
      if (participants.length < 2) return { ok: false, error: `${where}: una relación necesita al menos dos participantes.` }
      const attrs = (rel[4] ?? "").split(",").map((a) => a.trim()).filter(Boolean)
      relations.push({ name: rel[2], participants, attrs })
      continue
    }
    return { ok: false, error: `${where}: no entiendo «${line}». Usa «entidad A(*clave, atributo)», «debil B(*parcial) de A» o «relacion R(A N, B 1; atributo)».` }
  }
  if (entities.length === 0) return { ok: false, error: "Escribe al menos una entidad." }
  const names = new Set(entities.map((e) => e.name))
  for (const e of entities) if (e.owner && !names.has(e.owner)) return { ok: false, error: `${e.name} depende de ${e.owner}, que no está declarada.` }
  for (const r of relations) for (const p of r.participants) if (!names.has(p.entity)) return { ok: false, error: `${r.name} usa ${p.entity}, que no está declarada.` }
  return { ok: true, value: { entities, relations } }
}

export type Mapping = { tables: Table[]; notes: string[] }

export function toTables(model: Model): Mapping {
  const tables = new Map<string, Table>()
  const notes: string[] = []
  const byName = new Map(model.entities.map((e) => [e.name, e]))
  const pkOf = (name: string): string[] => {
    const t = tables.get(name)!
    return t.columns.filter((c) => c.pk).map((c) => c.name)
  }
  // Las débiles dependen de otras: se crean cuando su propietaria ya existe.
  const pending = [...model.entities]
  let guard = 0
  while (pending.length && guard++ < 100) {
    const e = pending.shift()!
    if (e.owner && !tables.has(e.owner)) {
      pending.push(e)
      continue
    }
    const columns: Column[] = []
    const fks: ForeignKey[] = []
    if (e.owner) {
      const ownerPk = pkOf(e.owner)
      const names = ownerPk.map((c) => (e.attrs.includes(c) ? `${e.owner}_${c}` : c))
      names.forEach((n) => columns.push({ name: n, pk: true, fk: true, unique: false, nullable: false }))
      fks.push({ columns: names, table: e.owner, refColumns: ownerPk })
      notes.push(`${e.name} es una entidad débil de ${e.owner}: su clave primaria es la clave de ${e.owner} más ${e.keys.join(", ")}, y la clave foránea es parte de la primaria.`)
    }
    for (const a of e.attrs) columns.push({ name: a, pk: e.keys.includes(a), fk: false, unique: false, nullable: !e.keys.includes(a) })
    tables.set(e.name, { name: e.name, columns, fks, origin: `entidad ${e.name}` })
  }
  const addFk = (target: string, from: string, nullable: boolean, unique: boolean) => {
    const t = tables.get(target)!
    const refPk = pkOf(from)
    const names = refPk.map((c) => (t.columns.some((x) => x.name === c) ? `${from}_${c}` : c))
    names.forEach((n) => t.columns.push({ name: n, pk: false, fk: true, unique, nullable }))
    t.fks.push({ columns: names, table: from, refColumns: refPk })
    return names
  }
  for (const r of model.relations) {
    const [a, b] = r.participants
    if (r.participants.length > 2 || (a.max === "N" && b.max === "N")) {
      const columns: Column[] = []
      const fks: ForeignKey[] = []
      for (const p of r.participants) {
        const ref = pkOf(p.entity)
        const names = ref.map((c) => (columns.some((x) => x.name === c) ? `${p.entity}_${c}` : c))
        names.forEach((n) => columns.push({ name: n, pk: true, fk: true, unique: false, nullable: false }))
        fks.push({ columns: names, table: p.entity, refColumns: ref })
      }
      for (const at of r.attrs) columns.push({ name: at, pk: false, fk: false, unique: false, nullable: true })
      tables.set(r.name, { name: r.name, columns, fks, origin: `relación ${r.name}` })
      notes.push(`${r.name} ${r.participants.length > 2 ? `une ${r.participants.length} entidades` : "es N:M"}: se convierte en una tabla cuya clave primaria reúne las claves de ${r.participants.map((p) => p.entity).join(", ")}.`)
    } else if (a.max === "1" && b.max === "1") {
      const [holder, other] = b.total && !a.total ? [b, a] : [a, b]
      const cols = addFk(holder.entity, other.entity, !holder.total, true)
      for (const at of r.attrs) tables.get(holder.entity)!.columns.push({ name: at, pk: false, fk: false, unique: false, nullable: true })
      notes.push(`${r.name} es 1:1: la clave foránea (${cols.join(", ")}, UNIQUE) va en ${holder.entity}${a.total !== b.total ? ", que tiene participación total" : " (podría ir también en " + other.entity + ")"}.`)
    } else {
      const [many, one] = a.max === "N" ? [a, b] : [b, a]
      const cols = addFk(many.entity, one.entity, !many.total, false)
      for (const at of r.attrs) tables.get(many.entity)!.columns.push({ name: at, pk: false, fk: false, unique: false, nullable: true })
      notes.push(`${r.name} es 1:N entre ${one.entity} (1) y ${many.entity} (N): la clave foránea (${cols.join(", ")}) va en ${many.entity}${many.total ? " y es NOT NULL por la participación total" : ""}.`)
    }
  }
  void byName
  return { tables: [...tables.values()], notes }
}

const sqlType = (name: string) => (/^(id|num|cod|edad|anio|año|cantidad|nota|precio|n_|nº)/i.test(name) || /^(id|num)$/i.test(name) ? "INTEGER" : "VARCHAR(50)")

export function toSql(tables: Table[], model: Model): string {
  const typeOf = new Map<string, string>()
  for (const e of model.entities) for (const a of e.attrs) typeOf.set(`${e.name}.${a}`, sqlType(a))
  return tables
    .map((t) => {
      const lines = t.columns.map((c) => {
        const base = typeOf.get(`${t.name}.${c.name}`) ?? sqlType(c.name.replace(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+_/, ""))
        return `  ${c.name} ${base}${c.pk || c.nullable ? "" : " NOT NULL"}${c.unique ? " UNIQUE" : ""}`
      })
      const pk = t.columns.filter((c) => c.pk).map((c) => c.name)
      lines.push(`  PRIMARY KEY (${pk.join(", ")})`)
      for (const fk of t.fks) lines.push(`  FOREIGN KEY (${fk.columns.join(", ")}) REFERENCES ${fk.table}(${fk.refColumns.join(", ")})`)
      return `CREATE TABLE ${t.name} (\n${lines.join(",\n")}\n);`
    })
    .join("\n\n")
}
