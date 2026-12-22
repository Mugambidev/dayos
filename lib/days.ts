// Days are written as YYYY-MM-DD in the owner's own time zone

export function dayOf(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}

export function addDays(day: string, amount: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/** The last seven days, ending with the given one. */
export const weekEnding = (day: string) => [6, 5, 4, 3, 2, 1, 0].map((ago) => addDays(day, -ago))

/** Counts days in a row up to today. A streak lasts through today even before today is ticked. */
export function streak(done: string[], today: string) {
  const days = new Set(done)
  let day = days.has(today) ? today : addDays(today, -1)
  let count = 0
  while (days.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}
