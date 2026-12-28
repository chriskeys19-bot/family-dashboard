import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TOURNAMENT_AS_OF,
  TOURNAMENT_CONFLICTS,
  TOURNAMENT_DEADLINES,
  TOURNAMENTS,
  defaultTournamentPlayer,
  groupedTournaments,
  itemCalendarDays,
  itemsForPlayer,
  itemsInMonth,
  itemsOnCalendarDay,
  monthNotes,
  tournamentCatalog,
} from '../site/js/tournaments.js';

test('2027 calendar keeps the verified Dec 27 facts and no extra events', () => {
  assert.equal(TOURNAMENT_AS_OF, 'Dec 27, 2026');
  assert.equal(TOURNAMENT_DEADLINES.length, 3);
  assert.equal(TOURNAMENTS.length, 10);
  assert.equal(TOURNAMENT_CONFLICTS.length, 2);
  assert.deepEqual(TOURNAMENT_DEADLINES.map((item) => item.when), [
    'Dec 31, 2026',
    'Jan 5, 2027',
    'Jan 13, 2027, 6:59 PM PT',
  ]);
  assert.equal(TOURNAMENT_DEADLINES[1].details[0], '$200/team, Zelle youth@nccacricket.org');
  assert.match(TOURNAMENT_DEADLINES[2].details[0], /\$250 late until Jan 15, 6:59 PM PT/);
  assert.deepEqual(TOURNAMENTS.map((item) => item.id), [
    'ncca-2027',
    'houston-presidents-day',
    'hypl-spring-super',
    'aca-spring-u15',
    'amlca-memorial-day',
    'amlca-independence-day',
    'amlca-labor-day',
    'amlca-elite-thanksgiving',
    'afcl-2027',
    'srca-u15-england',
  ]);
  assert.equal(TOURNAMENTS[0].status, 'reg_open');
  assert.equal(TOURNAMENTS[1].when, 'Feb 13–15, 2027');
  assert.equal(TOURNAMENTS[2].status, 'registered');
  assert.equal(TOURNAMENTS[3].status, 'deposit_paid');
  assert.equal(TOURNAMENTS[9].details.at(-1), 'Posted deadline was Dec 25, 2026 — confirm if entered.');
  assert.match(TOURNAMENT_CONFLICTS[0].details[0], /Feb 27 \(Yuvan\), Feb 28 \(Yuvan & Varun\), and Mar 6 \(Varun\)/);
  assert.match(TOURNAMENT_CONFLICTS[1].details[0], /Indus Conquest vs All Stars United in Milpitas AND Cheetahs Alpha vs SCCC Rhinos in Santa Clara/);
});

test('player filters keep family items and hide the other kid’s conflicts', () => {
  const all = groupedTournaments('all');
  assert.deepEqual(all.map((group) => group.id), ['deadlines', 'active', 'amlca', 'watch', 'conflicts']);
  assert.equal(all.find((group) => group.id === 'active').items.length, 4);

  const yuvan = itemsForPlayer(tournamentCatalog(), 'yuvan');
  assert.equal(yuvan.some((item) => item.id === 'yuvan-jan-10'), true);
  assert.equal(yuvan.some((item) => item.id === 'houston-presidents-day'), true);
  assert.equal(yuvan.some((item) => item.id === 'hypl-spring-super'), true);

  const varun = itemsForPlayer(tournamentCatalog(), 'varun');
  assert.equal(varun.some((item) => item.id === 'yuvan-jan-10'), false);
  assert.equal(varun.some((item) => item.id === 'ncca-2027'), true);
  assert.equal(varun.some((item) => item.id === 'afcl-2027'), true);
  assert.equal(groupedTournaments('varun').find((group) => group.id === 'conflicts').items.length, 1);
});

test('calendar placement uses only verified dates and does not invent spans', () => {
  const ncca = TOURNAMENTS.find((item) => item.id === 'ncca-2027');
  assert.deepEqual(itemCalendarDays(ncca), ['2027-01-15', '2027-01-23']);
  assert.equal(itemCalendarDays(ncca).includes('2027-01-16'), false);

  const hypl = TOURNAMENTS.find((item) => item.id === 'hypl-spring-super');
  assert.deepEqual(itemCalendarDays(hypl), ['2027-02-27', '2027-02-28', '2027-03-06', '2027-03-07']);

  const houston = TOURNAMENTS.find((item) => item.id === 'houston-presidents-day');
  assert.deepEqual(itemCalendarDays(houston), ['2027-02-13', '2027-02-14', '2027-02-15']);

  const afcl = TOURNAMENTS.find((item) => item.id === 'afcl-2027');
  assert.deepEqual(itemCalendarDays(afcl), []);
  assert.equal(monthNotes(6).some((item) => item.id === 'afcl-2027'), true);
  assert.equal(itemsOnCalendarDay('2027-06-15').some((item) => item.id === 'afcl-2027'), false);

  assert.equal(itemsOnCalendarDay('2027-02-27').some((item) => item.id === 'hypl-ncca-winter'), true);
  assert.equal(itemsOnCalendarDay('2027-03-07').some((item) => item.id === 'hypl-ncca-winter'), false);
  assert.equal(itemsOnCalendarDay('2027-01-10', 'varun').some((item) => item.id === 'yuvan-jan-10'), false);
  assert.equal(TOURNAMENT_DEADLINES[0].calendar.kind, 'before-year');
  assert.deepEqual(itemsInMonth(2).map((item) => item.id), [
    'houston-presidents-day',
    'hypl-spring-super',
    'hypl-ncca-winter',
  ]);
  assert.equal(itemsInMonth(6).some((item) => item.id === 'afcl-2027'), true);
  assert.equal(itemsInMonth(1).some((item) => item.id === 'titans-u16-roster'), false);
});

test('default player filter follows the signed-in view', () => {
  assert.equal(defaultTournamentPlayer({ id: 'yuvan', role: 'kid' }, null), 'all');
  assert.equal(defaultTournamentPlayer({ id: 'ben', role: 'parent' }, null), 'all');
  assert.equal(defaultTournamentPlayer({ id: 'sangeetha', role: 'parent' }, 'varun'), 'varun');
});
