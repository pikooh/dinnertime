export interface CalendarInfo {
  id: string
  name: string
}

/** One all-day entry. The id stays the same when the meal changes. */
export interface CalendarEntry {
  id: string
  date: string
  title: string
  description: string
}

/** The only thing the app knows about calendars. Entries go one way: from the app to the calendar. */
export interface Calendar {
  /**
   * Asks for permission if needed and lists the calendars we can write to. Returns null if the person cancelled.
   * Call it directly from a click, or the browser may block the login window.
   */
  connect(): Promise<CalendarInfo[] | null>
  /** Makes the days from..to match `entries`. Only touches entries this app has made. */
  sync(calendarId: string, from: string, to: string, entries: CalendarEntry[]): Promise<void>
  /** Forgets the permission, so the next person on this device has to give their own. */
  disconnect(): void
}
