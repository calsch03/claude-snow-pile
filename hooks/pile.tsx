import type { ClientModule } from 'claude-code'

const BLOCKS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█']
const RADIUS = 7
// Three of the four rows, so flakes keep some air above the deepest drift.
const DEEPEST = 24
// Eighths of a row one landed flake adds to the column it hit.
const FLAKE = 2

// How far a column may stand above its neighbor: three landed flakes.
const STEEPEST = 3 * FLAKE

type Spray = { x: number; y: number; vx: number; vy: number; age: number }
type Flake = { from: number; y: number; speed: number; phase: number }
type Pile = { frame: number }

// Heights are in eighths of a row. The pile lives as long as the instance.
const heights: number[] = []
let flakes: Flake[] = []
// What melting throws up, and the columns it melted since the last frame.
let spray: Spray[] = []
const melted = new Set<number>()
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
    const cut = Math.max(0, Math.floor(level - reach * 12))
    if (h !== undefined && h > cut) {
      heights[x] = cut
      melted.add(x)
      // A splash leaves from the new surface, away from the pointer.
      if (spray.length < 60 && Math.random() < 0.6) {
        spray.push({
          x,
          y: rows - 1 - cut / 8,
          vx: (dx / RADIUS) * 0.8 + Math.random() * 0.4 - 0.2,
          vy: -0.25 - Math.random() * 0.25,
          age: 0,
        })
      }
    }
  }
}

// Where a landing flake comes to rest: it rolls downhill off anything steep.
const settle = (at: number) => {
  let x = at
  for (;;) {
    const h = heights[x] ?? 0
    const left = heights[x - 1] ?? h
    const right = heights[x + 1] ?? h
    const next = left < right || (left === right && Math.random() < 0.5) ? x - 1 : x + 1
    if (h + FLAKE - Math.min(left, right) <= STEEPEST) {
      return x
    }
    x = next
  }
}

const Snow: ClientModule<null, Pile> = (_props, surface) => {
  const { columns, rows } = surface

  if (surface.state === undefined) {
    let frame = 0
    let due = 0
    // Redraws, and tells the hooks which columns dripped.
    const show = () => {
      if (melted.size > 0) {
        surface.post({ columns: [...melted].filter((_, i) => i % 3 === 0) })
        melted.clear()
      }
      surface.setState({ frame: ++frame })
    }
    surface.onPointer(e => {
      cursor = e.type === 'leave' ? null : { x: e.x, y: e.y }
      melt(surface.rows)
      show()
    })
    surface.every(100, () => {
      const width = surface.columns
      const depth = surface.rows
      while (heights.length < width) {
        heights.push(0)
      }
      heights.length = width

      spray = spray.filter(drop => {
        drop.x += drop.vx
        drop.y += drop.vy
        drop.vy += 0.09

        return ++drop.age < 9 && drop.y < depth
      })

      // New flakes come in at the top, few enough that the drift takes minutes.
      for (due += width / 750; due >= 1; due--) {
        flakes.push({
          from: Math.floor(Math.random() * width),
          y: 0,
          speed: 0.03 + Math.random() * 0.04,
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
        const rest = settle(x)
        heights[rest] = Math.min(DEEPEST, (heights[rest] ?? 0) + FLAKE)

        return false
      })

      melt(depth)
      show()
    })
    surface.setState({ frame: 0 })
  }

  const { Box, Text } = surface.elements
  const falling = new Map<string, string>()
  for (const flake of flakes) {
    falling.set(`${columnOf(flake, columns)},${Math.floor(flake.y)}`, flake.speed > 0.05 ? '•' : '·')
  }

  for (const drop of spray) {
    falling.set(`${Math.round(drop.x)},${Math.floor(drop.y)}`, drop.age < 4 ? '∘' : '˙')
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
