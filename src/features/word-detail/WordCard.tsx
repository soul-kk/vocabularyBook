import { useEffect, useRef, useState } from 'react'
import { Ellipsis, Link2, Minus, Pencil, Plus, Trash2, Volume2 } from 'lucide-react'
import { levels, type Word } from '../../model'
import { followLink, wordPath } from '../../routes'

export type WordCardProps = {
  word: Word
  edit: () => void
  manage: () => void
  remove: () => void
  speak: () => void
  changeMastery: (direction: -1 | 1) => void
}

function ipa(text: string) {
  return text.startsWith('/') ? text : `/${text}/`
}

function WordMenu({ edit, manage, remove }: Pick<WordCardProps, 'edit' | 'manage' | 'remove'>) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  function run(action: () => void) {
    setOpen(false)
    trigger.current?.focus()
    action()
  }
  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false)
    }
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', cancel)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', cancel)
    }
  }, [open])
  return (
    <div className="word-card-actions" ref={container}>
      <button
        type="button"
        className="word-more"
        ref={trigger}
        aria-label="单词操作"
        aria-expanded={open}
        aria-controls={open ? 'word-card-options' : undefined}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis size={18} strokeWidth={1.8} />
      </button>
      {open && (
        <fieldset className="word-card-options" id="word-card-options" aria-label="单词操作选项">
          <button type="button" onClick={() => run(manage)}>
            <Link2 size={14} /> 管理联系
          </button>
          <button type="button" onClick={() => run(edit)}>
            <Pencil size={14} /> 编辑单词
          </button>
          <button type="button" className="word-delete" onClick={() => run(remove)}>
            <Trash2 size={14} /> 删除单词
          </button>
        </fieldset>
      )}
    </div>
  )
}

export function WordCard({ word, edit, manage, remove, speak, changeMastery }: WordCardProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const hasExtras = word.examples.length > 0 || Boolean(word.notes)
  let extrasLabel = '例句'
  if (word.notes) extrasLabel = word.examples.length ? '例句与备注' : '备注'
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [word.id])

  return (
    <article className="word-card word-card-main" aria-label="当前单词">
      <div className="word-card-content">
        <h1 ref={heading} tabIndex={-1} lang="en">
          {word.text}
        </h1>
        {word.phonetic && (
          <div className="word-pronounce">
            <button type="button" className="word-audio" aria-label="播放发音" onClick={speak}>
              <Volume2 size={15} strokeWidth={1.7} />
            </button>
            <span className="word-ipa">{ipa(word.phonetic)}</span>
          </div>
        )}
        <dl className="word-definitions">
          {word.senses.map((sense, i) => (
            <div key={i}>
              <dt>{sense.pos}</dt>
              <dd>{sense.meaning}</dd>
            </div>
          ))}
        </dl>
        {hasExtras && (
          <details className="word-extras">
            <summary>{extrasLabel}</summary>
            {word.examples.length > 0 && (
              <ul lang="en">
                {word.examples.map((example, i) => (
                  <li key={i}>{example}</li>
                ))}
              </ul>
            )}
            {word.notes && <p>{word.notes}</p>}
          </details>
        )}
      </div>
      <div className="word-card-footer">
        <div className="word-mastery">
          <span>掌握度</span>
          <span className="word-mastery-bars" aria-hidden="true">
            {levels.map((level, i) => (
              <i key={level.label} className={i <= word.mastery ? 'filled' : undefined} />
            ))}
          </span>
          <span className="word-mastery-value" aria-live="polite">
            {levels[word.mastery].label}
          </span>
        </div>
        <div className="word-mastery-steps">
          <button
            type="button"
            className="word-step"
            disabled={word.mastery === 0}
            aria-label="降低掌握度"
            onClick={() => changeMastery(-1)}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            className="word-step"
            disabled={word.mastery === 3}
            aria-label="提高掌握度"
            onClick={() => changeMastery(1)}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
      <WordMenu edit={edit} manage={manage} remove={remove} />
    </article>
  )
}

export function NeighborCard({
  word,
  x,
  y,
  select,
}: {
  word: Word
  x: number
  y: number
  select: (word: Word) => void
}) {
  return (
    <a
      className="word-card word-card-neighbor"
      data-neighbor={word.id}
      href={wordPath(word.text)}
      style={{ left: `${x}%`, top: `${y}%` }}
      onClick={(event) => followLink(event, () => select(word))}
    >
      <h2 lang="en">{word.text}</h2>
      {word.phonetic && <span className="word-ipa">{ipa(word.phonetic)}</span>}
      <p>{word.senses.map((sense) => sense.meaning).join('；')}</p>
    </a>
  )
}
