import { beforeEach, expect, it, vi } from 'vitest'

const fake = vi.hoisted(() => ({
  onUser: (_user: unknown) => {},
  auth: { subscribe: vi.fn(), signIn: vi.fn(), signOut: vi.fn(async () => {}) },
  store: {
    subscribe: vi.fn(), put: vi.fn(async (_name: string, _item: any) => {}), remove: vi.fn(async (_name: string, _id: string) => {}),
    onSyncError: vi.fn(), flush: vi.fn(async () => true), clear: vi.fn(async () => {}),
  },
  calendar: { connect: vi.fn(), sync: vi.fn(), disconnect: vi.fn() },
}))
vi.mock('./services', () => fake)
vi.stubGlobal('localStorage', { removeItem: vi.fn() })

import { app, signOut, watchUser } from './app.svelte'
import { importAll } from './backup'
import { loadSamples, removeSamples } from './samples'

const person = (id: string) => ({ id, name: id, email: `${id}@example.com` })

beforeEach(() => {
  vi.clearAllMocks()
  fake.auth.subscribe.mockImplementation((onUser) => ((fake.onUser = onUser), () => {}))
  app.user = undefined
  app.error = ''
  app.prefs = []
  watchUser()
})

it('keeps the offline copy when the same person comes back', async () => {
  fake.onUser(person('a'))
  await vi.waitFor(() => expect(app.user?.id).toBe('a'))
  expect(fake.store.clear).not.toHaveBeenCalled()
})

it('clears everything before the next person gets in', async () => {
  fake.onUser(person('a'))
  await vi.waitFor(() => expect(app.user?.id).toBe('a'))
  let finish = () => {}
  fake.store.clear.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)))
  fake.onUser(null)
  fake.onUser(person('b'))
  await vi.waitFor(() => expect(fake.store.clear).toHaveBeenCalledTimes(1))
  expect(fake.calendar.disconnect).toHaveBeenCalledTimes(1)
  expect(app.user).toBeUndefined()
  finish()
  await vi.waitFor(() => expect(app.user?.id).toBe('b'))
})

it('warns once before signing out would lose changes', async () => {
  fake.store.flush.mockResolvedValue(false)
  await signOut()
  expect(app.error).toContain('not been saved online')
  expect(fake.auth.signOut).not.toHaveBeenCalled()
  await signOut()
  expect(fake.auth.signOut).toHaveBeenCalledTimes(1)
})

it('refuses a whole import if one id cannot be saved', async () => {
  const extra = (id: string) => ({ id, week: '2027-01-04', text: 'Coffee', done: false })
  const file = (...ids: string[]) => JSON.stringify({ app: 'dinnertime', version: 1, data: { extras: ids.map(extra) } })
  for (const bad of ['a/b', '..', '__x__', '']) expect(await importAll(file('ok', bad))).toContain('Nothing was changed')
  expect(fake.store.put).not.toHaveBeenCalled()
  expect(await importAll(file('ok', '2027-01-04_oliven%C3%B6l'))).toBe('Imported 2 items.')
})

it('samples respect existing settings and are removed completely', async () => {
  const own = { id: 'feta', key: 'feta', staple: true, pack: null }
  app.prefs = [own]
  await loadSamples()
  const saved = fake.store.put.mock.calls.filter(([name]) => name === 'prefs').map(([, item]) => item)
  expect(saved.map((item) => item.key)).toEqual(['salz', 'olivenöl'])
  // The salt setting was changed afterwards, so it stays.
  app.prefs = [own, { ...saved[0], staple: false }, saved[1]]
  await removeSamples()
  expect(fake.store.remove.mock.calls).toEqual([['prefs', saved[1].id]])
})
