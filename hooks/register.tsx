import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

// Draws the desktop snow without the shader, to tell which of the two the app
// fails to move.
const isSimple = atom({ plugin: 'snow-pile', key: 'isSimple' } as const, false)
const isOn = atom({ plugin: 'snow-pile', key: 'isOn' } as const, true)

// Shown where the app does not play the shader: the same calm snow in CSS,
// without melting. Under Reduce Motion it holds still.
// A fixed scatter: the same place for the same flake at every draw.
const scatter = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1

const flake = (i: number) => {
  const x = scatter(i + 1) * 160
  const y = scatter(i + 101) * 84
  const fall = 45 + ((i * 7) % 30)
  const sway = 7 + (i % 5)
  const r = 0.25 + (i % 3) * 0.12

  return (
    `<g transform="translate(${x.toFixed(1)} 0)"><g style="animation:s ${sway}s ease-in-out -${i % sway}s infinite alternate">` +
    `<circle r="${r.toFixed(2)}" transform="translate(0 ${y.toFixed(1)})" style="animation:f ${fall}s linear -${((y / 90) * fall).toFixed(1)}s infinite"/></g></g>`
  )
}

const STILL =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice">' +
  '<style>@keyframes f{from{transform:translate(0px,-3px)}to{transform:translate(0px,87px)}}' +
  '@keyframes s{from{transform:translateX(-4px)}to{transform:translateX(4px)}}' +
  '@keyframes g{from{transform:translateY(5px)}to{transform:translateY(0px)}}</style>' +
  `<g fill="#b9d0ea" fill-opacity="0.8">${Array.from({ length: 70 }, (_, i) => flake(i)).join('')}</g>` +
  '<path style="animation:g 600s linear both" fill="#b9d0ea" d="M0 92V79Q12 74 24 78T52 80T80 76T110 80T138 77T160 78V92Z"/></svg>'

// The pile, the prompt box and the lines under it: flakes end above them.
const PROMPT_ROWS = 10

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'snowfall', description: 'Turn the piling snow on or off; "simple" switches the desktop drawing' })
    const on_ = (await $.store.get('isOn')) !== false
    await update($, isOn, () => on_)
    if (on_) {
      await $.theme.set({ backdrop: { scene: 'snow', glass: false } })
    }

    return next(e)
  })

  on('command.run', { command: 'snowfall' }, async ($, e) => {
    if (e.args.trim() === 'simple') {
      const simple = !(await read($, isSimple))
      await update($, isSimple, () => simple)

      return { text: simple ? 'Desktop snow: simple drawing, no melting.' : 'Desktop snow: full effect.' }
    }

    const on_ = !(await read($, isOn))
    await update($, isOn, () => on_)
    await $.store.set('isOn', on_)
    if (on_) {
      await $.theme.set({ backdrop: { scene: 'snow', glass: false } })
    } else {
      await $.theme.clear()
    }

    return { text: on_ ? 'Snow is on.' : 'Snow is off.' }
  })

  // Desktop app: behind the conversation.
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.plugin !== 'snow-pile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)

    // Interactive, or the app draws a picture that may not animate.
    const snow = <Svg source={STILL} alt="Snow settling at the foot of the window" isInteractive />

    return (await read($, isSimple)) ? snow : <Shader module="./snow.ts">{snow}</Shader>
  })

  // Terminal (fullscreen): flakes in the blank cells behind the interface.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || !(await read($, isOn))) {
      return next(e)
    }

    const { Client } = $.ui.resolve(e)

    return <Client key="flakes" module="./flakes.tsx" width={e.props.columns} height={Math.max(0, e.props.rows - PROMPT_ROWS)} />
  })

  // Terminal: the pile above the prompt, where the mouse can melt it.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.hasSurvey || e.props.maxRows < 4 || !(await read($, isOn))) {
      return next(e)
    }

    const { Box, Client } = $.ui.resolve(e)
    const below = await next(e)

    return (
      <Box flexDirection="column">
        {below}
        <Client key="pile" module="./pile.tsx" width={e.props.bodyColumns} height={4} />
      </Box>
    )
  })
}
