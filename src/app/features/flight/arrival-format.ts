// The arrival date and time are the clock on the wall at the arrival airport. They have
// no time zone attached, so they must never go through the browser's time zone: that's
// how 2:30 AM turns into 3:30 AM around a daylight saving change. Both helpers format
// in UTC, which has no DST, so what comes out is exactly what was typed in.

/** "2026-12-20" -> "December 20, 2026" */
export function formatArrivalDate(isoDate: string, locale = 'en-US'): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

/** "02:30" -> "2:30 AM", "21:05" -> "9:05 PM" */
export function formatArrivalTime(time: string, locale = 'en-US'): string {
  const [hours, minutes] = time.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(1970, 0, 1, hours, minutes)))
    .replace(/\u202f/g, ' '); // some engines put a narrow no-break space before AM/PM
}
