import type { Calendar, CalendarEntry } from './calendar'
import { addDays } from '../logic/dates.ts'

export const CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
]
const API = 'https://www.googleapis.com/calendar/v3'
/** Google's tokens last an hour. Ask again a little earlier. */
const TOKEN_LIFETIME = 55 * 60 * 1000

interface GoogleEvent {
  id: string
  summary?: string
  description?: string
  start: { date?: string; dateTime?: string }
}

class GoogleError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Google allows only 0-9 and a-v in event ids, so write our id as hex. */
export const eventId = (id: string) =>
  'dinner' + [...new TextEncoder().encode(id)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

const toGoogle = ({ id, date, title, description }: CalendarEntry) => ({
  id: eventId(id),
  status: 'confirmed',
  summary: title,
  description,
  // The nulls remove a time of day, in case someone set one in Google Calendar.
  start: { date, dateTime: null },
  end: { date: addDays(date, 1), dateTime: null },
  transparency: 'transparent',
  extendedProperties: { private: { dinnertime: '1' } },
})

function explain(status: number, body: string): string {
  if (/accessNotConfigured|SERVICE_DISABLED/.test(body))
    return 'The Google Calendar API is not switched on for this project yet.'
  if (/insufficientPermissions|SCOPE_INSUFFICIENT/.test(body))
    return 'Google did not get permission for your calendar. Try again and tick the calendar boxes in the Google window.'
  if (status === 401) return 'The connection to Google Calendar has expired. Please try again.'
  if (status === 403) return 'You can’t change this calendar, or Google is busy. Try again, or choose another calendar.'
  if (status === 404) return 'This calendar no longer exists, or you have no access. Choose another one.'
  return `Google Calendar answered with error ${status}.`
}

/** `getToken` opens the Google window and returns an access token, or null if the person closed it. */
export function createGoogleCalendar(getToken: () => Promise<string | null>): Calendar {
  // Only kept in memory, never saved.
  let token: { value: string; until: number } | null = null

  async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    if (!token) throw new GoogleError(401, explain(401, ''))
    let response: Response
    try {
      response = await fetch(API + path, {
        method,
        headers: { Authorization: `Bearer ${token.value}`, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new Error('No connection to Google Calendar. Check your internet and try again.')
    }
    const text = await response.text()
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) token = null
      throw new GoogleError(response.status, explain(response.status, text))
    }
    return (text ? JSON.parse(text) : undefined) as T
  }

  return {
    async connect() {
      if (!token || token.until < Date.now()) {
        const value = await getToken()
        if (!value) return null
        token = { value, until: Date.now() + TOKEN_LIFETIME }
      }
      const list = await call<{ items?: { id: string; summary: string; summaryOverride?: string }[] }>(
        '/users/me/calendarList?minAccessRole=writer&maxResults=250',
      )
      return (list.items ?? []).map((item) => ({ id: item.id, name: item.summaryOverride ?? item.summary }))
    },

    async sync(calendarId, from, to, entries) {
      const events = `/calendars/${encodeURIComponent(calendarId)}/events`
      // A day extra on both sides, because Google compares moments, not dates.
      const range = new URLSearchParams({
        timeMin: `${addDays(from, -1)}T00:00:00Z`,
        timeMax: `${addDays(to, 2)}T00:00:00Z`,
        privateExtendedProperty: 'dinnertime=1',
        maxResults: '250',
      })
      const found = (await call<{ items?: GoogleEvent[] }>(`${events}?${range}`)).items ?? []
      const existing = new Map(found.map((event) => [event.id, event]))

      for (const entry of entries) {
        const event = toGoogle(entry)
        const old = existing.get(event.id)
        existing.delete(event.id)
        if (old && old.summary === event.summary && old.description === event.description && old.start.date === entry.date) continue
        if (old) await call(`${events}/${event.id}`, 'PATCH', event)
        else {
          try {
            await call(events, 'POST', event)
          } catch (error) {
            // Used before: deleted in Google Calendar, or moved here from another week.
            if (!(error instanceof GoogleError && error.status === 409)) throw error
            await call(`${events}/${event.id}`, 'PATCH', event)
          }
        }
      }

      for (const event of existing.values()) {
        const date = event.start.date ?? event.start.dateTime?.slice(0, 10) ?? ''
        if (date < from || date > to) continue
        try {
          await call(`${events}/${event.id}`, 'DELETE')
        } catch (error) {
          // Someone else already deleted it.
          if (!(error instanceof GoogleError && [404, 410].includes(error.status))) throw error
        }
      }
    },

    disconnect() {
      token = null
    },
  }
}
