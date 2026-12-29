import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

const isOn = atom({ plugin: 'snow-pile', key: 'isOn' } as const, true)

// Shown instead of the shader under Reduce Motion or where shaders do not play.
const STILL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice"><path fill="#9db8d9" fill-opacity="0.55" d="M0 90V85Q20 81 40 85T80 84T120 85T160 83V90Z"/><g fill="#9db8d9" fill-opacity="0.7"><circle cx="14" cy="20" r="0.5"/><circle cx="43" cy="55" r="0.4"/><circle cx="71" cy="12" r="0.6"/><circle cx="96" cy="41" r="0.4"/><circle cx="122" cy="66" r="0.5"/><circle cx="148" cy="28" r="0.5"/></g></svg>`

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

    const { Shader, Svg } = $.ui.resolve(e)

    return (
      <Shader module="./snow.ts">
        <Svg source={STILL} alt="Snow settling at the foot of the window" />
      </Shader>
    )
  })

  // Terminal (fullscreen): flakes in the blank cells behind the interface.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || !(await read($, isOn))) {
      return next(e)
    }

    const { Client } = $.ui.resolve(e)

    return <Client key="flakes" module="./flakes.tsx" width={e.props.columns} height={e.props.rows} />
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
