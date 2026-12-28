import { el } from './dom.js';
import {
  TOURNAMENT_AS_OF,
  TOURNAMENT_PLAYERS,
  defaultTournamentPlayer,
  groupedTournaments,
  playerLabel,
  statusMeta,
} from './tournaments.js';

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

  const groups = groupedTournaments(selected);
  if (!groups.length) {
    wrap.append(el('p', { class: 'empty' }, 'Nothing on the 2027 calendar for this player.'));
    host.replaceChildren(wrap);
    return;
  }

  for (const group of groups) {
    const section = el('section', {
      class: `tourn-group${group.id === 'conflicts' ? ' is-conflict' : ''}${group.id === 'deadlines' ? ' is-deadline' : ''}`,
      'data-testid': `tourn-group-${group.id}`,
    });
    section.append(el('h2', { class: 'tourn-group-title' }, group.label));
    for (const item of group.items) section.append(renderCard(item, ctx, selected));
    wrap.append(section);
  }
  host.replaceChildren(wrap);
}
