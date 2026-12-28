import { WEEKDAY_LABELS, buildMonthGrid, monthTitle } from './calendar.js';
import { el } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';
import {
  TOURNAMENT_AS_OF,
  TOURNAMENT_MARKS,
  TOURNAMENT_PLAYERS,
  beforeYearItems,
  defaultTournamentPlayer,
  groupedTournaments,
  itemsInMonth,
  itemsOnCalendarDay,
  markForItem,
  playerLabel,
  startLabelOnDay,
  statusMeta,
} from './tournaments.js';

let layout = 'calendar';
let selectedISO = null;

function peopleLine(item, people) {
  const label = item.family || !item.people?.length ? 'Family' : playerLabel(item.people, people);
  const row = el('div', { class: 'people tourn-people' });
  if (item.family || !item.people?.length) {
    row.append(el('span', { class: 'person' }, 'Family'));
    return row;
  }
  for (const id of item.people) {
    const person = people.find((entry) => entry.id === id);
    const name = person?.name || id;
    row.append(el('span', { class: 'person' },
      el('span', { class: `avatar person-${id}` }, name.slice(0, 1).toUpperCase()),
      name));
  }
  row.setAttribute('aria-label', label);
  return row;
}

function relevanceNote(item, ctx, playerId) {
  const viewer = ctx.profile;
  if (playerId !== 'all') return null;
  if (viewer?.role === 'kid' && item.people?.includes(viewer.id)) {
    return el('p', { class: 'tourn-for-you', 'data-testid': `tourn-for-you-${item.id}` }, `For ${viewer.name}`);
  }
  return null;
}

function conflictDays(item, playerId) {
  if (!item.days?.length) return null;
  const list = el('ul', { class: 'tourn-conflict-days' });
  for (const day of item.days) {
    const hit = playerId === 'all' || day.people.includes(playerId);
    list.append(el('li', {
      class: hit ? 'is-hit' : '',
      'data-people': day.people.join(','),
    }, `${day.date}: ${day.note}`));
  }
  return list;
}

function renderCard(item, ctx, playerId) {
  const status = statusMeta(item.status);
  const relevant = playerId !== 'all' && item.people?.includes(playerId);
  const kidHit = ctx.profile?.role === 'kid' && item.people?.includes(ctx.profile.id);
  const classes = ['card', 'tourn-card'];
  if (item.status === 'conflict') classes.push('is-conflict');
  if (item.group === 'deadlines') classes.push('is-deadline');
  if (relevant || kidHit) classes.push('is-relevant');
  const card = el('article', {
    class: classes.join(' '),
    'data-testid': `tourn-${item.id}`,
    'data-status': item.status,
    'data-people': (item.people || []).join(','),
    'data-family': item.family ? 'true' : 'false',
    'data-relevant': relevant || kidHit ? 'true' : 'false',
  });
  card.append(el('p', { class: 'event-when' }, item.when));
  card.append(el('h3', { class: 'event-title' }, item.title));
  if (item.location) card.append(el('p', { class: 'event-where' }, item.location));
  const meta = el('div', { class: 'event-meta' });
  meta.append(peopleLine(item, ctx.people));
  meta.append(el('span', { class: `badge badge-${status.id}` }, status.label));
  card.append(meta);
  const note = relevanceNote(item, ctx, playerId);
  if (note) card.append(note);
  for (const line of item.details || []) {
    if (line === item.title) continue;
    card.append(el('p', { class: 'event-notes' }, line));
  }
  const days = conflictDays(item, playerId);
  if (days) card.append(days);
  return card;
}

function dateHeading(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${monthTitle(y, m).replace(` ${y}`, '')} ${d}, ${y}`;
}

function dayLabel(iso, items) {
  const when = dateHeading(iso);
  if (!items.length) return `${when}, nothing marked`;
  return `${when}, ${items.map((item) => item.title).join(', ')}`;
}

function spanRole(item, iso) {
  const spans = item.calendar?.spans;
  if (!spans) return item.calendar?.kind === 'starts' ? 'is-start' : 'is-single';
  for (const [start, end] of spans) {
    if (iso < start || iso > end) continue;
    if (start === end) return 'is-single';
    if (iso === start) return 'is-start';
    if (iso === end) return 'is-end';
    return 'is-mid';
  }
  return 'is-single';
}

function renderYearMonth(month, playerId, onPickDay, onPickItem) {
  const card = el('section', {
    class: 'cal tourn-month',
    'data-testid': `tourn-month-${month}`,
  });
  card.append(el('h3', { class: 'cal-title' }, monthTitle(2027, month)));
  const grid = el('div', {
    class: 'cal-grid tourn-year-grid',
    role: 'grid',
    'aria-label': monthTitle(2027, month),
  });
  for (const label of WEEKDAY_LABELS) {
    grid.append(el('div', { class: 'cal-dow', role: 'columnheader' }, label));
  }
  for (const cell of buildMonthGrid(2027, month)) {
    const items = cell.inMonth ? itemsOnCalendarDay(cell.iso, playerId) : [];
    const bars = el('span', { class: 'tourn-bars', 'aria-hidden': 'true' });
    for (const item of items.slice(0, 4)) {
      const mark = markForItem(item);
      bars.append(el('i', {
        class: `tourn-bar ${spanRole(item, cell.iso)}`,
        style: `background:${mark.color}`,
        'data-mark': mark.id,
        'data-item': item.id,
      }));
    }
    const classes = ['cal-day', 'tourn-day'];
    if (!cell.inMonth) classes.push('is-outside');
    if (cell.iso === selectedISO) classes.push('is-selected');
    if (items.length) classes.push('is-marked');
    grid.append(el('button', {
      type: 'button',
      class: classes.join(' '),
      role: 'gridcell',
      disabled: !cell.inMonth,
      'aria-pressed': cell.iso === selectedISO ? 'true' : 'false',
      'aria-label': cell.inMonth ? dayLabel(cell.iso, items) : undefined,
      'data-testid': cell.inMonth ? `tourn-day-${cell.iso}` : null,
      'data-marks': items.map((item) => markForItem(item).id).join(','),
      onclick: cell.inMonth ? () => onPickDay(cell.iso) : null,
    },
    el('span', { class: 'cal-num' }, String(cell.day)),
    bars));
  }
  card.append(grid);
  const list = el('div', { class: 'tourn-month-events', 'data-testid': `tourn-month-events-${month}` });
  const rows = itemsInMonth(month, playerId);
  if (!rows.length) {
    list.append(el('p', { class: 'tourn-month-empty' }, 'No dated events'));
  }
  for (const item of rows) {
    const mark = markForItem(item);
    list.append(el('button', {
      type: 'button',
      class: 'tourn-month-event',
      'data-testid': `tourn-month-event-${month}-${item.id}`,
      onclick: () => onPickItem(item),
    },
    el('i', { class: 'cal-dot', style: `background:${mark.color}`, 'aria-hidden': 'true' }),
    el('span', { class: 'tourn-month-event-copy' },
      el('span', { class: 'tourn-month-event-name' }, item.title),
      el('span', { class: 'tourn-month-event-when' }, item.when))));
  }
  card.append(list);
  return card;
}

function openDetails(ctx, playerId, items, heading, iso = null) {
  selectedISO = iso;
  openSheet({
    title: heading,
    placement: 'bottom',
    testid: 'tourn-detail',
    render(body) {
      body.classList.add('tourn-detail');
      if (!items.length) {
        body.append(el('p', { class: 'empty' }, 'Nothing marked this day.'));
        return;
      }
      for (const item of items) {
        const start = iso ? startLabelOnDay(item, iso) : '';
        if (start) body.append(el('p', { class: 'event-when' }, start));
        body.append(renderCard(item, ctx, playerId));
      }
    },
  });
}

function renderList(ctx, playerId) {
  const wrap = el('div', { class: 'tourn-list', 'data-testid': 'tournaments-list' });
  const groups = groupedTournaments(playerId);
  if (!groups.length) {
    wrap.append(el('p', { class: 'empty' }, 'Nothing on the 2027 calendar for this player.'));
    return wrap;
  }
  for (const group of groups) {
    const section = el('section', {
      class: `tourn-group${group.id === 'conflicts' ? ' is-conflict' : ''}${group.id === 'deadlines' ? ' is-deadline' : ''}`,
      'data-testid': `tourn-group-${group.id}`,
    });
    section.append(el('h2', { class: 'tourn-group-title' }, group.label));
    for (const item of group.items) section.append(renderCard(item, ctx, playerId));
    wrap.append(section);
  }
  return wrap;
}

export function renderTournamentsView(ctx, host, { playerId, onPlayer } = {}) {
  closeSheet();
  const selected = playerId || defaultTournamentPlayer(ctx.profile, ctx.focusPersonId);
  const wrap = el('div', { class: 'tourn', 'data-testid': 'tournaments-view' });
  wrap.append(el('p', { class: 'lede tourn-asof', 'data-testid': 'tournaments-asof' },
    `Thomas Tournament Calendar. Details verified as of ${TOURNAMENT_AS_OF}.`));

  const filters = el('div', {
    class: 'segment tourn-filters',
    role: 'group',
    'aria-label': 'Player',
    'data-testid': 'tournament-player-tabs',
  });
  for (const option of TOURNAMENT_PLAYERS) {
    const on = option.id === selected;
    filters.append(el('button', {
      type: 'button',
      class: on ? 'is-on' : '',
      'aria-pressed': on ? 'true' : 'false',
      'data-testid': `tourn-player-${option.id}`,
      onclick: () => onPlayer?.(option.id),
    }, option.label));
  }
  wrap.append(filters);

  const layoutTabs = el('div', {
    class: 'segment tourn-filters',
    role: 'group',
    'aria-label': 'Tournament layout',
    'data-testid': 'tournament-layout-tabs',
  });
  for (const option of [{ id: 'calendar', label: 'Calendar' }, { id: 'list', label: 'List' }]) {
    const on = layout === option.id;
    layoutTabs.append(el('button', {
      type: 'button',
      class: on ? 'is-on' : '',
      'aria-pressed': on ? 'true' : 'false',
      'data-testid': `tourn-layout-${option.id}`,
      onclick: () => {
        layout = option.id;
        renderTournamentsView(ctx, host, { playerId: selected, onPlayer });
      },
    }, option.label));
  }
  wrap.append(layoutTabs);

  const prior = beforeYearItems(selected);
  if (prior.length) {
    const block = el('section', { class: 'tourn-prior', 'data-testid': 'tourn-before-year' });
    block.append(el('h2', { class: 'tourn-group-title' }, 'Before 2027'));
    for (const item of prior) block.append(renderCard(item, ctx, selected));
    wrap.append(block);
  }

  const pickDay = (iso) => {
    selectedISO = iso;
    for (const day of host.querySelectorAll('.tourn-day')) {
      const on = day.getAttribute('data-testid') === `tourn-day-${iso}`;
      day.classList.toggle('is-selected', on);
      day.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    openDetails(ctx, selected, itemsOnCalendarDay(iso, selected), dateHeading(iso), iso);
  };
  const pickItem = (item) => {
    openDetails(ctx, selected, [item], item.when, null);
  };

  if (layout === 'list') {
    wrap.append(renderList(ctx, selected));
    host.replaceChildren(wrap);
    return;
  }

  const legend = el('ul', { class: 'cal-legend', 'data-testid': 'tourn-legend' });
  for (const mark of TOURNAMENT_MARKS) {
    legend.append(el('li', {},
      el('i', { class: 'cal-dot', style: `background:${mark.color}`, 'aria-hidden': 'true' }),
      mark.label));
  }
  wrap.append(legend);

  const year = el('div', { class: 'tourn-year', 'data-testid': 'tourn-year' });
  for (let month = 1; month <= 12; month += 1) {
    year.append(renderYearMonth(month, selected, pickDay, pickItem));
  }
  wrap.append(year);
  wrap.append(el('p', { class: 'empty', 'data-testid': 'tourn-detail-hint' },
    'Tap a day or event name to see the full details.'));

  host.replaceChildren(wrap);
}
