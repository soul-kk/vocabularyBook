import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { buildGraph, fittedView } from '../src/graphLayout'
import { seedBook, seedPositions } from '../src/seed'
import { pair, type Word } from '../src/model'

test('二维布局保留示例坐标，并为用户词生成稳定位置', () => {
  const book = seedBook()
  const word: Word = {
    id: 'mine',
    text: 'perigee',
    senses: [{ pos: 'n.', meaning: '近地点' }],
    phonetic: '',
    examples: [],
    notes: '',
    mastery: 2,
  }
  book.words.push(word)
  const [a, b] = pair(word.id, 'seed-latitude')
  book.relations.push({ a, b, name: '' })
  const graph = buildGraph(book)
  assert.equal(graph.nodes.length, book.words.length)
  assert.equal(graph.edges.length, book.relations.length)
  for (const { id, x, y } of graph.nodes) {
    assert.ok(Number.isFinite(x) && Number.isFinite(y))
    if (seedPositions.has(id)) assert.deepEqual({ x, y }, seedPositions.get(id))
  }
  const coords = (nodes: typeof graph.nodes) => nodes.map(({ id, x, y }) => ({ id, x, y }))
  assert.deepEqual(coords(graph.nodes), coords(buildGraph(book).nodes))
})

test('初始视角能在桌面和窄屏尺寸内呈现全部节点', () => {
  const { nodes } = buildGraph(seedBook())
  for (const size of [
    { width: 1320, height: 820 },
    { width: 390, height: 844 },
  ]) {
    const view = fittedView(nodes, size)
    for (const node of nodes) {
      const x = node.x * view.k + view.x,
        y = node.y * view.k + view.y
      assert.ok(x > 0 && x < size.width && y > 0 && y < size.height)
    }
  }
})
