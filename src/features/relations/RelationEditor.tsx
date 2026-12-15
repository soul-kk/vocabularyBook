import { useState, type FormEvent } from 'react'
import { Link2 } from 'lucide-react'
import { errorText } from '../../errorText'
import { searchWords, type Word } from '../../model'
import { Dialog } from '../../ui/Dialog'

export function RelationEditor({
  word,
  existing,
  available,
  close,
  save,
}: {
  word: Word
  existing?: { word: Word; name: string }
  available: Word[]
  close: () => void
  save: (target: string, name: string) => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(existing?.word)
  const [name, setName] = useState(existing?.name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const candidates = searchWords(available, query)
  const dismiss = () => {
    if (!busy) close()
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!target) return
    setBusy(true)
    setError('')
    try {
      await save(target.id, name)
    } catch (err) {
      setBusy(false)
      setError(errorText(err))
    }
  }
  return (
    <Dialog
      title={existing ? '编辑关系' : '建立联系'}
      subtitle={`为 ${word.text} ${existing ? '修改关系名称' : '连接一个已有单词'}。`}
      close={dismiss}
    >
      <form className="editor" onSubmit={submit}>
        {!existing && (
          <label className="field">
            <span>关联单词</span>
            <input
              data-initial-focus
              placeholder="搜索英文或中文释义"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        {!existing && !target && (
          <div className="candidate-list">
            {candidates.map((w) => (
              <button className="search-result" type="button" key={w.id} onClick={() => setTarget(w)}>
                <strong>{w.text}</strong>
                <span>{w.senses[0].meaning}</span>
              </button>
            ))}
            {!candidates.length && (
              <p className="empty-inline">
                {available.length ? '没有符合搜索的单词。' : '没有尚未关联的单词。请先添加其他单词。'}
              </p>
            )}
          </div>
        )}
        {target && (
          <div className="target">
            <Link2 size={17} />
            <strong>{target.text}</strong>
            {!existing && (
              <button type="button" className="text-button" onClick={() => setTarget(undefined)}>
                更换
              </button>
            )}
          </div>
        )}
        <label className="field">
          <span>
            关系名称 <small>可选</small>
          </span>
          <input
            data-initial-focus={existing ? true : undefined}
            placeholder="例如：长得像易混淆、近义词"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={dismiss}>
            取消
          </button>
          <button type="submit" className="button primary" disabled={!target || busy}>
            {existing ? '保存关系' : '建立联系'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
