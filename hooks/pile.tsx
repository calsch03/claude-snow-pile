import type { ClientModule } from 'claude-code'

const BLOCKS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█']
const RADIUS = 7
// Three of the four rows, so flakes keep some air above the deepest drift.
const DEEPEST = 24

type Pile = { heights: number[]; tick: number }

// Heights are in eighths of a row. The pile lives as long as the instance.
const heights: number[] = []
let cursor: { x: number; y: number } | null = null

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
    let tick = 0
    let due = 0
    surface.onPointer(e => {
      cursor = e.type === 'leave' ? null : { x: e.x, y: e.y }
      melt(surface.rows)
      surface.setState({ heights: [...heights], tick })
    })
    surface.every(200, () => {
      const width = surface.columns
      while (heights.length < width) {
        heights.push(0)
      }
      heights.length = width

      // Snow gathers slowly, over about ten minutes, sliding into lower neighbors.
      for (due += width / 150; due >= 1; due--) {
        let x = Math.floor(Math.random() * width)
        for (const side of [x - 1, x + 1]) {
          if (side >= 0 && side < width && (heights[side] ?? 0) < (heights[x] ?? 0)) {
            x = side
          }
        }
        heights[x] = Math.min(DEEPEST, (heights[x] ?? 0) + 1)
      }

      melt(surface.rows)

      surface.setState({ heights: [...heights], tick: ++tick })
    })
    surface.setState({ heights: [], tick: 0 })
  }

  const { Box, Text } = surface.elements
  const shown = surface.state?.heights ?? []
  const now = surface.state?.tick ?? 0
  const falling = new Map<string, string>()
  for (let i = 0; i < Math.floor((columns * rows) / 90); i++) {
    const speed = 0.06 + ((i * 37) % 11) / 130
    const y = Math.floor((i * 2.31 + now * speed) % rows)
    const x = Math.floor((i * 41.3 + Math.sin((now * speed) / 1.5 + i) * 5 + columns * 8) % columns)
    falling.set(`${x},${y}`, i % 2 === 0 ? '•' : '·')
  }

  return (
    <Box flexDirection="column">
      {Array.from({ length: rows }, (_, row) => {
        const base = (rows - 1 - row) * 8
        let line = ''
        for (let x = 0; x < columns; x++) {
          const fill = Math.max(0, Math.min(8, Math.floor((shown[x] ?? 0) - base)))
          line += fill === 0 ? (falling.get(`${x},${row}`) ?? ' ') : BLOCKS[fill]
        }

        return <Text color="#c8dcf0">{line}</Text>
      })}
    </Box>
  )
}

export default Snow
