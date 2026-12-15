import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link2, Pencil, Plus, X } from 'lucide-react'
import type { Neighbor } from './Focus'
import { levels, searchWords, type Mastery, type Word, type WordInput } from './model'

export function Dialog({ title, subtitle, close, children, active = true }: {
  title: string; subtitle?: string; close: () => void; children: ReactNode; active?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const node = ref.current
    if (!node || !active) return
    node.showModal()
    node.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    return () => node.close()
  }, [active])
  return <dialog ref={ref} className="dialog" aria-labelledby={titleId}
    onCancel={e => { e.preventDefault(); close() }}>
    <div className="dialog-head">
      <div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      <button className="icon-button" type="button" onClick={close} aria-label="关闭弹窗"><X size={20} /></button>
    </div>
    {children}
  </dialog>
}

export const errorText = (error: unknown) => error instanceof Error ? error.message : '操作失败，请重试。'

export function WordEditor({ word, close, save, manage, active }: {
  word?: Word; close: () => void; save: (input: WordInput) => Promise<void>; manage?: () => void; active: boolean
}) {
  const [input, setInput] = useState<WordInput>(() => word ?? {
    text: '', senses: [{ pos: '', meaning: '' }], phonetic: '', examples: [], notes: '', mastery: 0,
  })
  const [examples, setExamples] = useState(input.examples.join('\n'))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const change = <K extends keyof WordInput>(key: K, value: WordInput[K]) =>
    setInput(i => ({ ...i, [key]: value }))
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try { await save({ ...input, examples: examples.split('\n') }) }
    catch (err) { setError(errorText(err)); setBusy(false) }
  }
  const dismiss = () => { if (!busy) close() }
  return <Dialog title={word ? '编辑单词' : '添加单词'} close={dismiss} active={active}>
    <form onSubmit={submit} className="editor">
      <label className="field"><span>单词 <b>*</b></span>
        <input required data-initial-focus value={input.text} maxLength={100} placeholder="例如 latitude"
          onChange={e => change('text', e.target.value)} />
      </label>
      <fieldset className="senses"><legend>词性与中文释义 <b>*</b></legend>
        {input.senses.map((sense, i) => <div className="sense-row" key={i}>
          <input required aria-label={`词性 ${i + 1}`} placeholder="n. / v. / adj." maxLength={40}
            value={sense.pos} onChange={e => change('senses', input.senses.map((s, j) => j === i ? { ...s, pos: e.target.value } : s))} />
          <input required aria-label={`中文释义 ${i + 1}`} placeholder="例如 纬度；自由度" maxLength={300}
            value={sense.meaning} onChange={e => change('senses', input.senses.map((s, j) => j === i ? { ...s, meaning: e.target.value } : s))} />
          {input.senses.length > 1 && <button type="button" className="icon-button" aria-label={`移除第 ${i + 1} 组释义`}
            onClick={() => change('senses', input.senses.filter((_, j) => i !== j))}><X size={16} /></button>}
        </div>)}
        <button type="button" className="text-button" onClick={() => change('senses', [...input.senses, { pos: '', meaning: '' }])}>
          <Plus size={15} /> 添加一组释义
        </button>
      </fieldset>
      <div className="field-pair">
        <label className="field"><span>音标 <small>可选</small></span>
          <input value={input.phonetic} maxLength={100} placeholder="ˈlætɪtjuːd" onChange={e => change('phonetic', e.target.value)} />
        </label>
        <label className="field"><span>掌握度</span>
          <select value={input.mastery} onChange={e => change('mastery', Number(e.target.value) as Mastery)}>
            {levels.map((level, i) => <option value={i} key={level.label}>{level.label}</option>)}
          </select>
        </label>
      </div>
      <label className="field"><span>例句 <small>可选，每行一句</small></span>
        <textarea rows={2} value={examples} onChange={e => setExamples(e.target.value)} placeholder="写一句能帮你记住它的话…" />
      </label>
      <label className="field"><span>备注 <small>可选</small></span>
        <textarea rows={2} value={input.notes} onChange={e => change('notes', e.target.value)} placeholder="易混点、联想，或自己的记忆方法…" />
      </label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="dialog-actions">
        {manage && <button type="button" className="text-button manage-relations" disabled={busy} onClick={manage}><Link2 size={15} /> 管理联系</button>}
        <button type="button" className="button secondary" onClick={dismiss} disabled={busy}>取消</button>
        <button type="submit" className="button primary" disabled={busy}>{busy ? '保存中…' : '保存单词'}</button>
      </div>
    </form>
  </Dialog>
}

export function RelationsManager({ word, neighbors, add, edit, remove, close }: {
  word: Word; neighbors: Neighbor[]; add: () => void; edit: (neighbor: Neighbor) => void
  remove: (neighbor: Neighbor) => void; close: () => void
}) {
  return <Dialog title="管理联系" subtitle={word.text} close={close}>
    <div className="manage-list">
      {neighbors.map(neighbor => <div className="manage-row" key={neighbor.word.id}>
        <div><strong lang="en">{neighbor.word.text}</strong>
          {neighbor.relation.name && <small>{neighbor.relation.name}</small>}</div>
        <button type="button" className="icon-button" aria-label={`编辑与 ${neighbor.word.text} 的关系`} onClick={() => edit(neighbor)}><Pencil size={15} /></button>
        <button type="button" className="icon-button remove" aria-label={`移除与 ${neighbor.word.text} 的联系`} onClick={() => remove(neighbor)}><X size={15} /></button>
      </div>)}
      {neighbors.length === 0 && <p className="empty-inline">还没有关联词。</p>}
    </div>
    <div className="dialog-actions">
      <button type="button" className="button secondary" onClick={close}>返回编辑</button>
      <button type="button" className="button primary" onClick={add}><Plus size={16} /> 添加联系</button>
    </div>
  </Dialog>
}

export function RelationEditor({ word, existing, available, close, save }: {
  word: Word; existing?: { word: Word; name: string }; available: Word[]; close: () => void
  save: (target: string, name: string) => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(existing?.word)
  const [name, setName] = useState(existing?.name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const candidates = searchWords(available, query)
  const dismiss = () => { if (!busy) close() }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!target) return
    setBusy(true)
    setError('')
    try { await save(target.id, name) }
    catch (err) { setBusy(false); setError(errorText(err)) }
  }
  return <Dialog title={existing ? '编辑关系' : '建立联系'} subtitle={`为 ${word.text} ${existing ? '修改关系名称' : '连接一个已有单词'}。`} close={dismiss}>
    <form className="editor" onSubmit={submit}>
      {!existing && <label className="field"><span>关联单词</span>
        <input data-initial-focus placeholder="搜索英文或中文释义" value={query} onChange={e => setQuery(e.target.value)} />
      </label>}
      {!existing && !target && <div className="candidate-list">
        {candidates.map(w => <button className="search-result" type="button" key={w.id} onClick={() => setTarget(w)}>
          <strong>{w.text}</strong><span>{w.senses[0].meaning}</span>
        </button>)}
        {!candidates.length && <p className="empty-inline">{available.length ? '没有符合搜索的单词。' : '没有尚未关联的单词。请先添加其他单词。'}</p>}
      </div>}
      {target && <div className="target"><Link2 size={17} /><strong>{target.text}</strong>
        {!existing && <button type="button" className="text-button" onClick={() => setTarget(undefined)}>更换</button>}
      </div>}
      <label className="field"><span>关系名称 <small>可选</small></span>
        <input data-initial-focus={existing ? true : undefined} placeholder="例如：长得像易混淆、近义词" maxLength={60}
          value={name} onChange={e => setName(e.target.value)} />
      </label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={dismiss}>取消</button>
        <button type="submit" className="button primary" disabled={!target || busy}>{existing ? '保存关系' : '建立联系'}</button>
      </div>
    </form>
  </Dialog>
}

export function Confirm({ title, description, actionLabel, destructive, close, action }: {
  title: string; description: string; actionLabel: string; destructive?: boolean; close: () => void; action: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dismiss = () => { if (!busy) close() }
  return <Dialog title={title} subtitle={description} close={dismiss}>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="dialog-actions">
      <button data-initial-focus type="button" className="button secondary" onClick={dismiss} disabled={busy}>取消</button>
      <button type="button" className={`button ${destructive ? 'danger' : 'primary'}`} disabled={busy} onClick={async () => {
        setBusy(true)
        try { await action() } catch (err) { setError(errorText(err)); setBusy(false) }
      }}>{actionLabel}</button>
    </div>
  </Dialog>
}
