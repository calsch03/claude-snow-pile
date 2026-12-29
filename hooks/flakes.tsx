import type { ClientModule } from 'claude-code'

type Props = { seq: number; columns: number[]; reserve: number }
type Drip = { x: number; y: number; age: number }

// Drips melted off the drift, falling on past the prompt box.
let drips: Drip[] = []
let seen: number | null = null

const Flakes: ClientModule<Props, { tick: number }> = (props, surface) => {
  if (surface.state === undefined) {
    let tick = 0
    surface.every(200, () => {
      if (!surface.isMotionReduced) {
        drips = drips.filter(d => ((d.y += 0.3), ++d.age < 14))
        surface.setState({ tick: ++tick })
      }
    })
    surface.setState({ tick })
  }

  const { Box, Text } = surface.elements
  const { columns, rows } = surface
  const tick = surface.state?.tick ?? 0
  const lines = Array.from({ length: rows }, () => new Array<string>(columns).fill(' '))
  const sky = Math.max(1, rows - props.reserve)
  const count = Math.floor((columns * sky) / 90)

  // The drift ends about five rows above the foot of the window.
  if (seen !== null && seen !== props.seq) {
    for (const x of props.columns) {
      drips.push({ x, y: rows - 5 + (x % 3) * 0.3, age: 0 })
    }
  }
  seen = props.seq

  for (let i = 0; i < count; i++) {
    const speed = 0.06 + ((i * 37) % 11) / 130
    const y = Math.floor((i * 7.31 + tick * speed) % sky)
    const x = Math.floor((i * 29.7 + Math.sin((tick * speed) / 1.5 + i) * 5 + columns * 8) % columns)
    const line = lines[y]
    if (line) {
      line[x] = i % 5 === 0 ? '*' : i % 2 === 0 ? '•' : '·'
    }
  }

  for (const drip of drips) {
    const line = lines[Math.floor(drip.y)]
    if (line && drip.x < columns) {
      line[drip.x] = drip.age < 6 ? '•' : '·'
    }
  }

  return (
    <Box flexDirection="column">
      {lines.map(line => (
        <Text color="#9db8d9">{line.join('')}</Text>
      ))}
    </Box>
  )
}

export default Flakes
