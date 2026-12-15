import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { cardConnection, cardPositions, type Box } from '../../focusLayout'
import type { Word } from '../../model'
import { followLink, homePath } from '../../routes'
import type { Neighbor } from '../relations/types'
import { NeighborCard, WordCard, type WordCardProps } from './WordCard'

type FocusGraphProps = WordCardProps & {
  neighbors: Neighbor[]
  select: (word: Word) => void
  home: () => void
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
      const sides = new Map(
        [...element.querySelectorAll<HTMLElement>('[data-neighbor]')].map((card) => [
          card.getAttribute('data-neighbor') ?? '',
          size(card),
        ]),
      )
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
    return () => {
      tree.disconnect()
      resize.disconnect()
    }
  }, [])
  return { stage, box }
}

export function FocusGraph(props: FocusGraphProps) {
  const { word, neighbors, select, home } = props
  const [page, setPage] = useState(0)
  const { stage, box } = useGraphMeasurements()
  const compact = box.width > 0 && box.width <= 680
  const perPage = box.width >= 1180 ? 6 : 4
  const pages = Math.max(1, Math.ceil(neighbors.length / perPage))
  const currentPage = Math.min(page, pages - 1)
  const batch = neighbors
    .slice(currentPage * perPage, (currentPage + 1) * perPage)
    .sort((a, b) => Number(!!b.word.phonetic) - Number(!!a.word.phonetic))
  const positions = cardPositions(batch.length, compact)
  const center = { x: box.width / 2, y: box.height * 0.51 }
  const points = batch.map((entry, i) => {
    const position = positions[i]
    const side = box.sides.get(entry.word.id) ?? { width: 0, height: 0 }
    const line = cardConnection(
      center,
      { x: (box.width * position.x) / 100, y: (box.height * position.y) / 100 },
      box.main,
      side,
    )
    return { ...entry, ...position, line }
  })
  const maxSide = Math.max(0, ...Array.from(box.sides.values(), (s) => s.height))
  const minScene = Math.max(compact ? 680 : 640, Math.ceil((box.main.height / 2 + maxSide / 2 + 14) / 0.24))

  return (
    <section className="word-graph" aria-label="单词关系图">
      <a
        className="toolbar-button word-back"
        href={homePath}
        aria-label="返回图谱总览"
        onClick={(e) => followLink(e, home)}
      >
        <ArrowLeft size={19} strokeWidth={1.65} />
      </a>
      <div className="word-graph-stage" ref={stage} style={{ minHeight: minScene }}>
        <svg className="word-graph-edges" aria-hidden="true">
          {points.map(({ word: neighbor, line }) => (
            <line key={neighbor.id} x1={line.start.x} y1={line.start.y} x2={line.end.x} y2={line.end.y} />
          ))}
        </svg>
        {points.map(
          ({ word: neighbor, relation, line }) =>
            relation.name && (
              <span
                className="word-edge-name"
                key={neighbor.id}
                style={{ left: line.label.x, top: line.label.y }}
                title={relation.name}
              >
                {relation.name}
              </span>
            ),
        )}
        <WordCard
          word={word}
          edit={props.edit}
          manage={props.manage}
          remove={props.remove}
          speak={props.speak}
          changeMastery={props.changeMastery}
        />
        {points.map(({ word: neighbor, x, y }) => (
          <NeighborCard key={neighbor.id} word={neighbor} x={x} y={y} select={select} />
        ))}
        {pages > 1 && (
          <nav className="word-graph-pages" aria-label="关联图翻页">
            <button
              type="button"
              className="button secondary"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              上一组
            </button>
            <span>
              {currentPage + 1} / {pages}
            </span>
            <button
              type="button"
              className="button secondary"
              disabled={currentPage + 1 >= pages}
              onClick={() => setPage(currentPage + 1)}
            >
              下一组
            </button>
          </nav>
        )}
      </div>
    </section>
  )
}
