import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { select as d3Select } from 'd3-selection'
import { zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from 'd3-zoom'
import { buildGraph, fittedView, type Size } from './graphLayout'
import type { Book } from './model'

type Props = { book: Book; active: boolean; select: (id: string) => void }

function useViewport(nodes: ReturnType<typeof buildGraph>['nodes']) {
  const surface = useRef<HTMLElement>(null)
  const behavior = useRef<ZoomBehavior<HTMLElement, unknown>>(null)
  const moved = useRef(false)
  const lastSize = useRef<Size>({ width: 0, height: 0 })
  const [size, setSize] = useState(lastSize.current)
  const [camera, setCamera] = useState(zoomIdentity)

  useLayoutEffect(() => {
    const element = surface.current!
    const layer = d3Select<HTMLElement, unknown>(element)
    const controller = zoom<HTMLElement, unknown>()
      .scaleExtent([0.01, 6])
      .clickDistance(4)
      .on('zoom', (e) => {
        if (e.sourceEvent) moved.current = true
        setCamera(e.transform)
      })
    behavior.current = controller
    layer.call(controller).on('dblclick.zoom', null)
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight })
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => {
      observer.disconnect()
      layer.on('.zoom', null)
      behavior.current = null
    }
  }, [])

  useLayoutEffect(() => {
    const element = surface.current
    const controller = behavior.current
    if (!element || !controller || !size.width || !size.height) return
    const layer = d3Select<HTMLElement, unknown>(element)
    const previous = lastSize.current
    lastSize.current = size
    if (!nodes.length) moved.current = false
    if (!moved.current) {
      const { x, y, k } = fittedView(nodes, size)
      layer.call(controller.transform, zoomIdentity.translate(x, y).scale(k))
    } else if (size.width !== previous.width || size.height !== previous.height) {
      // Keep the world point under the center steady when the window resizes.
      const t = zoomTransform(element)
      layer.call(
        controller.transform,
        zoomIdentity
          .translate(t.x + (size.width - previous.width) / 2, t.y + (size.height - previous.height) / 2)
          .scale(t.k),
      )
    }
  }, [nodes, size])
  return { surface, size, camera }
}

export function Overview({ book, active, select }: Props) {
  const { nodes, edges } = useMemo(() => buildGraph(book), [book])
  const { surface, size, camera } = useViewport(nodes)
  const [hovered, setHovered] = useState<string>()
  const [focused, setFocused] = useState<string>()
  const current = hovered ?? focused
  const nearby = useMemo(() => {
    const ids = new Set(current ? [current] : [])
    for (const { a, b } of edges) {
      if (a.id === current) ids.add(b.id)
      if (b.id === current) ids.add(a.id)
    }
    return ids
  }, [current, edges])

  const placed = nodes.flatMap((node) => {
    const x = camera.applyX(node.x),
      y = camera.applyY(node.y)
    return x > -16 && x < size.width + 16 && y > -25 && y < size.height + 16 ? [{ node, x, y }] : []
  })
  const labels = new Set<string>()
  const occupied: { x: number; y: number; width: number }[] = []
  const font = size.width < 600 ? 11 : 13.5
  const ordered = current
    ? placed
        .filter((p) => p.node.id === current)
        .concat(
          placed.filter((p) => nearby.has(p.node.id) && p.node.id !== current),
          placed.filter((p) => !nearby.has(p.node.id)),
        )
    : placed
  for (const { node, x, y } of ordered) {
    const width = Math.min(148, node.text.length * font * 0.62) + 7
    const overlaps = occupied.some((b) => Math.abs(b.y - y) < font + 6 && Math.abs(b.x - x) * 2 < width + b.width)
    if (overlaps && node.id !== current) continue
    labels.add(node.id)
    occupied.push({ x, y, width })
  }

  return (
    <section
      className={`overview ${active ? '' : 'is-hidden'}`}
      ref={surface}
      aria-label="二维单词图谱"
      aria-hidden={!active}
      inert={!active}
    >
      <svg className="overview-edges" aria-hidden="true">
        <g transform={camera.toString()}>
          {edges.map(({ a, b }) => {
            const strong = a.id === current || b.id === current
            return (
              <line
                key={JSON.stringify([a.id, b.id])}
                vectorEffect="non-scaling-stroke"
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={strong ? 'strong-edge' : undefined}
                opacity={current && !strong ? 0.25 : 1}
              />
            )
          })}
        </g>
      </svg>
      {placed.map(({ node, x, y }) => (
        <button
          type="button"
          className="map-node"
          key={node.id}
          lang="en"
          aria-label={node.text}
          style={{ left: x, top: y }}
          data-highlight={node.id === current}
          data-hovered={node.id === hovered}
          data-muted={!!current && !nearby.has(node.id)}
          onFocus={() => setFocused(node.id)}
          onBlur={() => setFocused(undefined)}
          onPointerEnter={(e) => {
            if (e.pointerType !== 'touch') setHovered(node.id)
          }}
          onPointerLeave={() => setHovered(undefined)}
          onClick={() => {
            setHovered(undefined)
            setFocused(undefined)
            select(node.id)
          }}
        >
          <span className="map-node-dot" />
          {labels.has(node.id) && <span className="map-node-label">{node.text}</span>}
        </button>
      ))}
    </section>
  )
}
