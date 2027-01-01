import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'
import { fresh, melt, sky, type Column, type Splash } from './sky'

const isOn = atom({ plugin: 'snow-pile', key: 'isOn' } as const, true)

// The desktop drift, column by column. Empty until first drawn.
const drift = atom({ plugin: 'snow-pile', key: 'drift' } as const, [] as Column[])
// Where the last click melted some, for the drops it throws up.
const splashed = atom({ plugin: 'snow-pile', key: 'splash' } as const, null as Splash | null)
// Whether the desktop app's sidebar is open, which moves the chat column.
const isSidebarOpen = atom({ plugin: 'snow-pile', key: 'isSidebarOpen' } as const, true)
// The desktop app pauses a background's animation in a window without focus,
// and drawing it again starts it moving: this counts those redraws.
const ticks = atom({ plugin: 'snow-pile', key: 'ticks' } as const, 0)
// Seconds between redraws; longer than this and the snow can freeze between them.
const REDRAW = 20
let redrawTimer: { cancel: () => void } | undefined

// 0 is no redrawing.
const redrawEvery = (saved: unknown) => (typeof saved === 'number' ? saved : REDRAW)

const startRedraw = ($: EngineInterface, seconds: number) => {
  redrawTimer?.cancel()
  redrawTimer = seconds > 0 ? $.clock.every(seconds * 1000, () => void update($, ticks, n => n + 1)) : undefined
}
// The app's panels turn thin, or they hide the drift at the foot of the window.
// The page's own color in dark mode.
const BACKING = { backgroundColor: '#191919', radius: 10, paddingX: 12, paddingY: 8 } as const
const LOOK = {
  backdrop: { scene: 'snow', glass: { blur: 0, opacity: 0.25 } },
  // A solid backing, so flakes pass behind the words and not through them.
  style: { AssistantMessage: BACKING, ToolUse: BACKING },
}

// The pile, the prompt box and the lines under it: flakes end above them.
const PROMPT_ROWS = 10

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'snowfall', description: 'Turn the piling snow on or off; "sidebar" when you open or close the sidebar; "redraw" for how often the desktop snow is redrawn' })
    const isOpen = (await $.store.get('isSidebarOpen')) !== false
    await update($, isSidebarOpen, () => isOpen)
    const on_ = (await $.store.get('isOn')) !== false
    await update($, isOn, () => on_)
    startRedraw($, redrawEvery(await $.store.get('redraw')))
    const now = await $.clock.now()
    await update($, drift, columns => (columns.length > 0 ? columns : fresh(now)))
    if (on_) {
      await $.theme.set(LOOK)
    }

    return next(e)
  })

  // Each time the desktop app connects, the drift starts over from bare ground.
  on('session.attach', async ($, e, next) => {
    if (e.surface === 'desktop') {
      const now = await $.clock.now()
      await update($, drift, () => fresh(now))
      await update($, splashed, () => null)
    }

    return next(e)
  })

  on('command.run', { command: 'snowfall' }, async ($, e) => {
    if (e.args.trim() === 'sidebar') {
      const isOpen = !(await read($, isSidebarOpen))
      await update($, isSidebarOpen, () => isOpen)
      await $.store.set('isSidebarOpen', isOpen)

      return { text: isOpen ? 'Snow is cleared for an open sidebar.' : 'Snow is cleared for a closed sidebar.' }
    }

    const [word, value] = e.args.trim().split(/\s+/)
    if (word === 'redraw') {
      if (value === undefined) {
        const seconds = redrawEvery(await $.store.get('redraw'))
        const now = seconds > 0 ? `every ${seconds} s` : 'off'

        return { text: `Desktop redraw is ${now}. Change it with /snowfall redraw <seconds>, off or default.` }
      }

      const asked = value === 'off' ? 0 : value === 'default' ? REDRAW : Number(value)
      if (asked !== 0 && !(asked > 0)) {
        return { text: 'Use /snowfall redraw <seconds>, off or default.' }
      }

      const seconds = asked === 0 ? 0 : Math.min(300, Math.max(5, Math.round(asked)))
      await $.store.set('redraw', seconds)
      startRedraw($, seconds)

      return { text: seconds > 0 ? `Desktop snow is redrawn every ${seconds} s.` : 'Desktop redraw is off: the snow may pause while the app is not focused.' }
    }

    const on_ = !(await read($, isOn))
    await update($, isOn, () => on_)
    await $.store.set('isOn', on_)
    if (on_) {
      await $.theme.set(LOOK)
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

    const { Svg } = $.ui.resolve(e)
    const now = await $.clock.now()
    const stored = await read($, drift)
    const columns = stored.length > 0 ? stored : fresh(now)

    // Interactive, or the app draws a picture that may not animate.
    // Read so that the redraw timer draws this again.
    await read($, ticks)
    const source = sky(columns, now, await read($, splashed), await read($, isSidebarOpen))

    return <Svg source={source} alt="Snow falling and piling up" isInteractive />
  })

  // A click on the bare background melts the drift there.
  on('ui.pointer', async ($, e, next) => {
    if (e.scene === 'snow') {
      const now = await $.clock.now()
      const before = await read($, drift)
      const after = melt(before, e.x, e.y, now)
      if (after.some((column, i) => column !== before[i])) {
        await update($, drift, () => after)
        await update($, splashed, () => ({ x: e.x, y: e.y, at: now }))
      }
    }

    return next(e)
  })

  // Terminal (fullscreen): flakes in the blank cells behind the interface.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || !(await read($, isOn))) {
      return next(e)
    }

    const { Client } = $.ui.resolve(e)

    return <Client key="flakes" module="./flakes.tsx" width={e.props.columns} height={e.props.rows} props={{ reserve: PROMPT_ROWS }} />
  })

  // Terminal: the drift above the prompt, where the mouse can melt it.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.maxRows < 4 || e.props.hasSurvey || !(await read($, isOn))) {
      return next(e)
    }

    const below = await next(e)
    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {below}
        <Client key="pile" module="./pile.tsx" width={e.props.bodyColumns} height={4} />
      </Box>
    )
  })
}
