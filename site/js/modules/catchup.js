import { catchupOccurrences } from '../catchup.js';
import { el } from '../dom.js';
import { openReflection } from '../reflection.js';
import { registerModule } from '../registry.js';
import { formatISODate, formatISOWeekday } from '../time.js';

function categoryLabel(ctx, id) {
  return ctx.categories.find((category) => category.id === id)?.label || id;
}

function specFor(personId, event, occurrenceOn) {
  return {
    personId,
    itemType: 'event',
    itemId: event.id,
    occurrenceOn,
    categoryId: event.category_id,
    label: event.title,
  };
}

function pendingButton(ctx, row) {
  const label = categoryLabel(ctx, row.event.category_id);
  const when = formatISOWeekday(row.occurrenceOn);
  return el('button', {
    type: 'button',
    class: 'catch-row',
    'data-testid': `catchup-row-${row.event.id}-${row.occurrenceOn}`,
    onclick: () => openReflection(ctx, specFor(ctx.profile.id, row.event, row.occurrenceOn)),
  },
  el('span', { class: 'catch-row-date' }, when),
  el('span', { class: 'catch-row-title' }, row.event.title),
  el('span', { class: 'catch-row-cat' }, label));
}

function notedRow(ctx, row) {
  const label = categoryLabel(ctx, row.event.category_id);
  const when = formatISOWeekday(row.occurrenceOn);
  return el('div', {
    class: 'catch-row catch-row-noted',
    'data-testid': `catchup-noted-${row.event.id}-${row.occurrenceOn}`,
  },
  el('div', { class: 'catch-row-copy' },
    el('span', { class: 'catch-row-date' }, when),
    el('span', { class: 'catch-row-title' }, row.event.title),
    el('span', { class: 'catch-row-cat' }, label)),
  el('button', {
    type: 'button',
    class: 'btn ghost',
    'data-testid': `catchup-edit-${row.event.id}-${row.occurrenceOn}`,
    onclick: () => openReflection(ctx, specFor(ctx.profile.id, row.event, row.occurrenceOn), row.reflection),
  }, 'Edit'));
}

registerModule({
  id: 'catchup',
  label: 'Reflect on recent games',
  dataTable: 'session_reflections',
  placement: 'day',
  sortOrder: 2,
  renderEntryForm() {
    return null;
  },
  render(ctx, host) {
    if (ctx.profile?.role !== 'kid') return;
    const { pending, noted } = catchupOccurrences({
      personId: ctx.profile.id,
      events: ctx.events,
      reflections: ctx.reflections,
      todayISO: formatISODate(ctx.now),
    });
    if (!pending.length && !noted.length) return;
    if (pending.length) {
      const list = el('div', { class: 'stack', 'data-testid': 'catchup-list' });
      for (const row of pending) list.append(pendingButton(ctx, row));
      host.append(list);
    }
    if (noted.length) {
      const list = el('div', { class: 'stack', 'data-testid': 'catchup-noted' });
      list.append(el('p', { class: 'field-label' }, 'Already noted'));
      for (const row of noted) list.append(notedRow(ctx, row));
      host.append(list);
    }
  },
});
