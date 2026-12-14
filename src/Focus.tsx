import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Link2, Pencil, Plus, Trash2, Volume2 } from 'lucide-react'
import { levels, type Relation, type Word } from './model'

export type Neighbor = { word: Word; relation: Relation }

export function FocusMap({ word, neighbors, onSelect }: {
  word: Word; neighbors: Neighbor[]; onSelect: (id: string) => void
}) {
  const canvas = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(680)
  const [page, setPage] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    if (canvas.current) observer.observe(canvas.current)
    return () => observer.disconnect()
  }, [])
  const compact = width < 510
  const perPage = compact ? 6 : 10
  const pages = Math.max(1, Math.ceil(neighbors.length / perPage))
  const safePage = Math.min(page, pages - 1)
  const batch = neighbors.slice(safePage * perPage, (safePage + 1) * perPage)
  let offset = 0
  if (batch.length === 2) offset = Math.PI / 2.6
  if (batch.length === 4) offset = Math.PI / 4
  const points = batch.map((entry, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / batch.length + offset
    const rx = compact ? .32 : .35
    const ry = compact ? .35 : .33
    return { ...entry, x: 50 + 100 * Math.cos(angle) * rx, y: 50 + 100 * Math.sin(angle) * ry }
  })
  return <div className="focus-map" ref={canvas}>
    <svg className="radial-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {points.map(p => <line key={p.word.id} x1="50" y1="50" x2={p.x} y2={p.y} vectorEffect="non-scaling-stroke" />)}
    </svg>
    <div className="radial-center" lang="en" title={word.text}>
      <span className="radial-center-dot" /><strong>{word.text}</strong>
    </div>
    {points.map(p => <div key={p.word.id}>
      {p.relation.name && <span className="edge-label" title={p.relation.name}
        style={{ left: `${50 + (p.x - 50) * .62}%`, top: `${50 + (p.y - 50) * .62}%` }}>{p.relation.name}</span>}
      <button type="button" className="radial-node" style={{ left: `${p.x}%`, top: `${p.y}%` }}
        title={p.word.text} onClick={() => onSelect(p.word.id)}>
        <span className="relation-dot" />
        <span lang="en">{p.word.text}</span>
      </button>
    </div>)}
    {pages > 1 && <nav className="map-pagination" aria-label="关联图翻页">
      <button type="button" className="button secondary" disabled={!safePage} onClick={() => setPage(safePage - 1)}>上一组</button>
      <span>{safePage + 1} / {pages}</span>
      <button type="button" className="button secondary" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>下一组</button>
    </nav>}
  </div>
}

export function WordDetail({ word, neighbors, onSelect, edit, remove, addRelation, editRelation, removeRelation, speak }: {
  word: Word; neighbors: Neighbor[]; onSelect: (id: string) => void
  edit: () => void; remove: () => void; addRelation: () => void
  editRelation: (neighbor: Neighbor) => void; removeRelation: (neighbor: Neighbor) => void
  speak: () => void
}) {
  const level = levels[word.mastery]
  return <aside className="word-detail" aria-label="单词详情">
    <div className="detail-top">
      <h2 lang="en">{word.text}</h2>
      <div className="detail-actions">
        <button type="button" className="icon-button" aria-label="编辑单词" title="编辑单词" onClick={edit}><Pencil size={17} /></button>
        <button type="button" className="icon-button remove" aria-label="删除单词" title="删除单词" onClick={remove}><Trash2 size={17} /></button>
      </div>
    </div>
    <div className="phonetic">
      {word.phonetic && <span>{word.phonetic.startsWith('/') ? word.phonetic : `/${word.phonetic}/`}</span>}
      <button type="button" className="icon-button sound" onClick={speak} aria-label="播放发音" title="播放发音"><Volume2 size={17} /></button>
    </div>
    <dl className="definitions">{word.senses.map((sense, i) => <div key={i}>
      <dt>{sense.pos}</dt><dd>{sense.meaning}</dd>
    </div>)}</dl>
    <div className="mastery-line"><span>掌握度</span>
      <div className="mastery-bar" aria-hidden="true">{levels.map((l, i) =>
        <i key={l.label} style={{ background: i <= word.mastery ? level.color : undefined }} />)}</div>
      <strong style={{ color: level.color }}>{level.label}</strong>
    </div>
    {word.examples.length > 0 && <section className="detail-section">
      <h3>例句</h3><ul className="examples">{word.examples.map((e, i) => <li lang="en" key={i}>{e}</li>)}</ul>
    </section>}
    {word.notes && <section className="detail-section"><h3>备注</h3><p className="word-notes">{word.notes}</p></section>}
    <section className="detail-section relations">
      <div className="relation-head">
        <h3><Link2 size={15} /> 联系 <span>{neighbors.length}</span></h3>
        <button type="button" className="text-button" onClick={addRelation}><Plus size={15} /> 添加联系</button>
      </div>
      {!neighbors.length && <p className="empty-inline">还没有关联词。</p>}
      {neighbors.map(n => <div className="relation-row" key={n.word.id}>
        <button type="button" className="relation-word" onClick={() => onSelect(n.word.id)}>
          <span><strong lang="en">{n.word.text}</strong>
            {n.relation.name && <small title={n.relation.name}>{n.relation.name}</small>}</span>
          <ArrowUpRight size={13} />
        </button>
        <button type="button" className="icon-button" title="编辑关系" aria-label={`编辑与 ${n.word.text} 的关系`} onClick={() => editRelation(n)}><Pencil size={14} /></button>
        <button type="button" className="icon-button remove" title="移除联系" aria-label={`移除与 ${n.word.text} 的联系`} onClick={() => removeRelation(n)}><XLink /></button>
      </div>)}
    </section>
  </aside>
}

function XLink() {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
  </svg>
}
