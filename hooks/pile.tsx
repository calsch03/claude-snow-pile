import type { ClientModule } from 'claude-code'

const BLOCKS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█']
const RADIUS = 7
// Three of the four rows, so flakes keep some air above the deepest drift.
const DEEPEST = 24
// Eighths of a row one landed flake adds to the column it hit.
const FLAKE = 2

type Flake = { from: number; y: number; speed: number; phase: number }
type Pile = { frame: number }

// Heights are in eighths of a row. The pile lives as long as the instance.
const heights: number[] = []
let flakes: Flake[] = []
let cursor: { x: number; y: number } | null = null

// Where a flake is now: it sways about the column it entered at.
const columnOf = (flake: Flake, width: number) =>
  (Math.round(flake.from + Math.sin(flake.y * 1.6 + flake.phase) * 4) + width) % width

// Cuts each column near the cursor down to below it, at once: whatever lay
// above the cut goes with it.
const melt = (rows: number) => {
  if (!cursor) {
    return
  }

  const level = (rows - 1 - cursor.y) * 8
  for (let dx = -RADIUS; dx <= RADIUS; dx++) {
    const x = cursor.x + dx
    const reach = Math.sqrt(1 - (dx / (RADIUS + 1)) ** 2)
    const h = heights[x]
    if (h !== undefined) {
      heights[x] = Math.min(h, Math.max(0, Math.floor(level - reach * 12)))
    }
  }
}

const Snow: ClientModule<null, Pile> = (_props, surface) => {
  const { columns, rows } = surface

  if (surface.state === undefined) {
    let frame = 0
    let due = 0
    surface.onPointer(e => {
      cursor = e.type === 'leave' ? null : { x: e.x, y: e.y }
      melt(surface.rows)
      surface.setState({ frame: ++frame })
    })
    surface.every(200, () => {
      const width = surface.columns
      const depth = surface.rows
      while (heights.length < width) {
        heights.push(0)
      }
      heights.length = width

      // New flakes come in at the top, few enough that the drift takes minutes.
      for (due += width / 375; due >= 1; due--) {
        flakes.push({
          from: Math.floor(Math.random() * width),
          y: 0,
          speed: 0.06 + Math.random() * 0.08,
          phase: Math.random() * 6.3,
        })
      }

      // A flake that meets the drift or the ground stays in that very column.
      flakes = flakes.filter(flake => {
        flake.y += flake.speed
        const x = columnOf(flake, width)
        const h = heights[x] ?? 0
        if ((depth - flake.y) * 8 > h) {
          return true
        }
        heights[x] = Math.min(DEEPEST, h + FLAKE)

        return false
      })

      melt(depth)
      surface.setState({ frame: ++frame })
    })
    surface.setState({ frame: 0 })
  }

  const { Box, Text } = surface.elements
  const falling = new Map<string, string>()
  for (const flake of flakes) {
    falling.set(`${columnOf(flake, columns)},${Math.floor(flake.y)}`, flake.speed > 0.1 ? '•' : '·')
  }

  return (
    <Box flexDirection="column">
      {Array.from({ length: rows }, (_, row) => {
        const base = (rows - 1 - row) * 8
        let line = ''
        for (let x = 0; x < columns; x++) {
          const fill = Math.max(0, Math.min(8, (heights[x] ?? 0) - base))
          line += fill === 0 ? (falling.get(`${x},${row}`) ?? ' ') : BLOCKS[fill]
        }

        return <Text color="#c8dcf0">{line}</Text>
      })}
    </Box>
  )
}

export default Snow
