type Point = { x: number; y: number }
export type Box = { width: number; height: number }

export function cardPositions(count: number, compact: boolean): Point[] {
  const left = compact ? 25 : 23
  const right = 100 - left
  const upper = compact ? 24 : 27
  const bottom = 100 - upper + 3
  const columns = [
    { x: left, y: upper },
    { x: right, y: upper },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ]
  if (count === 1) return [{ x: 50, y: upper }]
  if (count === 2) return [columns[0], columns[2]]
  if (count === 3) return [columns[0], columns[1], { x: 50, y: bottom }]
  const sides = [
    { x: 18, y: 51 },
    { x: 82, y: 51 },
  ]
  return [...columns, ...sides].slice(0, count)
}

function borderPoint(center: Point, towards: Point, box: Box) {
  const dx = towards.x - center.x,
    dy = towards.y - center.y
  const fraction = Math.min(
    dx ? box.width / 2 / Math.abs(dx) : Infinity,
    dy ? box.height / 2 / Math.abs(dy) : Infinity,
    0.5,
  )
  return { x: center.x + dx * fraction, y: center.y + dy * fraction }
}

export function cardConnection(center: Point, satellite: Point, mainBox: Box, sideBox: Box) {
  const start = borderPoint(center, satellite, mainBox)
  const end = borderPoint(satellite, center, sideBox)
  return { start, end, label: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 } }
}
