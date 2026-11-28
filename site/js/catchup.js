import { formatISODate, shiftISODate } from './time.js';

/** Cricket sessions a kid can still write a note for. */
export const CATCHUP_CATEGORIES = ['cricket-games', 'cricket-practice', 'tournament'];

/**
 * Pacific date seven days before today.
 * The catch-up window is this date through today. A session on that
 * first day is seven days old; anything earlier is older than 7 days.
 */
export function catchupStart(todayISO) {
  return shiftISODate(todayISO, -7);
}

/** One occurrence per Pacific day. Multi-day blocks use each day they cover. */
export function occurrenceDates(event) {
  const start = formatISODate(event.starts_at);
  if (!event.multi_day) return [start];
  const end = formatISODate(new Date(event.ends_at).getTime() - 1);
  const days = [];
  let cursor = start;
  while (cursor <= end) {
    days.push(cursor);
    cursor = shiftISODate(cursor, 1);
  }
  return days;
}

function reflectionFor(reflections, personId, eventId, day) {
  return (reflections || []).find((row) => row.person_id === personId
    && row.event_id === eventId
    && row.occurrence_on === day) || null;
}

function byRecent(a, b) {
  return b.occurrenceOn.localeCompare(a.occurrenceOn)
    || a.event.title.localeCompare(b.event.title)
    || a.event.id.localeCompare(b.event.id);
}

/**
 * This kid's cricket games, practices, and tournament days in the past 7
 * Pacific days, including today. Pending rows have no reflection yet.
 * Noted rows already have one and can be edited.
 */
export function catchupOccurrences({ personId, events, reflections, todayISO }) {
  const start = catchupStart(todayISO);
  const pending = [];
  const noted = [];
  for (const event of events || []) {
    if (!CATCHUP_CATEGORIES.includes(event.category_id)) continue;
    if (!(event.people || []).includes(personId)) continue;
    for (const occurrenceOn of occurrenceDates(event)) {
      if (occurrenceOn < start || occurrenceOn > todayISO) continue;
      const row = {
        event,
        occurrenceOn,
        reflection: reflectionFor(reflections, personId, event.id, occurrenceOn),
      };
      if (row.reflection) noted.push(row);
      else pending.push(row);
    }
  }
  pending.sort(byRecent);
  noted.sort(byRecent);
  return { pending, noted };
}
