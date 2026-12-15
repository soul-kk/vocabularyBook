import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
} from 'd3-force'
import { seedPositions } from './seed'
import type { Book } from './model'

export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
type GraphNode = Point & { id: string; text: string; fx?: number; fy?: number }
export type GraphEdge = { a: GraphNode; b: GraphNode }

export function buildGraph(book: Book) {
  let added = 0
  const nodes: GraphNode[] = book.words.map((word) => {
    const example = seedPositions.get(word.id)
    if (example) return { id: word.id, text: word.text, ...example, fx: example.x, fy: example.y }
    const angle = added * 2.39996
    const radius = 78 * Math.sqrt(added++)
    return { id: word.id, text: word.text, x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }
  })
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const edges: GraphEdge[] = book.relations.flatMap((r) => {
    const a = byId.get(r.a),
      b = byId.get(r.b)
    return a && b ? [{ a, b }] : []
  })
  if (added) {
    const links: SimulationLinkDatum<GraphNode>[] = edges.map(({ a, b }) => ({ source: a, target: b }))
    // Relax a deterministic starting layout without moving the reference example clusters.
    forceSimulation(nodes)
      .stop()
      .force('link', forceLink(links).distance(112).strength(0.16))
      .force('repel', forceManyBody().strength(-155).distanceMax(460))
      .force(
        'separate',
        forceCollide<GraphNode>().radius((n) => Math.min(70, 31 + n.text.length * 1.7)),
      )
      .force('x', forceX().strength(0.026))
      .force('y', forceY().strength(0.03))
      .tick(nodes.length > 450 ? 34 : 72)
  }
  return { nodes, edges, byId }
}

export function fittedView(nodes: GraphNode[], size: Size) {
  const reference = nodes.filter((n) => n.fx !== undefined).length >= 20
  // Preserve the spacing of the approved design on the first visit with the examples.
  const bounds = nodes.reduce(
    (b, { x, y }) => ({
      left: Math.min(b.left, x - 57),
      right: Math.max(b.right, x + 57),
      top: Math.min(b.top, y - 60),
      bottom: Math.max(b.bottom, y + 62),
    }),
    reference ? { left: -660, right: 660, top: -410, bottom: 410 } : { left: -180, right: 180, top: -130, bottom: 130 },
  )
  const width = bounds.right - bounds.left
  const height = bounds.bottom - bounds.top
  const padding = reference ? 0 : 30
  const k = Math.min(1.35, Math.max(0.01, Math.min((size.width - padding) / width, (size.height - padding) / height)))
  const x = size.width / 2 - ((bounds.left + bounds.right) * k) / 2
  const y = size.height / 2 - ((bounds.top + bounds.bottom) * k) / 2
  return { x, y, k }
}
