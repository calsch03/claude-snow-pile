import type { ClientModule } from 'claude-code'

type Props = { reserve: number }
const Flakes: ClientModule<Props, { tick: number }> = (props, surface) => {
  if (surface.state === undefined) {
    let tick = 0
    surface.every(200, () => {
      if (!surface.isMotionReduced) {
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

  for (let i = 0; i < count; i++) {
    const speed = 0.06 + ((i * 37) % 11) / 130
    const y = Math.floor((i * 7.31 + tick * speed) % sky)
    const x = Math.floor((i * 29.7 + Math.sin((tick * speed) / 1.5 + i) * 5 + columns * 8) % columns)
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
