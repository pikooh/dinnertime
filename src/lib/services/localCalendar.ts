import type { Calendar, CalendarEntry } from './calendar'

/** For local development: a pretend calendar in the browser's storage. */
export function createLocalCalendar(): Calendar {
  const KEY = 'dinnertime-test-calendar'
  return {
    async connect() {
      return [{ id: 'menu', name: 'Test menu plan' }, { id: 'other', name: 'Test calendar' }]
    },
    async sync(_calendarId, from, to, entries) {
      const saved: CalendarEntry[] = JSON.parse(localStorage.getItem(KEY) ?? '[]')
      const others = saved.filter((entry) => entry.date < from || entry.date > to)
      localStorage.setItem(KEY, JSON.stringify([...others, ...entries]))
    },
    disconnect() {},
  }
}
