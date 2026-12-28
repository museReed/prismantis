import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { expect, mock, test } from 'claude-code/testing'

import { recordToasts } from './clipboard-env'

const reply = (text: string) => ({
  plugin: 'prismantis',
  component: 'AssistantMessage' as const,
  props: { text, isFirstOfReply: true },
  viewport: { columns: 120, rows: 40 },
  surface: 'terminal' as const,
})

const REPLY = 'Intro line.\n\n| Name | Value |\n|--|--|\n| alpha | 42 |\n\n```sh\necho hi\n```\n\n> [!NOTE]\n> Keep this.'

type Found = { key?: unknown; props: Record<string, unknown> }
const keyOf = (node: Found): string => String(node.key ?? node.props.key ?? '')
const saveButtons = async (ui: { findAll: (q: { type: string }) => Promise<Found[]> }) =>
  (await ui.findAll({ type: 'Button' })).filter(b => /(^|\.)save\d+$/.test(keyOf(b)))

const home = (on: On, hasSaved: boolean) => {
  mock.env(on, { HOME: '/home/me' })
  on('fs.exists', (_, e, next) => (e.path === '/home/me/.claude/saved' ? { value: hasSaved } : next(e)))
  on('session.id', () => ({ value: 'sess-1' }))
  on('session.root', () => ({ value: '/home/me/proj' }))
  const writes: { path: string; text: string }[] = []
  on('fs.write', (_, e) => {
    writes.push({ path: e.path, text: e.text })
    return { value: undefined }
  })
  return writes
}

const start = async ($: Engine, on: On) => {
  on('session.start', () => ({ cwd: '/home/me/proj' }))
  await $.session.start({ cwd: '/home/me/proj', surface: 'terminal', isInteractive: true })
}

test('a ⭐ beside the copy buttons saves the block markdown into the saved inbox', { options: { copyButtonStyle: 'dim', cellCopy: false } }, async ($, on) => {
  const writes = home(on, true)
  const toasts = recordToasts(on)
  await start($, on)
  const ui = await $.ui.mount(reply(REPLY))
  const buttons = await saveButtons(ui)
  expect(buttons).toHaveLength(3)
  for (const b of buttons) expect(b.props.label).toBe('⭐ 收藏')
  const table = buttons.find(b => /(^|\.)save1$/.test(keyOf(b)))!
  await ui.press({ key: keyOf(table) })
  expect(writes).toHaveLength(1)
  expect(writes[0]!.path).toMatch(/^\/home\/me\/\.claude\/saved\/\.inbox\/\d{8}-\d{6}-\w+\.md$/)
  expect(writes[0]!.text).toContain('kind: "snippet"')
  expect(writes[0]!.text).toContain('root: "/home/me/proj"')
  expect(writes[0]!.text).toContain('session: "sess-1"')
  expect(writes[0]!.text).toContain('| alpha | 42 |')
  expect(toasts).toEqual(['收藏：已存這一段，收藏分頁會幫它取標題'])
  await ui.unmount()
})

test('no ⭐ until the saved folder exists', { options: { copyButtonStyle: 'dim', cellCopy: false } }, async ($, on) => {
  home(on, false)
  await start($, on)
  const ui = await $.ui.mount(reply(REPLY))
  expect(await saveButtons(ui)).toHaveLength(0)
  await ui.unmount()
})

test('a ⭐ 收藏整則 beside copy reply saves the whole reply into the saved inbox', { options: { copyButtonStyle: 'dim', cellCopy: false } }, async ($, on) => {
  const writes = home(on, true)
  const toasts = recordToasts(on)
  await start($, on)
  const ui = await $.ui.mount(reply(REPLY))
  const whole = (await ui.findAll({ type: 'Button' })).find(b => /(^|\.)reply-save$/.test(keyOf(b)))!
  expect(whole.props.label).toBe('⭐ 收藏整則')
  await ui.press({ key: keyOf(whole) })
  expect(writes).toHaveLength(1)
  expect(writes[0]!.text).toContain('kind: "whole"')
  expect(writes[0]!.text).toContain('Intro line.')
  expect(writes[0]!.text).toContain('> Keep this.')
  expect(toasts).toEqual(['收藏：已存整則回覆，收藏分頁會幫它取標題'])
  await ui.unmount()
})
