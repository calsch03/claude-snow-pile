import { expect, mock, test } from 'claude-code/testing'
import { fresh, melt } from './hooks/sky'

const BAND = {
  plugin: 'snow-pile',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: { hasSurvey: false, maxRows: 20, isWorking: false, bodyColumns: 40, isCollapsed: false, scroll: { offset: 0, bodyRows: 4 }, view: {} },
} as const

test('snow piles up and melts under the pointer', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  const ui = await $.ui.mount(BAND)
  await ui.resize({ columns: 40, rows: 4 })
  const count = async () =>
    (await ui.findAll({ type: "Text", in: "pile" })).map(t => (t.text.match(/[▁-█]/g) ?? []).length)

  await ui.advance(600000)
  const before = await count()
  expect(before[3]).toBeGreaterThan(8)

  await ui.pointer({ type: 'move', x: 20, y: 3 })
  const after = await count()
  expect(after[3]).toBeLessThan(before[3] ?? 0)
  await ui.unmount()
})

test('a click melts the desktop drift near it and nowhere else', () => {
  const grown = melt(fresh(0), 0.5, 0.98, 900000)
  expect(grown[20]?.since).toBe(900000)
  expect(grown[0]?.since).toBe(0)
  // A click high above the drift leaves it alone.
  expect(melt(fresh(0), 0.5, 0.2, 900000)[20]?.since).toBe(0)
})

test('the desktop drift starts over when the app connects again', async ($, on) => {
  let drift: unknown
  on('clock.now', () => ({ value: 5000 }))
  on('state.set', (_, e) => {
    if (e.key === 'drift') {
      drift = e.value
    }

    return { value: { isSet: true, version: 1 } }
  })
  on('state.get', () => ({ value: { value: undefined, version: 0 } }))
  on('session.attach', (_, e) => ({ clientId: e.clientId }))

  await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
  expect((drift as { since: number }[] | undefined)?.[0]?.since).toBe(5000)
})

test('the desktop snow is redrawn every 20 s unless told otherwise', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  let redraws = 0
  on('state.get', () => ({ value: { value: undefined, version: 0 } }))
  on('state.set', (_, e) => {
    if (e.key === 'ticks') {
      redraws += 1
    }

    return { value: { isSet: true, version: 1 } }
  })
  on('command.register', () => ({ value: undefined }))
  on('theme.set', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/tmp', source: 'startup' })
  await clock.advance(60000)
  expect(redraws).toBe(3)

  await $.command.run({ command: 'snowfall', args: 'redraw 10' })
  await clock.advance(60000)
  expect(redraws).toBe(9)

  await $.command.run({ command: 'snowfall', args: 'redraw off' })
  await clock.advance(60000)
  expect(redraws).toBe(9)
})
