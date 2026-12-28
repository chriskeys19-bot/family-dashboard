/**
 * 2027 Thomas Tournament Calendar.
 * Facts are the verified list as of Dec 27, 2026. Do not invent dates, fees, or details.
 */

export const TOURNAMENT_AS_OF = 'Dec 27, 2026';

export const TOURNAMENT_PLAYERS = [
  { id: 'all', label: 'All' },
  { id: 'yuvan', label: 'Yuvan' },
  { id: 'varun', label: 'Varun' },
];

export const TOURNAMENT_GROUPS = [
  { id: 'deadlines', label: 'Immediate Deadlines' },
  { id: 'active', label: 'Confirmed / Active (Jan–Apr 2027)' },
  { id: 'amlca', label: 'AMLCA Holiday Placeholders (2027 flyers TBD)' },
  { id: 'watch', label: 'Potential / Watch List' },
  { id: 'conflicts', label: 'Calendar Conflicts to Flag' },
];

export const TOURNAMENT_MARKS = [
  { id: 'active', label: 'Confirmed / active', color: '#1c5c3b' },
  { id: 'amlca', label: 'AMLCA placeholder', color: '#5c564c' },
  { id: 'watch', label: 'Watch list', color: '#8a5a00' },
  { id: 'deadline', label: 'Deadline', color: '#b85a2a' },
  { id: 'conflict', label: 'Conflict', color: '#9b2335' },
];

export const TOURNAMENT_STATUS = {
  deadline: { id: 'deadline', label: 'Deadline' },
  reg_open: { id: 'reg_open', label: 'Reg Open' },
  slot_confirmed: { id: 'slot_confirmed', label: 'Slot Confirmed' },
  registered: { id: 'registered', label: 'Registered' },
  deposit_paid: { id: 'deposit_paid', label: 'Deposit Paid' },
  amlca_tbd: { id: 'amlca_tbd', label: 'AMLCA TBD' },
  potential: { id: 'potential', label: 'Potential' },
  watch: { id: 'watch', label: 'Watch / Check' },
  conflict: { id: 'conflict', label: 'Conflict' },
};

const BOTH = ['yuvan', 'varun'];

export const TOURNAMENT_DEADLINES = [
  {
    id: 'titans-u16-roster',
    group: 'deadlines',
    title: 'Finalize Titans U16 Houston President\'s Day roster',
    when: 'Dec 31, 2026',
    people: [],
    family: true,
    status: 'deadline',
    details: [],
    calendar: { kind: 'before-year', iso: '2026-12-31' },
  },
  {
    id: 'ncca-registration',
    group: 'deadlines',
    title: 'NCCA 2027 Youth League team registration',
    when: 'Jan 5, 2027',
    people: BOTH,
    family: false,
    status: 'deadline',
    details: ['$200/team, Zelle youth@nccacricket.org'],
    calendar: { kind: 'days', days: ['2027-01-05'] },
  },
  {
    id: 'hypl-fee',
    group: 'deadlines',
    title: 'HYPL Spring Super $200 fee',
    when: 'Jan 13, 2027, 6:59 PM PT',
    people: BOTH,
    family: false,
    status: 'deadline',
    details: ['$250 late until Jan 15, 6:59 PM PT'],
    calendar: { kind: 'days', days: ['2027-01-13'] },
  },
];

export const TOURNAMENTS = [
  {
    id: 'ncca-2027',
    group: 'active',
    title: 'NCCA 2027 Youth League',
    when: 'Starts Jan 15 (U15) / Jan 23 (U13)',
    location: 'Bay Area, CA',
    people: BOTH,
    family: false,
    status: 'reg_open',
    details: [
      'U15, 40 overs; both Yuvan & Varun qualify. Starts Jan 15.',
      'U13 starts Jan 23; Varun over cutoff.',
      'Titans Network Hub / Blazers.',
      '$200/team (6–8 games incl. balls).',
      'Reg Open (deadline Jan 5).',
    ],
    calendar: {
      kind: 'starts',
      starts: [
        { iso: '2027-01-15', label: 'U15 start' },
        { iso: '2027-01-23', label: 'U13 start' },
      ],
    },
  },
  {
    id: 'houston-presidents-day',
    group: 'active',
    title: 'Houston President\'s Day Cup (MSCA)',
    when: 'Feb 13–15, 2027',
    location: 'Houston, TX (PVCC Turf)',
    people: [],
    family: true,
    status: 'slot_confirmed',
    details: [
      'U16 Turf (invitational), 2×F40 + 2×T20.',
      '$2,400/team (up to 12 players, $200/extra).',
      'Titans confirmed slot (27+ sign-ups, finalizing roster by Dec 31).',
    ],
    calendar: { kind: 'spans', spans: [['2027-02-13', '2027-02-15']] },
  },
  {
    id: 'hypl-spring-super',
    group: 'active',
    title: 'Houston Youth Premier League (HYPL) Spring Super',
    when: 'Feb 27–28 & Mar 6–7, 2027',
    location: 'Houston, TX',
    people: BOTH,
    family: false,
    status: 'registered',
    details: [
      'T20 draft league: Senior U18 (Yuvan) & Junior U14 (Varun).',
      'Forms submitted Dec 26.',
      '$200 on-time (due Jan 13, 6:59 PM PT; refund if undrafted).',
      'Overlaps potential NCCA Winter T20 games Feb 27, Feb 28, Mar 6.',
    ],
    conflictIds: ['hypl-ncca-winter'],
    calendar: { kind: 'spans', spans: [['2027-02-27', '2027-02-28'], ['2027-03-06', '2027-03-07']] },
  },
  {
    id: 'aca-spring-u15',
    group: 'active',
    title: 'ACA Spring Cricket Festival (U15)',
    when: 'Apr 2–5, 2027',
    location: 'Atlanta, GA (Paramveers)',
    people: [],
    family: true,
    status: 'deposit_paid',
    details: [
      '40/50 overs (TBD).',
      'GST paid team deposit (Dec 22); U15 fee/details pending from Pranav.',
    ],
    calendar: { kind: 'spans', spans: [['2027-04-02', '2027-04-05']] },
  },
  {
    id: 'amlca-memorial-day',
    group: 'amlca',
    title: 'AMLCA Memorial Day Weekend',
    when: 'May 29–31, 2027',
    location: 'Location TBD',
    people: [],
    family: true,
    status: 'amlca_tbd',
    details: ['2026 ref: Atlanta, GA.'],
    calendar: { kind: 'spans', spans: [['2027-05-29', '2027-05-31']] },
  },
  {
    id: 'amlca-independence-day',
    group: 'amlca',
    title: 'AMLCA Independence Day Weekend',
    when: 'Jul 2–5, 2027',
    location: 'Location TBD',
    people: [],
    family: true,
    status: 'amlca_tbd',
    details: ['2026 ref: Houston / Atlanta.'],
    calendar: { kind: 'spans', spans: [['2027-07-02', '2027-07-05']] },
  },
  {
    id: 'amlca-labor-day',
    group: 'amlca',
    title: 'AMLCA Labor Day Weekend',
    when: 'Sep 4–6, 2027',
    location: 'Location TBD',
    people: [],
    family: true,
    status: 'amlca_tbd',
    details: ['2026 ref: Atlanta / USAC Nationals Albany.'],
    calendar: { kind: 'spans', spans: [['2027-09-04', '2027-09-06']] },
  },
  {
    id: 'amlca-elite-thanksgiving',
    group: 'amlca',
    title: 'AMLCA Elite Jr Top 8 / Thanksgiving',
    when: 'Nov 25–28, 2027',
    location: 'Location TBD',
    people: [],
    family: true,
    status: 'amlca_tbd',
    details: [
      '2026 ref: Houston, TX.',
      '2026 Top 8 ran Nov 21–24 before Thanksgiving, followed by NYCT Nov 26–29.',
    ],
    calendar: { kind: 'spans', spans: [['2027-11-25', '2027-11-28']] },
  },
  {
    id: 'afcl-2027',
    group: 'watch',
    title: 'AFCL',
    when: 'June 2027',
    location: 'Dates, location, and details TBD',
    people: BOTH,
    family: false,
    status: 'potential',
    details: ['Yuvan & Varun.'],
    calendar: { kind: 'month', month: 6 },
  },
  {
    id: 'srca-u15-england',
    group: 'watch',
    title: 'SRCA U15 England Tour (County Festival)',
    when: 'Jul 25–30, 2027',
    location: 'Durham, UK',
    people: BOTH,
    family: false,
    status: 'watch',
    details: [
      '5×50-over grass games vs county youth.',
      'U15 (both qualify).',
      '$1,250/player excl. airfare.',
      'Posted deadline was Dec 25, 2026 — confirm if entered.',
    ],
    calendar: { kind: 'spans', spans: [['2027-07-25', '2027-07-30']] },
  },
];

export const TOURNAMENT_CONFLICTS = [
  {
    id: 'hypl-ncca-winter',
    group: 'conflicts',
    title: 'HYPL overlaps potential NCCA Winter T20 games',
    when: 'Feb 27–28 & Mar 6–7, 2027',
    people: BOTH,
    family: false,
    status: 'conflict',
    details: [
      'HYPL (Feb 27–28, Mar 6–7) overlaps potential NCCA Winter T20 games on Feb 27 (Yuvan), Feb 28 (Yuvan & Varun), and Mar 6 (Varun).',
    ],
    days: [
      { date: 'Feb 27', people: ['yuvan'], note: 'Yuvan' },
      { date: 'Feb 28', people: BOTH, note: 'Yuvan & Varun' },
      { date: 'Mar 6', people: ['varun'], note: 'Varun' },
    ],
    calendar: { kind: 'days', days: ['2027-02-27', '2027-02-28', '2027-03-06'] },
  },
  {
    id: 'yuvan-jan-10',
    group: 'conflicts',
    title: 'Yuvan double-booked',
    when: 'Sun Jan 10, 2027 at 12:45 PM PT',
    people: ['yuvan'],
    family: false,
    status: 'conflict',
    details: [
      'Indus Conquest vs All Stars United in Milpitas AND Cheetahs Alpha vs SCCC Rhinos in Santa Clara.',
    ],
    calendar: { kind: 'days', days: ['2027-01-10'] },
  },
];

export function tournamentCatalog() {
  return [...TOURNAMENT_DEADLINES, ...TOURNAMENTS, ...TOURNAMENT_CONFLICTS];
}

export function statusMeta(statusId) {
  return TOURNAMENT_STATUS[statusId] || { id: statusId, label: statusId };
}

export function itemRelevantTo(item, playerId) {
  if (!playerId || playerId === 'all') return true;
  if (item.family || !item.people?.length) return true;
  return item.people.includes(playerId);
}

export function itemsForPlayer(items, playerId) {
  return items.filter((item) => itemRelevantTo(item, playerId));
}

export function groupedTournaments(playerId = 'all') {
  return TOURNAMENT_GROUPS.map((group) => ({
    ...group,
    items: itemsForPlayer(
      tournamentCatalog().filter((item) => item.group === group.id),
      playerId,
    ),
  })).filter((group) => group.items.length);
}

export function defaultTournamentPlayer(profile, focusPersonId) {
  if (profile?.role === 'kid') return 'all';
  if (focusPersonId === 'yuvan' || focusPersonId === 'varun') return focusPersonId;
  return 'all';
}

export function markForItem(item) {
  if (item.group === 'deadlines') return TOURNAMENT_MARKS.find((mark) => mark.id === 'deadline');
  if (item.group === 'amlca') return TOURNAMENT_MARKS.find((mark) => mark.id === 'amlca');
  if (item.group === 'watch') return TOURNAMENT_MARKS.find((mark) => mark.id === 'watch');
  if (item.group === 'conflicts') return TOURNAMENT_MARKS.find((mark) => mark.id === 'conflict');
  return TOURNAMENT_MARKS.find((mark) => mark.id === 'active');
}

function isoOf(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function datesBetween(startISO, endISO) {
  const out = [];
  let [y, m, d] = startISO.split('-').map(Number);
  while (true) {
    const iso = isoOf(y, m, d);
    out.push(iso);
    if (iso === endISO) break;
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    y = next.getUTCFullYear();
    m = next.getUTCMonth() + 1;
    d = next.getUTCDate();
  }
  return out;
}

export function itemCalendarDays(item) {
  const calendar = item.calendar;
  if (!calendar) return [];
  if (calendar.kind === 'days') return [...calendar.days];
  if (calendar.kind === 'starts') return calendar.starts.map((start) => start.iso);
  if (calendar.kind === 'spans') return calendar.spans.flatMap(([start, end]) => datesBetween(start, end));
  return [];
}

export function startLabelOnDay(item, iso) {
  return item.calendar?.starts?.find((start) => start.iso === iso)?.label || '';
}

export function itemsOnCalendarDay(iso, playerId = 'all') {
  return itemsForPlayer(tournamentCatalog(), playerId)
    .filter((item) => itemCalendarDays(item).includes(iso));
}

export function monthNotes(month, playerId = 'all') {
  return itemsForPlayer(tournamentCatalog(), playerId)
    .filter((item) => item.calendar?.kind === 'month' && item.calendar.month === month);
}

export function itemsInMonth(month, playerId = 'all') {
  const prefix = `2027-${String(month).padStart(2, '0')}`;
  const seen = new Set();
  const rows = [];
  for (const item of itemsForPlayer(tournamentCatalog(), playerId)) {
    const inMonth = itemCalendarDays(item).some((iso) => iso.startsWith(prefix))
      || (item.calendar?.kind === 'month' && item.calendar.month === month);
    if (!inMonth || seen.has(item.id)) continue;
    seen.add(item.id);
    rows.push(item);
  }
  return rows;
}

export function beforeYearItems(playerId = 'all') {
  return itemsForPlayer(tournamentCatalog(), playerId)
    .filter((item) => item.calendar?.kind === 'before-year');
}

export function playerLabel(people, roster = []) {
  if (!people?.length) return 'Family';
  const names = people.map((id) => roster.find((person) => person.id === id)?.name || id);
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`;
}
