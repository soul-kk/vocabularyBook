import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { cardConnection, cardPositions } from '../src/focusLayout'
import { wordKey, wordPath } from '../src/routes'
import { normalize } from '../src/model'

test('词条链接使用一个编码后的路径段，兼容大小写、短语和特殊字符', () => {
  assert.equal(wordPath('Latitude'), '/latitude')
  assert.equal(wordKey('/Latitude/'), 'latitude')
  const cases = ['take off', 'déjà vu', 'a/b', 'a?b#c', '50%', '.', '..', '~.', '经度']
  for (const text of cases) {
    const url = new URL(wordPath(text), 'http://localhost')
    assert.equal(url.pathname.slice(1).split('/').length, 1)
    assert.equal(wordKey(url.pathname), normalize(text))
    assert.equal(url.search, '')
    assert.equal(url.hash, '')
  }
  for (const badPath of ['/', '/a/b', '/%e0%', '/%20']) assert.equal(wordKey(badPath), null)
})

test('焦点图的线和关系名位于主副卡片的边框之间', () => {
  const center = { x: 400, y: 300 }
  const target = { x: 700, y: 150 }
  const line = cardConnection(center, target, { width: 300, height: 160 }, { width: 180, height: 100 })
  assert.deepEqual(line.start, { x: 550, y: 225 })
  assert.deepEqual(line.end, { x: 610, y: 195 })
  assert.deepEqual(line.label, { x: 580, y: 210 })
  for (let n = 0; n <= 6; n++) {
    assert.equal(new Set(cardPositions(n, false).map((p) => `${p.x},${p.y}`)).size, n)
  }
})
