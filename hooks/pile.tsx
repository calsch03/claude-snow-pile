import type { ClientModule } from 'claude-code'

const BLOCKS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█']
const RADIUS = 7

type Pile = { heights: number[]; tick: number }

// Heights are in eighths of a row. The pile lives as long as the instance.
const heights: number[] = []
let cursor: { x: number; y: number } | null = null

const Snow: ClientModule<null, Pile> = (_props, surface) => {
  const { columns, rows } = surface

  if (surface.state === undefined) {
    let tick = 0
    surface.onPointer(e => {
      cursor = e.type === 'leave' ? null : { x: e.x, y: e.y }
    })
    surface.every(150, () => {
      const width = surface.columns
      const top = surface.rows * 8
      while (heights.length < width) {
        heights.push(0)
      }
      heights.length = width

      // A few flakes land each tick, sliding off into lower neighbors.
      for (let n = 0; n < Math.ceil(width / 40); n++) {
        let x = Math.floor(Math.random() * width)
        for (const side of [x - 1, x + 1]) {
          if (side >= 0 && side < width && (heights[side] ?? 0) < (heights[x] ?? 0)) {
            x = side
          }
        }
        heights[x] = Math.min(top, (heights[x] ?? 0) + 1)
      }

      if (cursor) {
        const level = (surface.rows - 1 - cursor.y) * 8
        for (let dx = -RADIUS; dx <= RADIUS; dx++) {
          const x = cursor.x + dx
          const reach = Math.sqrt(1 - (dx / (RADIUS + 1)) ** 2)
          const floor = Math.max(0, level - reach * 12)
          const h = heights[x]
          if (h !== undefined && h > floor) {
            heights[x] = Math.max(floor, h - Math.ceil(reach * 4))
          }
        }
      }

      surface.setState({ heights: [...heights], tick: ++tick })
    })
    surface.setState({ heights: [], tick: 0 })
  }

  const { Box, Text } = surface.elements
  const shown = surface.state?.heights ?? []

  return (
    <Box flexDirection="column">
      {Array.from({ length: rows }, (_, row) => {
        const base = (rows - 1 - row) * 8
        let line = ''
        for (let x = 0; x < columns; x++) {
          line += BLOCKS[Math.max(0, Math.min(8, Math.floor((shown[x] ?? 0) - base)))]
        }

        return <Text color="#c8dcf0">{line}</Text>
      })}
    </Box>
  )
}

export default Snow
