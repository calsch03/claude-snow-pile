import type { ClientModule } from 'claude-code'

const Flakes: ClientModule<null, { tick: number }> = (_props, surface) => {
  if (surface.state === undefined) {
    let tick = 0
    surface.every(250, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) {
        surface.setState({ tick: ++tick })
      }
    })
    surface.setState({ tick })
  }

  const { Box, Text } = surface.elements
  const { columns, rows } = surface
  const tick = surface.state?.tick ?? 0
  const lines = Array.from({ length: rows }, () => new Array<string>(columns).fill(' '))
  const count = Math.floor((columns * rows) / 90)

  for (let i = 0; i < count; i++) {
    const speed = 0.25 + ((i * 37) % 11) / 22
    const y = Math.floor((i * 7.31 + tick * speed) % rows)
    const x = Math.floor((i * 29.7 + Math.sin(tick / 9 + i) * 2 + columns) % columns)
    const line = lines[y]
    if (line) {
      line[x] = i % 5 === 0 ? '*' : i % 2 === 0 ? '•' : '·'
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
