import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'
import { DRIFT } from './drift'

const isOn = atom({ plugin: 'snow-pile', key: 'isOn' } as const, true)

// Desktop: flakes behind the conversation. A fixed scatter: the same place for the same flake at every draw.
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

const SKY =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice">' +
  '<style>@keyframes f{from{transform:translate(0px,-3px)}to{transform:translate(0px,87px)}}' +
  '@keyframes s{from{transform:translateX(-4px)}to{transform:translateX(4px)}}</style>' +
  `<g fill="#b9d0ea" fill-opacity="0.8">${Array.from({ length: 70 }, (_, i) => flake(i)).join('')}</g></svg>`

// The pile, the prompt box and the lines under it: flakes end above them.
const PROMPT_ROWS = 10
// Melted terminal snow drips on from here, the foot of the drift.
const drips = atom({ plugin: 'snow-pile', key: 'drips' } as const, { seq: 0, columns: [] as number[] })

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'snowfall', description: 'Turn the piling snow on or off' })
    const on_ = (await $.store.get('isOn')) !== false
    await update($, isOn, () => on_)
    if (on_) {
      await $.theme.set({ backdrop: { scene: 'snow', glass: false } })
    }

    return next(e)
  })

  on('command.run', { command: 'snowfall' }, async $ => {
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
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.plugin !== 'snow-pile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    // Interactive, or the app draws a picture that may not animate.
    return <Svg source={SKY} alt="Snow falling" isInteractive />
  })

  // Terminal (fullscreen): flakes in the blank cells behind the interface.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || !(await read($, isOn))) {
      return next(e)
    }

    const { Client } = $.ui.resolve(e)

    return <Client key="flakes" module="./flakes.tsx" width={e.props.columns} height={e.props.rows} props={{ ...(await read($, drips)), reserve: PROMPT_ROWS }} />
  })

  on('ui.message', async ($, e, next) => {
    if (e.element !== 'pile') {
      return next(e)
    }

    const { columns } = e.data as { columns: number[] }
    await update($, drips, last => ({ seq: last.seq + 1, columns }))

    return {}
  })

  // The drift above the prompt, where the mouse can melt it.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const isDrawn = e.surface === 'terminal' ? e.props.maxRows >= 4 : e.surface === 'desktop'
    if (!isDrawn || e.props.hasSurvey || !(await read($, isOn))) {
      return next(e)
    }

    const below = await next(e)

    if (e.surface === 'desktop') {
      const { Box, Svg } = $.ui.resolve(e)

      return (
        <Box flexDirection="column">
          {below}
          <Svg source={DRIFT} alt="A snow drift that melts under the pointer" isInteractive />
        </Box>
      )
    }

    if (e.surface !== 'terminal') {
      return below
    }

    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {below}
        <Client key="pile" module="./pile.tsx" width={e.props.bodyColumns} height={4} />
      </Box>
    )
  })
}
