export const levels = [
  { label: '生词', color: '#b48a48' },
  { label: '见过', color: '#88968f' },
  { label: '基本掌握', color: '#4a8777' },
  { label: '熟练', color: '#245c50' },
] as const

export type Mastery = 0 | 1 | 2 | 3
export type Sense = { pos: string; meaning: string }
export type WordInput = {
  text: string
  senses: Sense[]
  phonetic: string
  examples: string[]
  notes: string
  mastery: Mastery
}
export type Word = WordInput & { id: string }
export type Relation = { a: string; b: string; name: string }
export type Book = { words: Word[]; relations: Relation[] }
export type Backup = Book & { version: 1 }

export const normalize = (value: string) => value.trim().normalize('NFKC').toLowerCase()
export const pair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a])
export const otherEnd = (relation: Relation, id: string) =>
  relation.a === id ? relation.b : relation.b === id ? relation.a : null

export function searchWords(words: Word[], query: string) {
  const q = normalize(query)
  const matches = (w: Word) =>
    q
      .split(/\s+/)
      .every((token) => [w.text, ...w.senses.map((s) => s.meaning)].some((s) => normalize(s).includes(token)))
  const rank = (w: Word) => (normalize(w.text) === q ? 0 : normalize(w.text).startsWith(q) ? 1 : 2)
  return words.filter(matches).sort((a, b) => rank(a) - rank(b) || a.text.localeCompare(b.text))
}

export function cleanWord(input: WordInput): WordInput {
  const text = input.text.trim()
  if (!text) throw new Error('请输入单词。')
  const senses = input.senses.map((s) => ({ pos: s.pos.trim(), meaning: s.meaning.trim() }))
  if (!senses.length || senses.some((s) => !s.pos || !s.meaning)) throw new Error('请为每组释义填写词性和中文意思。')
  if (!Number.isInteger(input.mastery) || input.mastery < 0 || input.mastery > 3) throw new Error('掌握度无效。')
  return {
    text,
    senses,
    mastery: input.mastery,
    phonetic: input.phonetic.trim(),
    examples: input.examples.map((s) => s.trim()).filter(Boolean),
    notes: input.notes.trim(),
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function parseBackup(input: unknown): Backup {
  const invalid = () => new Error('备份格式不正确，或含有重复单词、重复关系、无效的关系节点。')
  if (!object(input) || input.version !== 1 || !Array.isArray(input.words) || !Array.isArray(input.relations))
    throw invalid()
  const ids = new Set<string>(),
    spellings = new Set<string>(),
    edges = new Set<string>()
  const words = input.words.map((w: unknown): Word => {
    if (
      !object(w) ||
      typeof w.id !== 'string' ||
      !w.id.trim() ||
      ids.has(w.id) ||
      typeof w.text !== 'string' ||
      spellings.has(normalize(w.text)) ||
      typeof w.phonetic !== 'string' ||
      typeof w.notes !== 'string' ||
      typeof w.mastery !== 'number' ||
      !Array.isArray(w.senses) ||
      !Array.isArray(w.examples) ||
      w.examples.some((e) => typeof e !== 'string')
    )
      throw invalid()
    const senses = w.senses.map((s: unknown): Sense => {
      if (!object(s) || typeof s.pos !== 'string' || typeof s.meaning !== 'string') throw invalid()
      return { pos: s.pos, meaning: s.meaning }
    })
    const clean = cleanWord({
      text: w.text,
      senses,
      mastery: w.mastery as Mastery,
      phonetic: w.phonetic,
      examples: w.examples,
      notes: w.notes,
    })
    ids.add(w.id)
    spellings.add(normalize(clean.text))
    return { id: w.id, ...clean }
  })
  const relations = input.relations.map((r: unknown): Relation => {
    if (
      !object(r) ||
      typeof r.a !== 'string' ||
      typeof r.b !== 'string' ||
      typeof r.name !== 'string' ||
      r.a === r.b ||
      !ids.has(r.a) ||
      !ids.has(r.b)
    )
      throw invalid()
    const [a, b] = pair(r.a, r.b)
    const key = JSON.stringify([a, b])
    if (edges.has(key)) throw invalid()
    edges.add(key)
    return { a, b, name: r.name.trim() }
  })
  return { version: 1, words, relations }
}
