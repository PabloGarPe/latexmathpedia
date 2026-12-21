import MiniSearch, { type Query, type SearchResult as Hit } from "minisearch"
import { queryWords, stem, tokenize, wordsOf } from "./search-text.ts"
import type { SearchItem, SearchOutcome, SearchResult } from "./search.ts"

// Motor de los dos buscadores, el global y el de `/herramientas` (#582), sobre MiniSearch (índice invertido
// y BM25). Aparte de `search.ts` para que la cabecera no lo cargue hasta que se abre el buscador.
//
// Cada palabra entra por lo escrito (entera o como inicio de otra) o por su raíz, que vale menos porque
// junta alguna que no debe («media» y «medio»). Se devuelve el primero de estos niveles que dé algo:
// todas las palabras; todas, con erratas; y lo más parecido (`approximate`).

const BOOST = { title: 4, keywords: 2.5, inheritedKeywords: 1.2, context: 1 }
const STEM_WEIGHT = 0.5
const WEIGHTS = { fuzzy: 0.35, prefix: 0.3 }
// La consulta es justo el título o una palabra clave («cálculo 1»), o va seguida dentro de uno de ellos.
const EXACT_PHRASE = 2
const INNER_PHRASE = 1.3
const MAX_APPROXIMATE = 12
// Una palabra que está en tan pocos sitios basta por sí sola para darlos como parecidos.
const RARE = 3

// Letras de más, de menos o cambiadas que se perdonan.
const typos = (word: string) => (/\d/.test(word) || word.length < 5 ? false : word.length < 8 ? 1 : 2)

const phraseOf = (text: string) => queryWords(text).map(stem).join(" ")

type Document = { id: number; title: string; keywords: string; inheritedKeywords: string; context: string }

export function createSearch(items: SearchItem[]): (query: string) => SearchOutcome {
  const index = new MiniSearch<Document>({
    fields: ["title", "keywords", "inheritedKeywords", "context"],
    tokenize,
    processTerm: (word) => {
      const root = stem(word)
      return root === word ? word : [word, root]
    },
  })
  index.addAll(
    items.map((item, id) => ({
      id,
      title: item.title,
      keywords: (item.keywords ?? []).join(" · "),
      inheritedKeywords: (item.inheritedKeywords ?? []).join(" · "),
      context: [item.context, item.hiddenContext].filter(Boolean).join(" · "),
    })),
  )
  const phrases = items.map((item) => ({ title: phraseOf(item.title), keywords: (item.keywords ?? []).map(phraseOf) }))

  const wordQuery = (word: string, isLast: boolean, fuzzy: boolean): Query => {
    const asIs = (term: string) => term
    const root = stem(word)
    return {
      combineWith: "OR",
      queries: [
        // Una letra suelta solo es el inicio de otra palabra si es lo último: se está escribiendo.
        { queries: [word], prefix: word.length > 1 || isLast, fuzzy: fuzzy && typos(word), processTerm: asIs },
        ...(root === word ? [] : [{ queries: [root], processTerm: asIs, boost: scaled(STEM_WEIGHT) }]),
      ],
    }
  }

  return (query) => {
    const words = queryWords(query)
    if (words.length === 0) return { results: [], approximate: false }
    // Una letra suelta («distribución t», «inverso módulo n») ordena, pero no descarta.
    const long = words.filter((word) => !/^\p{L}$/u.test(word))
    const required = long.length > 0 ? long : words
    const optional = words.filter((word) => !required.includes(word))
    const run = (combineWith: "AND" | "OR", fuzzy: boolean) =>
      index.search({ combineWith, queries: required.map((word) => wordQuery(word, word === words.at(-1), fuzzy)) }, { boost: BOOST, weights: WEIGHTS })

    let hits = run("AND", false)
    if (hits.length === 0) hits = run("AND", true)
    const approximate = hits.length === 0 && required.length > 1
    if (approximate) hits = closest(run("OR", false), required)

    const extra = new Map(optional.length > 0 ? index.search({ combineWith: "OR", queries: optional }, { boost: BOOST, processTerm: (term) => term }).map((hit) => [hit.id, hit]) : [])

    const phrase = words.map(stem).join(" ")
    const results = hits.map((hit) => {
      const more = extra.get(hit.id)
      const score = (hit.score + (more?.score ?? 0)) * phraseBonus(phrases[hit.id as number], phrase)
      return toResult(items[hit.id as number], { ...hit.match, ...more?.match }, words, score)
    })
    results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "es"))
    return { results: approximate ? results.slice(0, MAX_APPROXIMATE) : results, approximate: approximate && results.length > 0 }
  }
}

// Lo que tiene al menos la mitad de las palabras o alguna que casi nada más tiene («karnaugh de 4 variables»;
// un número suelto no cuenta como rara).
function closest(hits: Hit[], words: string[]): Hit[] {
  const found = hits.map((hit) => words.filter((word) => hit.queryTerms.includes(word) || hit.queryTerms.includes(stem(word))))
  const rare = new Set(words.filter((word) => !/^\d+$/.test(word) && found.filter((own) => own.includes(word)).length <= RARE))
  return hits.filter((_, i) => found[i].length >= Math.ceil(words.length / 2) || found[i].some((word) => rare.has(word)))
}

const scaled = (factor: number) => Object.fromEntries(Object.entries(BOOST).map(([field, value]) => [field, value * factor]))

function phraseBonus(own: { title: string; keywords: string[] }, phrase: string): number {
  if (own.title === phrase || own.keywords.includes(phrase)) return EXACT_PHRASE
  if (!phrase.includes(" ")) return 1
  return [own.title, ...own.keywords].some((text) => ` ${text} `.includes(` ${phrase} `)) ? INNER_PHRASE : 1
}

// Qué ha casado: los tramos del título y, si alguna palabra solo ha entrado por palabras clave, cuáles.
function toResult(item: SearchItem, match: Hit["match"], words: string[], score: number): SearchResult {
  const matchedIn = (word: string, fields: string[]) => [word, stem(word)].some((term) => match[term]?.some((field) => fields.includes(field)))

  const ranges = wordsOf(item.title)
    .filter((word) => matchedIn(word.text, ["title"]))
    .map((word): [number, number] => {
      // Si lo escrito es el inicio de la palabra se marca solo eso; si ha casado por la raíz o con una errata, entera.
      const typed = Math.max(0, ...words.filter((token) => word.text.startsWith(token)).map((token) => token.length))
      return [word.start, typed > 0 ? word.start + typed : word.end]
    })

  const terms = Object.keys(match)
  const isTermOf = (term: string, word: string) => term.startsWith(word) || term === stem(word)
  const viaKeywords = words.flatMap((word) => {
    // Con una errata, el término no empieza como lo escrito: son los que no son de ninguna otra palabra.
    const own = terms.filter((term) => isTermOf(term, word))
    const from = own.length > 0 ? own : terms.filter((term) => !words.some((other) => isTermOf(term, other)))
    if (from.some((term) => match[term].some((field) => field === "title" || field === "context"))) return []
    return [...(item.keywords ?? []), ...(item.inheritedKeywords ?? [])].filter((keyword) => tokenize(keyword).some((text) => from.includes(text) || from.includes(stem(text))))
  })
  return { ...item, score, ranges, viaKeywords: [...new Set(viaKeywords)] }
}
