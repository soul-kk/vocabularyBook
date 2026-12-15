import Dexie, { type Table } from 'dexie'
import { seedBook, seedPositions } from './seed'
import {
  cleanWord,
  normalize,
  pair,
  parseBackup,
  type Book,
  type Mastery,
  type Relation,
  type Word,
  type WordInput,
} from './model'

type StoredWord = Word & { spelling: string }
export class VocabularyDB extends Dexie {
  words!: Table<StoredWord, string>
  relations!: Table<Relation, [string, string]>

  constructor(name = 'lexicon-atlas') {
    super(name)
    this.version(1).stores({ words: 'id,&spelling', relations: '[a+b],a,b' })
    this.on('populate', async () => {
      const { words, relations } = seedBook()
      await this.words.bulkAdd(words.map(storeWord))
      await this.relations.bulkAdd(relations)
    })
  }

  readBook(): Promise<Book> {
    return this.transaction('r', this.words, this.relations, async () => {
      const [words, relations] = await Promise.all([this.words.toArray(), this.relations.toArray()])
      return {
        words: words.map(({ id, text, senses, mastery, phonetic, examples, notes }) => ({
          id,
          text,
          senses,
          mastery,
          phonetic,
          examples,
          notes,
        })),
        relations,
      }
    })
  }

  async saveWord(input: WordInput, id?: string) {
    const clean = cleanWord(input)
    return this.transaction('rw', this.words, async () => {
      const spelling = normalize(clean.text)
      const existing = await this.words.where('spelling').equals(spelling).first()
      if (existing && existing.id !== id) throw new Error('这个单词已经存在，可以在原单词上添加词性和释义。')
      if (id && !(await this.words.get(id))) throw new Error('这个单词已不存在。')
      const key = id ?? crypto.randomUUID()
      await this.words.put({ ...clean, id: key, spelling })
      return key
    })
  }

  async stepMastery(id: string, direction: -1 | 1) {
    return this.transaction('rw', this.words, async () => {
      const word = await this.words.get(id)
      if (!word) throw new Error('这个单词已不存在。')
      const mastery = Math.max(0, Math.min(3, word.mastery + direction)) as Mastery
      if (mastery !== word.mastery) await this.words.update(id, { mastery })
      return mastery
    })
  }

  async removeWord(id: string) {
    await this.transaction('rw', this.words, this.relations, async () => {
      await this.relations.where('a').equals(id).or('b').equals(id).delete()
      await this.words.delete(id)
    })
  }

  async removeExamples() {
    await this.transaction('rw', this.words, this.relations, async () => {
      const ids = [...seedPositions.keys()]
      const keys = await this.relations.where('a').anyOf(ids).or('b').anyOf(ids).primaryKeys()
      await this.relations.bulkDelete(keys)
      await this.words.bulkDelete(ids)
    })
  }

  async saveRelation(from: string, to: string, name: string, editing = false) {
    if (from === to) throw new Error('不能把单词与自身相连。')
    const [a, b] = pair(from, to)
    await this.transaction('rw', this.words, this.relations, async () => {
      if (!(await this.words.get(a)) || !(await this.words.get(b))) throw new Error('至少有一个单词已不存在。')
      const current = await this.relations.get([a, b])
      if (current && !editing) throw new Error('这两个单词之间已经有联系。')
      if (!current && editing) throw new Error('这条联系已不存在。')
      await this.relations.put({ a, b, name: name.trim() })
    })
  }

  async removeRelation(from: string, to: string) {
    await this.relations.delete(pair(from, to))
  }

  async replaceBook(backup: unknown) {
    const { words, relations } = parseBackup(backup)
    await this.transaction('rw', this.words, this.relations, async () => {
      await this.relations.clear()
      await this.words.clear()
      await this.words.bulkAdd(words.map(storeWord))
      await this.relations.bulkAdd(relations)
    })
  }
}
const storeWord = (w: Word): StoredWord => ({ ...w, spelling: normalize(w.text) })
export const db = new VocabularyDB()
