import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const DEMO_CONFIG = `
export const CONFIG = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', DEMO_PASSWORD: 'family' };
export function isDemoMode() { return true; }
`;

const PAST_GAME = 'game-2026-11-01-yuvan-indus-conquest-vs-strikers-white';
const ALL_DAY_GAME = 'game-2026-12-20-yuvan-tbd';
const PAST_DAY = '2026-11-01';
const ALL_DAY = '2026-12-20';
const TODAY = new Date('2026-12-28T18:00:00Z');
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

test.beforeEach(async ({ page }) => {
  await page.route('**/js/config.js', (route) => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: DEMO_CONFIG,
  }));
});

async function openBoard(page, profile, time = TODAY) {
  await page.clock.install({ time });
  await page.goto('/');
  await page.getByLabel('Password').fill('family');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByTestId(`profile-${profile}`).click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
  await expect(page.getByTestId('calendar')).toBeVisible();
}

async function expand(page, id) {
  const toggle = page.getByTestId(`toggle-${id}`);
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

async function openMonthDay(page, iso) {
  const [year, month] = iso.split('-').map(Number);
  const title = page.getByTestId('calendar-title');
  for (let i = 0; i < 14; i += 1) {
    const text = (await title.textContent()) || '';
    const [monthName, yearText] = text.split(' ');
    const currentMonth = MONTHS.indexOf(monthName) + 1;
    const currentYear = Number(yearText);
    const delta = (year - currentYear) * 12 + (month - currentMonth);
    if (delta === 0) break;
    await page.getByTestId(delta < 0 ? 'calendar-prev' : 'calendar-next').click();
  }
  await expect(title).toHaveText(`${MONTHS[month - 1]} ${year}`);
  const day = page.getByTestId(`calendar-day-${iso}`);
  await day.scrollIntoViewIfNeeded();
  if ((await day.getAttribute('aria-pressed')) !== 'true') await day.click();
  await expect(page.getByTestId('calendar-detail-date')).toBeVisible();
}

async function saveGameNote(page, learned) {
  const sheet = page.getByTestId('reflection-sheet');
  await expect(sheet.getByRole('heading', { name: 'Game note' })).toBeVisible();
  await sheet.getByLabel('Key things you learned').fill(learned);
  await sheet.getByTestId('reflection-save').click();
  await expect(sheet).toHaveCount(0);
}

async function noHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    const detail = document.querySelector('[data-testid="calendar-detail"]');
    const calendar = document.querySelector('[data-testid="calendar"]');
    return {
      page: root.scrollWidth > root.clientWidth + 1,
      detail: detail ? detail.scrollWidth > detail.clientWidth + 1 : false,
      calendar: calendar ? calendar.scrollWidth > calendar.clientWidth + 1 : false,
    };
  });
  expect(overflow.page).toBe(false);
  expect(overflow.detail).toBe(false);
  expect(overflow.calendar).toBe(false);
}

async function shotDetail(page, name) {
  const dir = join('artifacts', 'screenshots', test.info().project.name);
  mkdirSync(dir, { recursive: true });
  const detail = page.getByTestId('calendar-detail');
  await detail.scrollIntoViewIfNeeded();
  await detail.screenshot({ path: join(dir, `${name}.png`) });
}

test('kid can add and edit a past game reflection from the month calendar day view', async ({ page }) => {
  test.setTimeout(90000);
  await openBoard(page, 'yuvan');
  await expect(page.getByTestId('calendar-title')).toHaveText('December 2026');

  await expand(page, 'catchup');
  await expect(page.getByTestId('catchup-list')).toBeVisible();
  await expect(page.getByTestId(`catchup-row-${PAST_GAME}-${PAST_DAY}`)).toHaveCount(0);
  await expect(page.getByTestId(`catchup-row-${ALL_DAY_GAME}-${ALL_DAY}`)).toHaveCount(0);

  await openMonthDay(page, PAST_DAY);
  const game = page.getByTestId(`calendar-event-${PAST_GAME}`);
  await expect(game).toContainText('Indus Conquest vs Strikers White');
  await expect(page.getByTestId(`calendar-event-notes-${PAST_GAME}`)).toHaveText('Game window includes 1 hour warm-up.');
  await expect(page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toHaveText('Add reflection');
  await shotDetail(page, 'calendar-past-game-notes');

  await page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`).click();
  await expect(page.getByTestId('reflection-sheet').getByTestId('reflection-lede')).toHaveText('Indus Conquest vs Strikers White');
  await page.screenshot({
    path: join('artifacts', 'screenshots', test.info().project.name, 'calendar-past-game-reflection-form.png'),
  });
  await saveGameNote(page, 'played through the line');

  await expect(page.getByTestId(`calendar-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toContainText('played through the line');
  await expect(page.getByTestId(`calendar-edit-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toHaveText('Edit reflection');
  await shotDetail(page, 'calendar-past-game-saved-reflection');

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('homeboard.demo.v1')));
  const completion = saved.completions.find((row) => row.person_id === 'yuvan'
    && row.item_id === PAST_GAME
    && row.occurrence_on === PAST_DAY);
  expect(completion?.item_type).toBe('event');
  expect(completion?.completed_at).toBeTruthy();
  const note = saved.reflections.find((row) => row.person_id === 'yuvan'
    && row.event_id === PAST_GAME
    && row.occurrence_on === PAST_DAY);
  expect(note?.kind).toBe('game');
  expect(note?.learned).toBe('played through the line');
  expect(note?.completion_id).toBe(completion.id);

  await page.getByTestId(`calendar-edit-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`).click();
  await expect(page.getByTestId('reflection-sheet').getByLabel('Key things you learned')).toHaveValue('played through the line');
  await saveGameNote(page, 'watched the ball longer');
  await expect(page.getByTestId(`calendar-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toContainText('watched the ball longer');

  await page.getByTestId('switch-profile').click();
  await page.getByTestId('profile-varun').click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
  await openMonthDay(page, PAST_DAY);
  await expect(page.getByTestId(`calendar-event-${PAST_GAME}`)).toHaveCount(0);
  await expect(page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toHaveCount(0);
});

test('parents see a saved calendar reflection read-only and family filters still work', async ({ page }) => {
  test.setTimeout(90000);
  await openBoard(page, 'yuvan');
  await openMonthDay(page, PAST_DAY);
  await page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`).click();
  await saveGameNote(page, 'watched the ball longer');

  await page.getByTestId('switch-profile').click();
  await page.getByTestId('profile-ben').click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
  await expect(page.getByTestId('module-catchup')).toHaveCount(0);
  await openMonthDay(page, PAST_DAY);
  await expect(page.getByTestId(`calendar-event-notes-${PAST_GAME}`)).toHaveText('Game window includes 1 hour warm-up.');
  await expect(page.getByTestId(`calendar-reflect-${PAST_GAME}-yuvan-${PAST_DAY}`)).toContainText("Yuvan's reflection");
  await expect(page.getByTestId(`calendar-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toContainText('watched the ball longer');
  await expect(page.getByTestId(`calendar-edit-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toHaveCount(0);
  await expect(page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toHaveCount(0);
  await shotDetail(page, 'calendar-past-game-parent-reflection');

  await page.getByTestId('tab-yuvan').click();
  await openMonthDay(page, PAST_DAY);
  await expect(page.getByTestId(`calendar-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toContainText('watched the ball longer');
  await page.getByTestId('tab-varun').click();
  await openMonthDay(page, PAST_DAY);
  await expect(page.getByTestId(`calendar-event-${PAST_GAME}`)).toHaveCount(0);
  await page.getByTestId('tab-all').click();
  await openMonthDay(page, PAST_DAY);
  await expect(page.getByTestId(`calendar-event-${PAST_GAME}`)).toBeVisible();
});

test('all-day games stay on the Pacific date and accept a calendar reflection', async ({ page }) => {
  test.setTimeout(90000);
  await openBoard(page, 'yuvan');

  await page.getByTestId('view-tournaments').click();
  await expect(page.getByTestId('tournaments-view')).toBeVisible();
  await page.getByTestId('view-home').click();
  await expect(page.getByTestId('calendar')).toBeVisible();

  await openMonthDay(page, ALL_DAY);
  const game = page.getByTestId(`calendar-event-${ALL_DAY_GAME}`);
  await expect(game).toContainText('All day');
  await expect(game).toContainText('Game day (details TBD)');
  await expect(page.getByTestId(`calendar-event-notes-${ALL_DAY_GAME}`)).toHaveText('Details TBD.');
  await expect(page.getByTestId(`calendar-add-reflection-${ALL_DAY_GAME}-yuvan-${ALL_DAY}`)).toBeVisible();

  await page.getByTestId(`calendar-add-reflection-${ALL_DAY_GAME}-yuvan-${ALL_DAY}`).click();
  await saveGameNote(page, 'kept my head still');
  await expect(page.getByTestId(`calendar-reflection-${ALL_DAY_GAME}-yuvan-${ALL_DAY}`)).toContainText('kept my head still');

  await page.getByTestId('calendar-day-2026-12-21').click();
  await expect(page.getByTestId(`calendar-event-${ALL_DAY_GAME}`)).toHaveCount(0);

  await openMonthDay(page, '2026-12-30');
  await expect(page.getByTestId('calendar-event-practice-cheetahs-2026-12-30')).toBeVisible();
  await expect(page.getByTestId('calendar-add-reflection-practice-cheetahs-2026-12-30-yuvan-2026-12-30')).toHaveCount(0);
});

for (const viewport of [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`calendar day reflection layout fits ${viewport.name} ${viewport.width}x${viewport.height}`, async ({ page, isMobile }) => {
    test.skip(viewport.name === 'desktop' && isMobile, 'Desktop 1280×800 layout is checked on desktop projects.');
    test.setTimeout(90000);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openBoard(page, 'yuvan');
    await openMonthDay(page, PAST_DAY);
    await expect(page.getByTestId(`calendar-event-notes-${PAST_GAME}`)).toBeVisible();
    await expect(page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toBeVisible();
    await noHorizontalOverflow(page);

    await page.getByTestId(`calendar-add-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`).click();
    const sheet = page.getByTestId('reflection-sheet');
    await expect(sheet).toBeVisible();
    const sheetOverflow = await sheet.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
    expect(sheetOverflow).toBe(false);
    await saveGameNote(page, 'layout check');
    await expect(page.getByTestId(`calendar-reflection-${PAST_GAME}-yuvan-${PAST_DAY}`)).toContainText('layout check');
    await noHorizontalOverflow(page);
    await shotDetail(page, `calendar-reflection-${viewport.name}-${viewport.width}x${viewport.height}`);
  });
}
