import { afterEach, expect, it, vi } from 'vitest'
import { createGoogleCalendar, eventId } from './googleCalendar'

/** A tiny Google Calendar: deleted events keep their id, as in the real one. */
function fakeGoogle() {
  const events = new Map<string, any>()
  const writes: string[] = []
  const answer = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status })
  vi.stubGlobal('fetch', async (address: string, { method, body }: RequestInit) => {
    const url = new URL(address)
    if (url.pathname.endsWith('/calendarList')) return answer(200, { items: [{ id: 'a@b', summary: 'Menu plan' }] })
    const id = url.pathname.split('/events/')[1]
    const sent = body ? JSON.parse(body as string) : null
    if (method === 'GET') return answer(200, { items: [...events.values()].filter((event) => event.status !== 'cancelled') })
    writes.push(method!)
    if (method === 'POST') {
      if (events.has(sent.id)) return answer(409, {})
      events.set(sent.id, sent)
    } else if (method === 'PATCH') events.set(id, { ...events.get(id), ...sent })
    else {
      events.get(id).status = 'cancelled'
      return answer(204)
    }
    return answer(200, sent)
  })
  const visible = () => [...events.values()].filter((e) => e.status !== 'cancelled').map((e) => `${e.start.date} ${e.summary}`).sort()
  return { events, writes, visible }
}
afterEach(() => vi.unstubAllGlobals())

const entry = (id: string, date: string, title: string) => ({ id, date, title, description: '' })
const WEEK = ['2027-01-04', '2027-01-10'] as const

it('adds, changes, removes and restores entries without duplicates', async () => {
  const google = fakeGoogle()
  const calendar = createGoogleCalendar(async () => 'token')
  expect(await calendar.connect()).toEqual([{ id: 'a@b', name: 'Menu plan' }])
  const soup = entry('1', '2027-01-04', 'Soup')
  const pasta = entry('2', '2027-01-06', 'Pasta')

  await calendar.sync('a@b', ...WEEK, [soup, pasta])
  expect(google.visible()).toEqual(['2027-01-04 Soup', '2027-01-06 Pasta'])

  google.writes.length = 0
  await calendar.sync('a@b', ...WEEK, [soup, pasta])
  expect(google.writes).toEqual([])

  await calendar.sync('a@b', ...WEEK, [{ ...soup, date: '2027-01-05' }])
  expect(google.visible()).toEqual(['2027-01-05 Soup'])

  await calendar.sync('a@b', ...WEEK, [soup, pasta])
  expect(google.visible()).toEqual(['2027-01-04 Soup', '2027-01-06 Pasta'])
})

it('leaves other weeks alone', async () => {
  const google = fakeGoogle()
  const calendar = createGoogleCalendar(async () => 'token')
  await calendar.connect()
  await calendar.sync('a@b', '2027-01-11', '2027-01-17', [entry('3', '2027-01-11', 'Curry')])
  await calendar.sync('a@b', ...WEEK, [])
  expect(google.visible()).toEqual(['2027-01-11 Curry'])
})

it('makes ids Google accepts', () => {
  expect(eventId(crypto.randomUUID())).toMatch(/^[0-9a-v]{5,1024}$/)
})

it('stops when the Google window is closed', async () => {
  expect(await createGoogleCalendar(async () => null).connect()).toBeNull()
})

it('asks again after disconnecting, so nobody uses the last person’s permission', async () => {
  fakeGoogle()
  const getToken = vi.fn(async () => 'token')
  const calendar = createGoogleCalendar(getToken)
  await calendar.connect()
  await calendar.connect()
  expect(getToken).toHaveBeenCalledTimes(1)
  calendar.disconnect()
  await expect(calendar.sync('a@b', ...WEEK, [])).rejects.toThrow('expired')
  await calendar.connect()
  expect(getToken).toHaveBeenCalledTimes(2)
})
