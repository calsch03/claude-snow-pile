import { expect, test } from 'claude-code/testing'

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

  await ui.advance(200000)
  const before = await count()
  expect(before[3]).toBeGreaterThan(30)

  await ui.pointer({ type: 'move', x: 20, y: 3 })
  await ui.advance(1500)
  const after = await count()
  expect(after[3]).toBeLessThan(before[3] ?? 0)
  await ui.unmount()
})
