import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { boostForPerson, dayNumberFromISO } from '../site/js/boost.js';
import { summarizeFamily, summarizeWeek, weekRange } from '../site/js/week.js';
import { estimateLoggedMeal } from '../site/js/food-catalog.js';
import { sumPhotoItems } from '../site/js/photo-meal.js';
import { assembleJournal } from '../site/js/journal.js';
import { activityFactor, ageOn, goalWriteup, mifflinMale } from '../site/js/goal-note.js';
import { feetInchesToCm, formatHeight, hasMeasurementThisMonth, latestMeasurement } from '../site/js/measure.js';
import { buildRecap } from '../site/js/recap.js';
import { catchupOccurrences, catchupStart } from '../site/js/catchup.js';
import { eventTouchesDay, formatRangeLabel, getRange, zonedWallTime } from '../site/js/time.js';

const seed = JSON.parse(readFileSync('site/data/seed.json', 'utf8'));
const boost = JSON.parse(readFileSync('site/data/boost.json', 'utf8'));
const now = new Date('2026-10-30T17:00:00Z');

test('three-day window is Oct 30 through Nov 1 Pacific', () => {
  const range = getRange('3d', now);
  assert.equal(range.start.toISOString(), '2026-10-30T07:00:00.000Z');
  assert.equal(range.end.toISOString(), '2026-11-02T08:00:00.000Z');
  assert.equal(formatRangeLabel(range), 'Oct 30 – Nov 1');
});

test('week and month windows stay on the Pacific calendar', () => {
  assert.equal(formatRangeLabel(getRange('1w', now)), 'Oct 30 – Nov 5');
  assert.equal(formatRangeLabel(getRange('1m', now)), 'Oct 30 – Nov 29');
});

test('seed clocks match Pacific wall time, including the Nov 1 fallback', () => {
  assert.equal(zonedWallTime(2026, 11, 1, 7, 45).toISOString(), '2026-11-01T15:45:00.000Z');
  for (const event of seed.events) {
    for (const stamp of [event.starts_at, event.ends_at]) {
      const match = stamp.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
      const wall = zonedWallTime(+match[1], +match[2], +match[3], +match[4], +match[5]);
      assert.equal(wall.toISOString(), new Date(stamp).toISOString(), event.id);
    }
  }
});

test('seed skips Houston dates for practice, gym, and class', () => {
  const skip = new Set(seed.houston_skip);
  for (const event of seed.events) {
    if (!['cricket-practice', 'gym', 'academics'].includes(event.category_id)) continue;
    const day = event.starts_at.slice(0, 10);
    assert.equal(skip.has(day), false, event.id);
  }
  assert.equal(seed.events.filter((event) => event.category_id === 'tournament').length, 4);
  assert.equal(seed.events.filter((event) => event.notes === 'Details TBD.').length, 6);
  assert.ok(seed.events.some((event) => event.id === 'practice-cheetahs-2026-11-25'));
});

test('Nov 1 games overlap and Friday gym overlaps Blazers', () => {
  const nov1 = seed.events.filter((event) => event.starts_at.startsWith('2026-11-01'));
  const varun = nov1.filter((event) => event.people.includes('varun'));
  assert.equal(varun.length, 3);
  const friday = seed.events.filter((event) => event.id.endsWith('2026-10-30') && ['gym', 'cricket-practice'].includes(event.category_id));
  assert.equal(friday.length, 2);
  assert.equal(eventTouchesDay(friday[0].starts_at, friday[0].ends_at, '2026-10-30'), true);
});

test('daily picks do not repeat until the bank is used, and kids differ', () => {
  for (const [name, rows] of Object.entries(boost.lists)) {
    assert.ok(rows.length >= 120, name);
  }
  const yuvan = { id: 'yuvan', role: 'kid' };
  const varun = { id: 'varun', role: 'kid' };
  const seen = new Set();
  for (let i = 0; i < boost.lists.kid_quotes.length; i += 1) {
    const iso = dayToISO(i);
    const pick = boostForPerson(boost.lists, yuvan, iso).quote.text;
    assert.equal(seen.has(pick), false);
    seen.add(pick);
    assert.notEqual(pick, boostForPerson(boost.lists, varun, iso).quote.text);
    assert.notEqual(
      boostForPerson(boost.lists, yuvan, iso).joke.text,
      boostForPerson(boost.lists, varun, iso).joke.text,
    );
  }
});

test('yesterday recap suggests meals and practice without piling on', () => {
  const person = { id: 'yuvan', role: 'kid' };
  const practice = {
    id: 'practice-1',
    people: ['yuvan'],
    status: 'confirmed',
    category_id: 'cricket-practice',
    title: 'Blazers',
    starts_at: '2026-10-30T18:00:00-07:00',
    ends_at: '2026-10-30T21:15:00-07:00',
  };
  const empty = buildRecap({
    person, events: [], nutrition: [], training: [], completions: [], todayISO: '2026-10-30',
  });
  assert.match(empty.suggestions.join(' '), /No meals/);
  assert.equal(empty.suggestions.length <= 2, true);
  const missed = buildRecap({
    person, events: [practice], nutrition: [], training: [], completions: [], todayISO: '2026-10-31',
  });
  assert.equal(missed.missedEvents.length, 1);
  assert.match(missed.suggestions[0], /Practice/);
  const done = buildRecap({
    person,
    events: [practice],
    nutrition: [{ person_id: 'yuvan', eaten_at: '2026-10-30T16:00:00-07:00', source: 'fdc', protein_g: 50, calories: 400 }],
    training: [{ person_id: 'yuvan', trained_on: '2026-10-30', session_type: 'easy' }],
    completions: [{ person_id: 'yuvan', item_type: 'event', item_id: 'practice-1', occurrence_on: '2026-10-30', completed_at: '2026-10-30T22:00:00Z' }],
    todayISO: '2026-10-31',
  });
  assert.equal(done.missedCount, 0);
  assert.match(done.suggestions[0], /solid day/);
});

test('photo item edits recompute the estimate', () => {
  const totals = sumPhotoItems([
    { calories: 250, protein_g: 4, carbs_g: 45, fat_g: 0.4 },
    { calories: 180, protein_g: 9, carbs_g: 22, fat_g: 6 },
  ]);
  assert.equal(totals.calories, 430);
  assert.equal(dayNumberFromISO('2026-01-01'), 0);
});

test('journal export packs one Pacific day including the recap', () => {
  const person = { id: 'yuvan', name: 'Yuvan', role: 'kid' };
  const journal = assembleJournal({
    person,
    date: '2026-10-30',
    events: [],
    completions: [
      { person_id: 'yuvan', item_type: 'event', item_id: 'a', occurrence_on: '2026-10-30', completed_at: '2026-10-31T03:00:00Z' },
      { person_id: 'yuvan', item_type: 'event', item_id: 'b', occurrence_on: '2026-10-31', completed_at: '2026-10-31T18:00:00Z' },
    ],
    reflections: [{ person_id: 'yuvan', event_id: 'a', occurrence_on: '2026-10-30', kind: 'practice', focus: ['batting'], feel: 5, duration_minutes: 90 }],
    training: [{ person_id: 'yuvan', trained_on: '2026-10-30', session_type: 'easy', feel: 4 }],
    nutrition: [{ person_id: 'yuvan', eaten_at: '2026-10-30T18:00:00-07:00', source: 'fdc', calories: 400, protein_g: 20, carbs_g: 40, fat_g: 10 }],
    notes: [{ person_id: 'yuvan', body: 'hello', created_at: '2026-10-30T20:00:00-07:00' }],
    needs: [{ person_id: 'yuvan', item: 'grips', created_at: '2026-10-30T20:00:00-07:00', updated_at: '2026-10-30T20:00:00-07:00' }],
  });
  assert.equal(journal.completions.length, 1);
  assert.equal(journal.reflections.length, 1);
  assert.deepEqual(journal.practice_mentions, ['Practiced 1.5 hr.']);
  assert.equal(journal.runs.length, 1);
  assert.equal(journal.meals.length, 1);
  assert.equal(journal.meal_totals.calories, 400);
  assert.equal(journal.daily_totals.protein_g, 20);
  assert.equal(journal.daily_totals.approximate, true);
  assert.equal(journal.meal_totals.approximate, true);
  assert.equal(journal.notes[0].body, 'hello');
  assert.equal(journal.needs[0].item, 'grips');
  assert.equal(journal.recap.yesterday, '2026-10-30');
  assert.equal(journal.timezone, 'America/Los_Angeles');
});

test('a week is Sunday through Saturday and counts checked cricket, gym, and runs', () => {
  const range = weekRange('2026-10-30');
  assert.deepEqual(range, { start: '2026-10-25', end: '2026-10-31' });
  assert.equal(weekRange('2026-11-01').start, '2026-11-01');
  const person = { id: 'yuvan', name: 'Yuvan', weight_kg: 40 };
  const events = [
    { id: 'practice', category_id: 'cricket-practice', status: 'confirmed', people: ['yuvan'], starts_at: '2026-10-30T18:00:00-07:00', ends_at: '2026-10-30T21:15:00-07:00' },
    { id: 'game', category_id: 'cricket-games', status: 'confirmed', people: ['yuvan'], starts_at: '2026-10-31T08:00:00-07:00', ends_at: '2026-10-31T12:00:00-07:00' },
    { id: 'gym', category_id: 'gym', status: 'confirmed', people: ['yuvan'], starts_at: '2026-10-30T18:15:00-07:00', ends_at: '2026-10-30T19:30:00-07:00' },
  ];
  const summary = summarizeWeek({
    person,
    events,
    completions: [
      { person_id: 'yuvan', item_type: 'event', item_id: 'practice', occurrence_on: '2026-10-30', completed_at: '2026-10-30T19:00:00-07:00' },
      { person_id: 'yuvan', item_type: 'event', item_id: 'gym', occurrence_on: '2026-10-30', completed_at: '2026-10-30T19:30:00-07:00' },
    ],
    reflections: [{ person_id: 'yuvan', event_id: 'practice', occurrence_on: '2026-10-30', kind: 'practice', duration_minutes: 30, learned: 'kept my head still' }],
    training: [{ person_id: 'yuvan', trained_on: '2026-10-30', distance_m: 5000, duration_seconds: 1800, session_type: 'easy' }],
    nutrition: [{ person_id: 'yuvan', eaten_at: '2026-10-30T18:00:00-07:00', source: 'fdc', calories: 780, protein_g: 20 }],
    range,
  });
  assert.equal(summary.cricket_minutes, 30);
  assert.equal(summary.days.length, 7);
  assert.equal(summary.days[5].date, '2026-10-30');
  assert.equal(summary.days[5].cricket, 30);
  assert.equal(summary.days[5].gym, 75);
  assert.equal(summary.days[5].eaten, 780);
  assert.ok(summary.days[5].run > 0);
  assert.equal(summary.gym_sessions, 1);
  assert.equal(summary.gym_minutes, 75);
  assert.equal(summary.miles_run, 3.1);
  assert.equal(summary.calories_eaten, 780);
  assert.equal(summary.protein_g, 20);
  assert.equal(summary.calories_burned, 701);
  assert.equal(summary.highlights.best_reflection.text, 'kept my head still');
  assert.equal(summary.highlights.longest_run.miles, 3.1);
  const family = summarizeFamily([summary, { ...summary, person_id: 'varun', name: 'Varun', cricket_minutes: 0, miles_run: 0, gym_sessions: 0, gym_minutes: 0, calories_eaten: 0, protein_g: 0, calories_burned: 0, highlights: { best_reflection: null, longest_run: null } }]);
  assert.equal(family.cricket_minutes, 30);
  assert.equal(family.calories_eaten, 780);
});

test('yesterday write-up uses teen fuel targets without body talk', () => {
  assert.equal(ageOn('2012-01-15', '2026-10-29'), 14);
  assert.equal(ageOn('2013-06-15', '2026-10-29'), 13);
  const yuvanBmr = mifflinMale(59, 176.5, 14);
  assert.ok(yuvanBmr > 1400 && yuvanBmr < 1900);
  assert.equal(activityFactor(0), 1.4);
  assert.equal(activityFactor(500), 1.7);
  const note = goalWriteup({
    person: { id: 'yuvan', name: 'Yuvan', weight_kg: 59 },
    events: [],
    completions: [],
    reflections: [],
    training: [{ person_id: 'yuvan', trained_on: '2026-10-29', distance_m: 3000, duration_seconds: 1200, session_type: 'easy' }],
    nutrition: [{ person_id: 'yuvan', eaten_at: '2026-10-29T18:00:00-07:00', source: 'fdc', calories: 1800, protein_g: 40 }],
    todayISO: '2026-10-30',
  });
  assert.match(note.text, /1800 kcal/);
  assert.match(note.text, /40 g of protein/);
  assert.match(note.text, /cricket and running/i);
  assert.match(note.text, /run/);
  assert.doesNotMatch(note.text, /weight|lb|skinny|fat|loss/i);
  const sentences = note.text.split(/(?<=\.)\s+/);
  assert.ok(sentences.length >= 2 && sentences.length <= 4);
  assert.equal(goalWriteup({ person: { id: 'ben', name: 'Ben' }, todayISO: '2026-10-30' }), null);
  const taller = goalWriteup({
    person: { id: 'yuvan', name: 'Yuvan', weight_kg: 59, height_cm: 190 },
    events: [],
    completions: [],
    reflections: [],
    training: [{ person_id: 'yuvan', trained_on: '2026-10-29', distance_m: 3000, duration_seconds: 1200, session_type: 'easy' }],
    nutrition: [{ person_id: 'yuvan', eaten_at: '2026-10-29T18:00:00-07:00', source: 'fdc', calories: 1800, protein_g: 40 }],
    todayISO: '2026-10-30',
  });
  assert.ok(taller.needKcal > note.needKcal);
  assert.doesNotMatch(taller.text, /weight|lb|skinny|fat|loss/i);
});

test('a check-in stores height in centimeters and the latest row wins', () => {
  assert.equal(feetInchesToCm(5, 6), 167.6);
  assert.equal(formatHeight(167.6), '5 ft 6 in');
  const rows = [
    { person_id: 'yuvan', measured_on: '2026-09-02', height_cm: 176, created_at: '2026-09-02T12:00:00Z' },
    { person_id: 'yuvan', measured_on: '2026-10-30', height_cm: 177.8, created_at: '2026-10-30T12:00:00Z' },
    { person_id: 'varun', measured_on: '2026-10-01', height_cm: 165, created_at: '2026-10-01T12:00:00Z' },
  ];
  assert.equal(latestMeasurement(rows, 'yuvan').height_cm, 177.8);
  assert.equal(hasMeasurementThisMonth(rows, 'yuvan', '2026-10-30'), true);
  assert.equal(hasMeasurementThisMonth(rows, 'varun', '2026-11-01'), false);
  assert.equal(latestMeasurement(rows, 'ben'), null);
});

test('oct 30 meal estimates stay one serving each', () => {
  const yuvan = estimateLoggedMeal('pulao, curd rice with chicken, McDonald’s snack wrap, McChicken, chocolate shake');
  assert.equal(yuvan.items.length, 5);
  assert.equal(yuvan.items.every((item) => item.known), true);
  assert.equal(yuvan.calories, 2220);
  assert.equal(yuvan.protein_g, 83);
  const varun = estimateLoggedMeal("McDonald's");
  assert.equal(varun.items.length, 1);
  assert.equal(varun.calories, 780);
  assert.equal(varun.protein_g, 20);
  assert.ok(varun.calories < 1200);
});

test('catch-up keeps seven days of cricket and one row per tournament day', () => {
  assert.equal(catchupStart('2026-11-08'), '2026-11-01');
  const onNov8 = catchupOccurrences({
    personId: 'yuvan',
    events: seed.events,
    reflections: [],
    todayISO: '2026-11-08',
  });
  const ids = onNov8.pending.map((row) => `${row.event.id}@${row.occurrenceOn}`);
  assert.ok(ids.includes('game-2026-11-01-yuvan-indus-conquest-vs-strikers-white@2026-11-01'));
  assert.equal(ids.some((id) => id.includes('2026-10-31') || id.includes('2026-10-30')), false);
  assert.equal(onNov8.pending.some((row) => row.event.people?.length === 1 && row.event.people[0] === 'varun'), false);

  const onNov22 = catchupOccurrences({
    personId: 'yuvan',
    events: seed.events,
    reflections: [{
      person_id: 'yuvan',
      event_id: 'tourn-2026-11-21-yuvan-amlca-u15-top-8-msca-blazers',
      occurrence_on: '2026-11-21',
    }],
    todayISO: '2026-11-22',
  });
  const tourn = onNov22.pending
    .filter((row) => row.event.category_id === 'tournament')
    .map((row) => row.occurrenceOn);
  assert.deepEqual(tourn, ['2026-11-22']);
  assert.equal(onNov22.noted.some((row) => row.occurrenceOn === '2026-11-21' && row.event.category_id === 'tournament'), true);
  assert.equal(onNov22.pending.some((row) => row.occurrenceOn === '2026-11-23'), false);
  assert.equal(onNov22.pending.some((row) => row.event.id.startsWith('tourn-2026-11-21-varun')), false);
});

test('the public site folder has no family photos', () => {
  const banned = [];
  walk('site', (file) => {
    if (/\.(jpe?g|png|webp|gif|heic)$/i.test(file) || /rushmore|family-banner/i.test(file)) banned.push(file);
  });
  assert.deepEqual(banned, []);
  const css = readFileSync('site/css/app.css', 'utf8');
  assert.match(css, /aspect-ratio:\s*3\s*\/\s*4/);
  assert.match(css, /max-height:\s*70vh/);
  assert.match(css, /object-position:\s*center top/);
});

function dayToISO(dayNumber) {
  const dt = new Date(Date.UTC(2026, 0, 1 + dayNumber));
  return dt.toISOString().slice(0, 10);
}

function walk(dir, visit) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, visit);
    else visit(path);
  }
}
