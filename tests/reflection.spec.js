import { expect, test } from '@playwright/test';

const DEMO_CONFIG = `
export const CONFIG = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', DEMO_PASSWORD: 'family' };
export function isDemoMode() { return true; }
`;

const TOURNAMENT = 'tourn-2026-11-21-yuvan-amlca-u15-top-8-msca-blazers';
const RECENT_GAME = 'game-2026-11-08-yuvan-cheetahs-alpha-vs-tracy-centurions';
const OLD_GAME = 'game-2026-11-01-yuvan-indus-conquest-vs-strikers-white';

test.beforeEach(async ({ page }) => {
  await page.route('**/js/config.js', (route) => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: DEMO_CONFIG,
  }));
});

async function openBoard(page, profile, time) {
  await page.clock.install({ time });
  await page.goto('/');
  await page.getByLabel('Password').fill('family');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByTestId(`profile-${profile}`).click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
}

async function expand(page, id) {
  const toggle = page.getByTestId(`toggle-${id}`);
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

test('tournament check-off opens the Game note for today', async ({ page }) => {
  await openBoard(page, 'yuvan', new Date('2026-11-22T18:00:00Z'));
  const card = page.getByTestId('module-catchup');
  await expect(card).toBeVisible();
  await expect(page.getByTestId('toggle-catchup')).toHaveAttribute('aria-expanded', 'false');
  await expand(page, 'catchup');
  await expect(page.getByTestId(`catchup-row-${TOURNAMENT}-2026-11-21`)).toBeVisible();
  await expect(page.getByTestId(`catchup-row-${TOURNAMENT}-2026-11-22`)).toBeVisible();
  await expect(page.getByTestId(`catchup-row-${TOURNAMENT}-2026-11-23`)).toHaveCount(0);
  await expect(page.getByTestId('catchup-row-tourn-2026-11-21-varun-amlca-u13-top-8-msca-avengers-2026-11-22')).toHaveCount(0);

  await expand(page, 'schedule');
  const box = page.getByTestId(`check-event-${TOURNAMENT}-yuvan-2026-11-22`);
  await expect(box).toBeEnabled();
  await box.check();
  const sheet = page.getByTestId('reflection-sheet');
  await expect(sheet.getByRole('heading', { name: 'Game note' })).toBeVisible();
  await expect(sheet.getByTestId('reflection-lede')).toHaveText("How did today's game go?");
  await expect(sheet.getByText('How long did you practice?')).toHaveCount(0);
  await expect(sheet.getByTestId('game-batted')).toBeVisible();
  await sheet.getByLabel('Key things you learned').fill('stayed calm between overs');
  await sheet.getByTestId('reflection-save').click();
  await expect(sheet).toHaveCount(0);

  await expect(page.getByTestId(`reflection-${TOURNAMENT}-yuvan`)).toContainText('stayed calm between overs');
  await expect(page.getByTestId(`edit-reflection-${TOURNAMENT}-yuvan`)).toHaveText('Edit reflection');
  await expect(page.getByTestId(`catchup-row-${TOURNAMENT}-2026-11-22`)).toHaveCount(0);
  await expect(page.getByTestId(`catchup-edit-${TOURNAMENT}-2026-11-22`)).toBeVisible();
  await expect(box).toBeChecked();

  await page.getByTestId('switch-profile').click();
  await page.getByTestId('profile-ben').click();
  await expect(page.getByTestId('module-catchup')).toHaveCount(0);
  await expand(page, 'schedule');
  await expect(page.getByTestId(`reflection-${TOURNAMENT}-yuvan`)).toContainText('stayed calm between overs');
  await expect(page.getByTestId(`edit-reflection-${TOURNAMENT}-yuvan`)).toHaveCount(0);
  await expect(page.getByTestId(`check-event-${TOURNAMENT}-yuvan-2026-11-22`)).toBeChecked();
  await expect(page.getByTestId(`check-event-${TOURNAMENT}-yuvan-2026-11-22`)).toBeDisabled();
  await page.getByTestId('tab-yuvan').click();
  await expect(page.getByTestId('module-catchup')).toHaveCount(0);
});

test('catch-up lists an unreflected past game and drops it after save', async ({ page }) => {
  await openBoard(page, 'yuvan', new Date('2026-11-10T18:00:00Z'));
  await expect(page.getByTestId('toggle-catchup')).toHaveAttribute('aria-expanded', 'false');
  await expand(page, 'catchup');
  const list = page.getByTestId('catchup-list');
  const recent = page.getByTestId(`catchup-row-${RECENT_GAME}-2026-11-08`);
  await expect(recent).toBeVisible();
  await expect(recent).toContainText('Cheetahs Alpha vs Tracy Centurions');
  await expect(recent).toContainText('Cricket Games');
  await expect(recent).toContainText('Nov 8');
  await expect(list.getByText('Indus Conquest vs Strikers White')).toHaveCount(0);
  await expect(page.getByTestId(`catchup-row-${OLD_GAME}-2026-11-01`)).toHaveCount(0);
  await expect(list.getByText('Cheetahs Beta vs Livermore Monks')).toHaveCount(0);

  await recent.click();
  const sheet = page.getByTestId('reflection-sheet');
  await expect(sheet.getByRole('heading', { name: 'Game note' })).toBeVisible();
  await expect(sheet.getByTestId('reflection-lede')).toHaveText('Cheetahs Alpha vs Tracy Centurions');
  await sheet.getByLabel('Key things you learned').fill('watched the ball');
  await sheet.getByTestId('reflection-save').click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByTestId(`catchup-row-${RECENT_GAME}-2026-11-08`)).toHaveCount(0);
  await expect(page.getByTestId(`catchup-edit-${RECENT_GAME}-2026-11-08`)).toBeVisible();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('homeboard.demo.v1')));
  const completion = saved.completions.find((row) => row.person_id === 'yuvan'
    && row.item_id === 'game-2026-11-08-yuvan-cheetahs-alpha-vs-tracy-centurions'
    && row.occurrence_on === '2026-11-08');
  expect(completion?.item_type).toBe('event');
  expect(completion?.completed_at).toBeTruthy();
  const note = saved.reflections.find((row) => row.person_id === 'yuvan'
    && row.event_id === 'game-2026-11-08-yuvan-cheetahs-alpha-vs-tracy-centurions'
    && row.occurrence_on === '2026-11-08');
  expect(note?.kind).toBe('game');
  expect(note?.learned).toBe('watched the ball');
  expect(note?.completion_id).toBe(completion.id);

  await page.getByTestId(`catchup-edit-${RECENT_GAME}-2026-11-08`).click();
  await expect(page.getByTestId('reflection-sheet').getByLabel('Key things you learned')).toHaveValue('watched the ball');
  await page.getByTestId('reflection-skip').click();

  await page.getByTestId('switch-profile').click();
  await page.getByTestId('profile-varun').click();
  await expand(page, 'catchup');
  await expect(page.getByTestId('module-catchup')).not.toContainText('Cheetahs Alpha vs Tracy Centurions');
  await expect(page.getByTestId('catchup-row-game-2026-11-08-varun-uc-cubs-vs-sv-lions-2026-11-08')).toBeVisible();

  await page.getByTestId('switch-profile').click();
  await page.getByTestId('profile-ben').click();
  await expect(page.getByTestId('module-catchup')).toHaveCount(0);
  await page.getByTestId('tab-yuvan').click();
  await expect(page.getByTestId('module-catchup')).toHaveCount(0);
});
