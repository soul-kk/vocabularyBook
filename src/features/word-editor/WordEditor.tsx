import { useState, type FormEvent } from 'react'
import { Link2, Plus, X } from 'lucide-react'
import { errorText } from '../../errorText'
import { levels, type Mastery, type Sense, type Word, type WordInput } from '../../model'
import { Dialog } from '../../ui/Dialog'

const commonPartsOfSpeech = [
  ['n.', '名词'],
  ['v.', '动词'],
  ['adj.', '形容词'],
  ['adv.', '副词'],
  ['prep.', '介词'],
] as const
const otherPartsOfSpeech = [
  ['vt.', '及物动词'],
  ['vi.', '不及物动词'],
  ['pron.', '代词'],
  ['conj.', '连词'],
  ['art.', '冠词'],
  ['det.', '限定词'],
  ['num.', '数词'],
  ['aux.', '助动词'],
  ['modal', '情态动词'],
  ['int.', '感叹词'],
  ['phr.', '短语'],
] as const

const otherChoice = 'other'
type WordDraft = Omit<WordInput, 'senses'> & { senses: (Omit<Sense, 'pos'> & { pos: string | null })[] }

function PartOfSpeech({
  value,
  index,
  legacy,
  change,
}: {
  value: string | null
  index: number
  legacy: string[]
  change: (value: string | null) => void
}) {
  const isOther = value !== '' && !commonPartsOfSpeech.some(([pos]) => pos === value)
  return (
    <div className="sense-part">
      <select
        required
        aria-label={`词性 ${index}`}
        value={isOther ? otherChoice : (value ?? '')}
        onChange={(e) => change(e.target.value === otherChoice ? null : e.target.value)}
      >
        <option value="" disabled>
          选择词性
        </option>
        {commonPartsOfSpeech.map(([pos, label]) => (
          <option key={pos} value={pos}>
            {pos} {label}
          </option>
        ))}
        <option value={otherChoice}>其他</option>
      </select>
      {isOther && (
        <select required aria-label={`其他词性 ${index}`} value={value ?? ''} onChange={(e) => change(e.target.value)}>
          <option value="" disabled>
            选择其他词性
          </option>
          {otherPartsOfSpeech.map(([pos, label]) => (
            <option key={pos} value={pos}>
              {pos} {label}
            </option>
          ))}
          {legacy.map((pos) => (
            <option key={pos} value={pos}>
              {pos}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

export function WordEditor({
  word,
  close,
  save,
  manage,
  active,
}: {
  word?: Word
  close: () => void
  save: (input: WordInput) => Promise<void>
  manage?: () => void
  active: boolean
}) {
  const [input, setInput] = useState<WordDraft>(
    () =>
      word ?? {
        text: '',
        senses: [{ pos: '', meaning: '' }],
        phonetic: '',
        examples: [],
        notes: '',
        mastery: 0,
      },
  )
  const [examples, setExamples] = useState(input.examples.join('\n'))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Older entries and imported backups may have custom or combined parts of speech.
  const existingParts = [...new Set(word?.senses.map((sense) => sense.pos))].filter(
    (pos) => ![...commonPartsOfSpeech, ...otherPartsOfSpeech].some(([value]) => value === pos),
  )
  const change = <K extends keyof WordDraft>(key: K, value: WordDraft[K]) => setInput((i) => ({ ...i, [key]: value }))
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const senses = input.senses.map((sense) => ({ ...sense, pos: sense.pos ?? '' }))
    try {
      await save({ ...input, senses, examples: examples.split('\n') })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  const dismiss = () => {
    if (!busy) close()
  }
  return (
    <Dialog title={word ? '编辑单词' : '添加单词'} close={dismiss} active={active}>
      <form onSubmit={submit} className="editor">
        <label className="field">
          <span>
            单词 <b>*</b>
          </span>
          <input
            required
            data-initial-focus
            value={input.text}
            maxLength={100}
            onChange={(e) => change('text', e.target.value)}
          />
        </label>
        <fieldset className="senses">
          <legend>
            词性与中文释义 <b>*</b>
          </legend>
          {input.senses.map((sense, i) => (
            <div className="sense-row" key={i}>
              <PartOfSpeech
                value={sense.pos}
                index={i + 1}
                legacy={existingParts}
                change={(pos) =>
                  change(
                    'senses',
                    input.senses.map((s, j) => (j === i ? { ...s, pos } : s)),
                  )
                }
              />
              <input
                required
                aria-label={`中文释义 ${i + 1}`}
                maxLength={300}
                value={sense.meaning}
                onChange={(e) =>
                  change(
                    'senses',
                    input.senses.map((s, j) => (j === i ? { ...s, meaning: e.target.value } : s)),
                  )
                }
              />
              {input.senses.length > 1 && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`移除第 ${i + 1} 组释义`}
                  onClick={() =>
                    change(
                      'senses',
                      input.senses.filter((_, j) => i !== j),
                    )
                  }
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="text-button"
            onClick={() => change('senses', [...input.senses, { pos: '', meaning: '' }])}
          >
            <Plus size={15} /> 添加一组释义
          </button>
        </fieldset>
        <div className="field-pair">
          <label className="field">
            <span>音标</span>
            <input value={input.phonetic} maxLength={100} onChange={(e) => change('phonetic', e.target.value)} />
          </label>
          <label className="field">
            <span>掌握度</span>
            <select value={input.mastery} onChange={(e) => change('mastery', Number(e.target.value) as Mastery)}>
              {levels.map((level, i) => (
                <option value={i} key={level.label}>
                  {level.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>例句</span>
          <textarea rows={2} value={examples} onChange={(e) => setExamples(e.target.value)} />
        </label>
        <label className="field">
          <span>备注</span>
          <textarea rows={2} value={input.notes} onChange={(e) => change('notes', e.target.value)} />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          {manage && (
            <button type="button" className="text-button manage-relations" disabled={busy} onClick={manage}>
              <Link2 size={15} /> 管理联系
            </button>
          )}
          <button type="button" className="button secondary" onClick={dismiss} disabled={busy}>
            取消
          </button>
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? '保存中…' : '保存单词'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
