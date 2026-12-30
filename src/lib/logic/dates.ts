/** Dates are local YYYY-MM-DD strings, so time zones can't shift a dinner. */

export function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function fromIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const today = () => toIso(new Date())

export function addDays(iso: string, days: number): string {
  const date = fromIso(iso)
  date.setDate(date.getDate() + days)
  return toIso(date)
}

/** Real dates only, so a mistyped link can't break the page. */
export const isDate = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && toIso(fromIso(text)) === text

/** Monday of that week */
export function weekStart(iso: string): string {
  return addDays(iso, -((fromIso(iso).getDay() + 6) % 7))
}

export const weekDays = (monday: string) => [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(monday, n))

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-GB', options)
  return (iso: string) => formatter.format(fromIso(iso))
}
export const weekday = format({ weekday: 'long' })
export const shortDay = format({ weekday: 'short' })
export const dayMonth = format({ day: 'numeric', month: 'short' })
