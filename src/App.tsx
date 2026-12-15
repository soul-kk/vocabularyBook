import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { liveQuery } from 'dexie'
import { db } from './db'
import { seedPositions } from './seed'
import { errorText } from './errorText'
import { RelationEditor } from './features/relations/RelationEditor'
import { RelationsManager } from './features/relations/RelationsManager'
import type { Neighbor } from './features/relations/types'
import { FocusGraph } from './features/word-detail/FocusGraph'
import { WordEditor } from './features/word-editor/WordEditor'
import { normalize, otherEnd, parseBackup, type Backup, type Book, type Word } from './model'
import { Confirm } from './ui/Confirm'
import { Overview } from './Overview'
import { Toolbar } from './Toolbar'
import { followLink, homePath, usePath, wordKey, wordPath } from './routes'

type RelationSession = { word: Word; fromEditor: boolean } & (
  { kind: 'relations' } | { kind: 'connect'; neighbor?: Neighbor } | { kind: 'unlink'; neighbor: Neighbor }
)

type Modal =
  | { kind: 'add' }
  | { kind: 'edit' | 'remove'; word: Word }
  | RelationSession
  | { kind: 'import'; backup: Backup }
  | { kind: 'remove-examples' }

const emptyBook: Book = { words: [], relations: [] }

function editSessionWord(modal: Modal | undefined) {
  if (modal?.kind === 'edit' || (modal && 'fromEditor' in modal && modal.fromEditor)) return modal.word
}

export default function App() {
  const [book, setBook] = useState<Book>()
  const [dbError, setDbError] = useState('')
  const { path, navigate } = usePath()
  const onHome = path === homePath
  const [modal, setModal] = useState<Modal>()
  const editingWord = editSessionWord(modal)
  const [notice, setNotice] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const view = book ?? emptyBook
  const spelling = wordKey(path)
  const word = spelling ? view.words.find((w) => normalize(w.text) === spelling) : undefined
  const byId = useMemo(() => new Map(view.words.map((w) => [w.id, w])), [view.words])
  const neighbors = useMemo(
    (): Neighbor[] =>
      word
        ? view.relations
            .flatMap((relation) => {
              const id = otherEnd(relation, word.id)
              const neighbor = id && byId.get(id)
              return neighbor ? [{ word: neighbor, relation }] : []
            })
            .sort((a, b) => a.word.text.localeCompare(b.word.text))
        : [],
    [word, view.relations, byId],
  )
  const examplesCount = view.words.filter((w) => seedPositions.has(w.id)).length
  const closeModal = () => setModal(undefined)
  const add = () => setModal({ kind: 'add' })
  const manageRelations = (target: Word, fromEditor = false) =>
    setModal({ kind: 'relations', word: target, fromEditor })
  const selectWord = (next: Word) => navigate(wordPath(next.text))
  const selectId = (id: string) => {
    const next = byId.get(id)
    if (next) selectWord(next)
  }

  useEffect(() => {
    const subscription = liveQuery(() => db.readBook()).subscribe({
      next: setBook,
      error: (error) => setDbError(`无法读取本地词库：${errorText(error)}`),
    })
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3800)
    return () => window.clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    setModal(undefined)
  }, [path])
  const title = word ? `${word.text} · 单词图谱` : '单词图谱'
  useEffect(() => {
    document.title = title
  }, [title])
  useEffect(() => {
    const returnOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !modal) navigate(homePath)
    }
    window.addEventListener('keydown', returnOnEscape)
    return () => window.removeEventListener('keydown', returnOnEscape)
  }, [modal, navigate])

  async function changeMastery(current: Word, direction: -1 | 1) {
    try {
      await db.stepMastery(current.id, direction)
    } catch (err) {
      setNotice(errorText(err))
    }
  }

  function speak(w: Word) {
    if (!('speechSynthesis' in window)) {
      setNotice('此浏览器不支持语音朗读。')
      return
    }
    const speech = new SpeechSynthesisUtterance(w.text)
    speech.lang = 'en-US'
    speech.onerror = (e) => {
      if (e.error !== 'canceled' && e.error !== 'interrupted') setNotice('无法播放发音，请检查系统的英文语音设置。')
    }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(speech)
  }
  async function exportBook() {
    try {
      const backup: Backup = { version: 1, ...(await db.readBook()) }
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `lexicon-atlas-${new Date().toISOString().slice(0, 10)}.json`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('备份已导出。')
    } catch (err) {
      setNotice(errorText(err))
    }
  }
  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('备份文件不能超过 10 MB。')
      let input: unknown
      try {
        input = JSON.parse(await file.text())
      } catch {
        throw new Error('无法读取此文件，请选择 JSON 备份。')
      }
      setModal({ kind: 'import', backup: parseBackup(input) })
    } catch (err) {
      setNotice(errorText(err))
    }
  }

  return (
    <div className="app-shell">
      <Toolbar
        words={view.words}
        ready={!!book && !dbError}
        hasExamples={examplesCount > 0}
        select={selectId}
        add={add}
        importBook={() => fileInput.current?.click()}
        exportBook={exportBook}
        removeExamples={() => setModal({ kind: 'remove-examples' })}
      />
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={readBackup}
        aria-label="导入备份文件"
      />
      <main className="workspace">
        {book && !dbError && <Overview book={view} active={onHome} select={selectId} />}
        {dbError && (
          <div className="storage-error" role="alert">
            <p>{dbError}</p>
            <button type="button" className="button secondary" onClick={() => location.reload()}>
              重新加载
            </button>
          </div>
        )}
        {book && !dbError && !onHome && !word && (
          <div className="storage-error">
            <p role="status">词库里没有这个单词。</p>
            <a href={homePath} className="button secondary" onClick={(e) => followLink(e, () => navigate(homePath))}>
              返回图谱总览
            </a>
          </div>
        )}
        {word && (
          <FocusGraph
            key={word.id}
            word={word}
            neighbors={neighbors}
            select={selectWord}
            home={() => navigate(homePath)}
            edit={() => setModal({ kind: 'edit', word })}
            manage={() => manageRelations(word)}
            remove={() => setModal({ kind: 'remove', word })}
            speak={() => speak(word)}
            changeMastery={(direction) => changeMastery(word, direction)}
          />
        )}
      </main>
      <div className="notices" role="status">
        {notice && <span>{notice}</span>}
      </div>
      {(modal?.kind === 'add' || editingWord) && (
        <WordEditor
          key={editingWord ? `edit-${editingWord.id}` : 'new'}
          close={closeModal}
          active={modal?.kind === 'edit' || modal?.kind === 'add'}
          word={editingWord}
          manage={editingWord ? () => manageRelations(editingWord, true) : undefined}
          save={async (input) => {
            await db.saveWord(input, editingWord?.id)
            setBook(await db.readBook())
            navigate(wordPath(input.text), !!editingWord)
            closeModal()
            setNotice(editingWord ? '单词已更新。' : '单词已添加。')
          }}
        />
      )}
      {modal?.kind === 'relations' && (
        <RelationsManager
          word={modal.word}
          neighbors={neighbors}
          fromEditor={modal.fromEditor}
          close={modal.fromEditor ? () => setModal({ kind: 'edit', word: modal.word }) : closeModal}
          add={() => setModal({ ...modal, kind: 'connect' })}
          edit={(neighbor) => setModal({ ...modal, kind: 'connect', neighbor })}
          remove={(neighbor) => setModal({ ...modal, kind: 'unlink', neighbor })}
        />
      )}
      {modal?.kind === 'connect' && (
        <RelationEditor
          word={modal.word}
          existing={modal.neighbor ? { word: modal.neighbor.word, name: modal.neighbor.relation.name } : undefined}
          available={view.words.filter((w) => w.id !== modal.word.id && !neighbors.some((n) => n.word.id === w.id))}
          close={() => manageRelations(modal.word, modal.fromEditor)}
          save={async (target, name) => {
            await db.saveRelation(modal.word.id, target, name, !!modal.neighbor)
            manageRelations(modal.word, modal.fromEditor)
            setNotice(modal.neighbor ? '关系已更新。' : '联系已建立。')
          }}
        />
      )}
      {modal?.kind === 'remove' && (
        <Confirm
          title={`删除 ${modal.word.text}？`}
          destructive
          actionLabel="删除单词"
          description={`它的 ${neighbors.length} 条联系也将被删除，其他单词不受影响。`}
          close={closeModal}
          action={async () => {
            await db.removeWord(modal.word.id)
            navigate(homePath, true)
            closeModal()
            setNotice('单词已删除。')
          }}
        />
      )}
      {modal?.kind === 'unlink' && (
        <Confirm
          title="移除这条联系？"
          destructive
          actionLabel="移除联系"
          description={`${modal.word.text} 与 ${modal.neighbor.word.text} 将不再相连；两个单词都会保留。`}
          close={() => manageRelations(modal.word, modal.fromEditor)}
          action={async () => {
            await db.removeRelation(modal.word.id, modal.neighbor.word.id)
            manageRelations(modal.word, modal.fromEditor)
            setNotice('联系已移除。')
          }}
        />
      )}
      {modal?.kind === 'import' && (
        <Confirm
          title="导入备份并替换词库？"
          destructive
          actionLabel="替换词库"
          description={`备份含 ${modal.backup.words.length} 个单词和 ${modal.backup.relations.length} 条联系。导入将替换当前词库，建议先导出当前数据。`}
          close={closeModal}
          action={async () => {
            await db.replaceBook(modal.backup)
            navigate(homePath, true)
            closeModal()
            setNotice('词库已导入。')
          }}
        />
      )}
      {modal?.kind === 'remove-examples' && (
        <Confirm
          title="删除示例词？"
          destructive
          actionLabel="删除示例词"
          description={`将删除 ${examplesCount} 个预置单词（包括对它们的修改）及相关联系。你自己添加的单词和它们之间的联系会保留。`}
          close={closeModal}
          action={async () => {
            await db.removeExamples()
            if (word && seedPositions.has(word.id)) navigate(homePath, true)
            closeModal()
            setNotice('示例词已删除。')
          }}
        />
      )}
    </div>
  )
}
