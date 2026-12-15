import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Ellipsis, Minus, Pencil, Plus, Trash2, Volume2 } from 'lucide-react'
import { levels, type Relation, type Word } from './model'
import { cardConnection, cardPositions, type Box } from './focusLayout'
import { followLink, homePath, wordPath } from './routes'

export type Neighbor = { word: Word; relation: Relation }

type FocusProps = {
  word: Word; neighbors: Neighbor[]; select: (word: Word) => void; home: () => void
  edit: () => void; remove: () => void; speak: () => void
  changeMastery: (direction: -1 | 1) => void
}

function ipa(text: string) {
  return text.startsWith('/') ? text : `/${text}/`
}

function WordMenu({ edit, remove }: Pick<FocusProps, 'edit' | 'remove'>) {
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
  return <div className="word-card-actions" ref={container}>
    <button type="button" className="word-more" ref={trigger} aria-label="单词操作" aria-expanded={open}
      aria-controls={open ? 'word-card-options' : undefined} onClick={() => setOpen(!open)}><Ellipsis size={18} strokeWidth={1.8} /></button>
    {open && <fieldset className="word-card-options" id="word-card-options" aria-label="单词操作选项">
      <button type="button" onClick={() => run(edit)}><Pencil size={14} /> 编辑单词</button>
      <button type="button" className="word-delete" onClick={() => run(remove)}><Trash2 size={14} /> 删除单词</button>
    </fieldset>}
  </div>
}

function MainCard({ word, edit, remove, speak, changeMastery }: Omit<FocusProps, 'neighbors' | 'select' | 'home'>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const hasExtras = word.examples.length > 0 || Boolean(word.notes)
  let extrasLabel = '例句'
  if (word.notes) extrasLabel = word.examples.length ? '例句与备注' : '备注'
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [word.id])

  return <article className="word-card word-card-main" aria-label="当前单词">
    <div className="word-card-content">
      <h1 ref={heading} tabIndex={-1} lang="en">{word.text}</h1>
      {word.phonetic && <div className="word-pronounce">
        <button type="button" className="word-audio" aria-label="播放发音" onClick={speak}><Volume2 size={15} strokeWidth={1.7} /></button>
        <span className="word-ipa">{ipa(word.phonetic)}</span>
      </div>}
      <dl className="word-definitions">{word.senses.map((sense, i) => <div key={i}>
        <dt>{sense.pos}</dt><dd>{sense.meaning}</dd>
      </div>)}</dl>
      {hasExtras && <details className="word-extras">
        <summary>{extrasLabel}</summary>
        {word.examples.length > 0 && <ul lang="en">{word.examples.map((example, i) => <li key={i}>{example}</li>)}</ul>}
        {word.notes && <p>{word.notes}</p>}
      </details>}
    </div>
    <div className="word-card-footer">
      <div className="word-mastery">
        <span>掌握度</span>
        <span className="word-mastery-bars" aria-hidden="true">{levels.map((level, i) =>
          <i key={level.label} className={i <= word.mastery ? 'filled' : undefined} />)}</span>
        <span className="word-mastery-value" aria-live="polite">{levels[word.mastery].label}</span>
      </div>
      <div className="word-mastery-steps">
        <button type="button" className="word-step" disabled={word.mastery === 0} aria-label="降低掌握度" onClick={() => changeMastery(-1)}><Minus size={14} /></button>
        <button type="button" className="word-step" disabled={word.mastery === 3} aria-label="提高掌握度" onClick={() => changeMastery(1)}><Plus size={14} /></button>
      </div>
    </div>
    <WordMenu edit={edit} remove={remove} />
  </article>
}

function useGraphMeasurements() {
  const stage = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: 0, height: 0, main: { width: 0, height: 0 }, sides: new Map<string, Box>() })
  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    const size = (card: HTMLElement | null) => ({ width: card?.offsetWidth ?? 0, height: card?.offsetHeight ?? 0 })
    const measure = () => {
      const main = size(element.querySelector('.word-card-main'))
      const sides = new Map([...element.querySelectorAll<HTMLElement>('[data-neighbor]')]
        .map(card => [card.getAttribute('data-neighbor') ?? '', size(card)]))
      setBox({ width: element.clientWidth, height: element.clientHeight, main, sides })
    }
    const resize = new ResizeObserver(measure)
    // Reattach observers when pagination swaps cards, and remeasure when a card expands.
    const observeCards = () => {
      resize.disconnect()
      resize.observe(element)
      for (const card of element.querySelectorAll('.word-card')) resize.observe(card)
      measure()
    }
    const tree = new MutationObserver(observeCards)
    tree.observe(element, { childList: true })
    observeCards()
    return () => { tree.disconnect(); resize.disconnect() }
  }, [])
  return { stage, box }
}

export function FocusGraph(props: FocusProps) {
  const { word, neighbors, select, home } = props
  const [page, setPage] = useState(0)
  const { stage, box } = useGraphMeasurements()
  const compact = box.width > 0 && box.width <= 680
  const perPage = box.width >= 1180 ? 6 : 4
  const pages = Math.max(1, Math.ceil(neighbors.length / perPage))
  const currentPage = Math.min(page, pages - 1)
  const batch = neighbors.slice(currentPage * perPage, (currentPage + 1) * perPage)
    .sort((a, b) => Number(!!b.word.phonetic) - Number(!!a.word.phonetic))
  const positions = cardPositions(batch.length, compact)
  const center = { x: box.width / 2, y: box.height * .51 }
  const points = batch.map((entry, i) => {
    const position = positions[i]
    const side = box.sides.get(entry.word.id) ?? { width: 0, height: 0 }
    const line = cardConnection(center, { x: box.width * position.x / 100, y: box.height * position.y / 100 }, box.main, side)
    return { ...entry, ...position, line }
  })
  const maxSide = Math.max(0, ...Array.from(box.sides.values(), s => s.height))
  const minScene = Math.max(compact ? 680 : 640, Math.ceil((box.main.height / 2 + maxSide / 2 + 14) / .24))

  return <section className="word-graph" aria-label="单词关系图">
    <a className="toolbar-button word-back" href={homePath} aria-label="返回图谱总览" onClick={e => followLink(e, home)}><ArrowLeft size={19} strokeWidth={1.65} /></a>
    <div className="word-graph-stage" ref={stage} style={{ minHeight: minScene }}>
      <svg className="word-graph-edges" aria-hidden="true">{points.map(({ word: neighbor, line }) =>
        <line key={neighbor.id} x1={line.start.x} y1={line.start.y} x2={line.end.x} y2={line.end.y} />)}</svg>
      {points.map(({ word: neighbor, relation, line }) => relation.name && <span className="word-edge-name" key={neighbor.id}
        style={{ left: line.label.x, top: line.label.y }} title={relation.name}>{relation.name}</span>)}
      <MainCard word={word} edit={props.edit} remove={props.remove} speak={props.speak} changeMastery={props.changeMastery} />
      {points.map(({ word: neighbor, x, y }) => <a className="word-card word-card-neighbor" key={neighbor.id}
        data-neighbor={neighbor.id} href={wordPath(neighbor.text)} style={{ left: `${x}%`, top: `${y}%` }}
        onClick={event => followLink(event, () => select(neighbor))}>
        <h2 lang="en">{neighbor.text}</h2>
        {neighbor.phonetic && <span className="word-ipa">{ipa(neighbor.phonetic)}</span>}
        <p>{neighbor.senses.map(sense => sense.meaning).join('；')}</p>
      </a>)}
      {pages > 1 && <nav className="word-graph-pages" aria-label="关联图翻页">
        <button type="button" className="button secondary" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>上一组</button>
        <span>{currentPage + 1} / {pages}</span>
        <button type="button" className="button secondary" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>下一组</button>
      </nav>}
    </div>
  </section>
}
