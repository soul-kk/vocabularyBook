import 'fake-indexeddb/auto'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { VocabularyDB } from '../src/db'
import { parseBackup, searchWords, type WordInput } from '../src/model'

const blank = { version: 1, words: [], relations: [] }
const entry = (text: string, meaning = '释义'): WordInput => ({
  text,
  senses: [{ pos: 'n.', meaning }],
  phonetic: '',
  examples: [],
  notes: '',
  mastery: 0,
})

test('录入、搜索、编辑和重开数据库后保留数据', async () => {
  const name = 'book-test-words'
  const db = new VocabularyDB(name)
  try {
    await db.replaceBook(blank)
    await assert.rejects(db.saveWord(entry('  ')), /请输入单词/)
    await assert.rejects(db.saveWord(entry('example', '  ')), /词性和中文意思/)
    const id = await db.saveWord(entry('  Example  ', '例子'))
    await assert.rejects(db.saveWord(entry('Ｅｘａｍｐｌｅ')), /已经存在/)
    assert.equal(searchWords((await db.readBook()).words, '例子')[0].id, id)
    await db.saveWord({ ...entry('Example', '范例'), mastery: 2 }, id)
    db.close()
    const disk = new VocabularyDB(name)
    try {
      const word = (await disk.readBook()).words[0]
      assert.equal(word.id, id)
      assert.equal(word.text, 'Example')
      assert.equal(word.mastery, 2)
      assert.equal(word.senses[0].meaning, '范例')
    } finally {
      disk.close()
    }
  } finally {
    await db.delete()
  }
})

test('掌握度逐档写入且不会超出四档，保留其他字段', async () => {
  const name = 'book-test-mastery'
  const db = new VocabularyDB(name)
  try {
    await db.replaceBook(blank)
    const id = await db.saveWord({ ...entry('anchor'), mastery: 1, notes: '保留备注' })
    assert.equal(await db.stepMastery(id, -1), 0)
    assert.equal(await db.stepMastery(id, -1), 0)
    await Promise.all([db.stepMastery(id, 1), db.stepMastery(id, 1), db.stepMastery(id, 1)])
    assert.equal(await db.stepMastery(id, 1), 3)
    await assert.rejects(db.stepMastery('missing', -1), /已不存在/)
    db.close()
    const disk = new VocabularyDB(name)
    try {
      const [word] = (await disk.readBook()).words
      assert.equal(word.mastery, 3)
      assert.equal(word.notes, '保留备注')
    } finally {
      disk.close()
    }
  } finally {
    await db.delete()
  }
})

test('一对词只存一条无向边，名称可空，删除词时清理两端关系', async () => {
  const db = new VocabularyDB('book-test-relations')
  try {
    await db.replaceBook(blank)
    const a = await db.saveWord(entry('latitude'))
    const b = await db.saveWord(entry('altitude'))
    const c = await db.saveWord(entry('longitude'))
    await db.saveRelation(a, b, '')
    await assert.rejects(db.saveRelation(b, a, '重复'), /已经有联系/)
    await assert.rejects(db.saveRelation(a, a, ''), /自身/)
    await assert.rejects(db.saveRelation(a, 'missing', ''), /已不存在/)
    await db.saveRelation(b, a, ' 易混淆 ', true)
    await db.saveRelation(b, c, '')
    assert.deepEqual((await db.readBook()).relations.map((r) => r.name).sort(), ['', '易混淆'])
    await db.removeWord(b)
    assert.equal((await db.readBook()).relations.length, 0)
    assert.equal((await db.readBook()).words.length, 2)
  } finally {
    await db.delete()
  }
})

test('格式错误的导入不修改当前词库，合法备份可以恢复', async () => {
  const db = new VocabularyDB('book-test-backup')
  try {
    const book = await db.readBook()
    const backup = { version: 1, ...book }
    const edge = book.relations[0]
    assert.throws(() => parseBackup({ ...backup, version: 2 }), /备份格式/)
    assert.throws(
      () => parseBackup({ ...backup, relations: [...book.relations, { a: edge.b, b: edge.a, name: '' }] }),
      /备份格式/,
    )
    await assert.rejects(db.replaceBook({ ...backup, words: [] }))
    assert.deepEqual(await db.readBook(), book)
    await db.replaceBook(blank)
    assert.deepEqual(await db.readBook(), { words: [], relations: [] })
    await db.replaceBook(JSON.parse(JSON.stringify(backup)))
    assert.deepEqual(await db.readBook(), book)
  } finally {
    await db.delete()
  }
})

test('移除示例词保留用户自己添加的词及其联系', async () => {
  const name = 'book-test-seeds'
  const db = new VocabularyDB(name)
  try {
    const [a, b] = await Promise.all([db.saveWord(entry('anchor')), db.saveWord(entry('clear'))])
    await db.saveRelation(a, 'seed-latitude', '')
    await db.saveRelation(a, b, '保留')
    await db.removeExamples()
    const remaining = await db.readBook()
    assert.deepEqual(remaining.words.map((w) => w.text).sort(), ['anchor', 'clear'])
    assert.equal(remaining.relations.length, 1)
    assert.equal(remaining.relations[0].name, '保留')
    db.close()
    const disk = new VocabularyDB(name)
    try {
      assert.deepEqual(await disk.readBook(), remaining)
    } finally {
      disk.close()
    }
  } finally {
    await db.delete()
  }
})
