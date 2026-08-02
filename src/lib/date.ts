// Date-only due-date helpers.
//
// dueDate is a date-only value ("YYYY-MM-DD") that we store in Postgres as a
// `timestamp` column. To avoid timezone drift we always anchor it to UTC
// midnight on write, and always read it back using UTC components so the
// displayed day never shifts for users in any timezone.

/** Convert a "YYYY-MM-DD" value to a UTC-midnight Date for storage. */
export function toDueDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  return new Date(`${dateStr}T00:00:00Z`)
}

/** Render a stored due-date timestamp back to "YYYY-MM-DD" using UTC. */
export function fromDueDate(date: Date | string | null | undefined): string | null {
  if (!date) return null
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return null
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Compare a due-date value against "today" in the user's local timezone. */
export function isDueDateOverdue(
  dueDate: Date | string | null | undefined,
  now: Date = new Date()
): boolean {
  const dateStr = fromDueDate(dueDate)
  if (!dateStr) return false
  // End of "today" in local time — a task due today is not overdue yet.
  const endOfToday = new Date(now)
  endOfToday.setHours(23, 59, 59, 999)
  return new Date(`${dateStr}T00:00:00Z`).getTime() < endOfToday.getTime()
}
