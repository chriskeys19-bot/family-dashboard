import { WEEKDAY_LABELS, buildMonthGrid, monthTitle } from './calendar.js';
import { el } from './dom.js';
import {
  TOURNAMENT_AS_OF,
  TOURNAMENT_MARKS,
  TOURNAMENT_PLAYERS,
  beforeYearItems,
  defaultTournamentPlayer,
  groupedTournaments,
  itemsOnCalendarDay,
  markForItem,
  monthNotes,
  playerLabel,
  startLabelOnDay,
  statusMeta,
} from './tournaments.js';

let layout = 'calendar';
let selectedISO = null;
let selectedItemId = null;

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

function dayLabel(iso, items) {
  const [y, m, d] = iso.split('-').map(Number);
  const when = `${monthTitle(y, m).replace(` ${y}`, '')} ${d}, ${y}`;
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
  const notes = monthNotes(month, playerId);
  for (const item of notes) {
    const mark = markForItem(item);
    card.append(el('button', {
      type: 'button',
      class: 'tourn-month-note',
      'data-testid': `tourn-month-note-${item.id}`,
      onclick: () => onPickItem(item.id, null),
    },
    el('i', { class: 'cal-dot', style: `background:${mark.color}`, 'aria-hidden': 'true' }),
    `${item.title} · ${item.when}`));
  }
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
  return card;
}

function renderDetail(ctx, playerId, items, heading) {
  const card = el('article', {
    class: 'card cal-detail tourn-detail',
    'data-testid': 'tourn-detail',
    'aria-live': 'polite',
  });
  card.append(el('p', { class: 'cal-kicker', 'data-testid': 'tourn-detail-heading' }, heading));
  if (!items.length) {
    card.append(el('p', { class: 'empty' }, 'Nothing marked this day.'));
    return card;
  }
  for (const item of items) {
    const start = selectedISO ? startLabelOnDay(item, selectedISO) : '';
    if (start) card.append(el('p', { class: 'event-when' }, start));
    card.append(renderCard(item, ctx, playerId));
  }
  return card;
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

function selectedItems(playerId) {
  if (selectedItemId) {
    const item = groupedTournaments(playerId)
      .flatMap((group) => group.items)
      .find((entry) => entry.id === selectedItemId);
    return item ? [item] : [];
  }
  if (selectedISO) return itemsOnCalendarDay(selectedISO, playerId);
  return [];
}

export function renderTournamentsView(ctx, host, { playerId, onPlayer } = {}) {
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

  const redraw = () => renderTournamentsView(ctx, host, { playerId: selected, onPlayer });
  const pickDay = (iso) => {
    selectedISO = iso;
    selectedItemId = null;
    redraw();
    host.querySelector('[data-testid="tourn-detail"]')?.scrollIntoView({ block: 'nearest' });
  };
  const pickItem = (itemId, iso) => {
    selectedItemId = itemId;
    selectedISO = iso;
    redraw();
    host.querySelector('[data-testid="tourn-detail"]')?.scrollIntoView({ block: 'nearest' });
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

  if (selectedISO || selectedItemId) {
    const items = selectedItems(selected);
    const heading = selectedItemId
      ? (items[0]?.title || 'Tournament details')
      : dayLabel(selectedISO, items).replace(/, nothing marked$/, '');
    wrap.append(renderDetail(ctx, selected, items, heading));
  } else {
    wrap.append(el('p', { class: 'empty', 'data-testid': 'tourn-detail-hint' },
      'Tap a marked day to see the full details.'));
  }

  host.replaceChildren(wrap);
}
