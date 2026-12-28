import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const FIXED = new Date('2026-10-30T17:00:00Z');
const DEMO_CONFIG = `
export const CONFIG = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', DEMO_PASSWORD: 'family' };
export function isDemoMode() { return true; }
`;

test.beforeEach(async ({ page }) => {
  await page.route('**/js/config.js', (route) => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: DEMO_CONFIG,
  }));
});

async function shot(page, name) {
  const dir = join('artifacts', 'screenshots', test.info().project.name);
  mkdirSync(dir, { recursive: true });
  try {
    await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
  } catch {
    await page.screenshot({ path: join(dir, `${name}.png`), fullPage: false });
  }
}

async function openBoard(page, profile) {
  await page.clock.install({ time: FIXED });
  await page.goto('/');
  await page.getByLabel('Password').fill('family');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByTestId(`profile-${profile}`).click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
}

async function openTournaments(page) {
  await page.getByTestId('view-tournaments').click();
  await expect(page.getByTestId('tournaments-view')).toBeVisible();
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-view', 'tournaments');
}

async function openList(page) {
  await page.getByTestId('tourn-layout-list').click();
  await expect(page.getByTestId('tournaments-list')).toBeVisible();
}

test('2027 Tournaments stays behind the password gate', async ({ page }) => {
  await page.clock.install({ time: FIXED });
  await page.goto('/');
  await expect(page.getByTestId('view-tournaments')).toHaveCount(0);
  await expect(page.getByTestId('tournaments-view')).toHaveCount(0);
  await expect(page.getByText('NCCA 2027 Youth League')).toHaveCount(0);
});

test('every profile can open the 2027 tournament calendar', async ({ page }) => {
  for (const profile of ['ben', 'sangeetha', 'yuvan', 'varun']) {
    await openBoard(page, profile);
    await expect(page.getByTestId('view-tabs')).toBeVisible();
    await expect(page.getByTestId('view-tournaments')).toHaveText('2027 Tournaments');
    await openTournaments(page);
    await expect(page.getByTestId('tournaments-asof')).toContainText('Dec 27, 2026');
    await expect(page.getByTestId('tourn-year')).toBeVisible();
    await expect(page.getByTestId('tourn-month-1')).toBeVisible();
    await expect(page.getByTestId('tourn-month-12')).toBeVisible();
    await expect(page.getByTestId('tournament-player-tabs')).toBeVisible();
    await page.getByTestId('lock').click();
    await expect(page.getByLabel('Password')).toBeVisible();
  }
});

test('year calendar marks verified dates and opens event details', async ({ page }) => {
  await openBoard(page, 'ben');
  await openTournaments(page);
  await expect(page.getByTestId('tourn-layout-calendar')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('tourn-legend')).toContainText('Confirmed / active');
  await expect(page.getByTestId('tourn-legend')).toContainText('AMLCA placeholder');
  await expect(page.getByTestId('tourn-legend')).toContainText('Watch list');
  await expect(page.getByTestId('tourn-legend')).toContainText('Deadline');
  await expect(page.getByTestId('tourn-legend')).toContainText('Conflict');
  await expect(page.getByTestId('tourn-before-year')).toContainText('Dec 31, 2026');
  await expect(page.getByTestId('tourn-day-2027-01-15')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-01-16').locator('.tourn-bar')).toHaveCount(0);
  await expect(page.getByTestId('tourn-day-2027-01-23')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-02-13')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-02-15')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-02-27')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-02-28')).toHaveAttribute('data-marks', /conflict/);
  await expect(page.getByTestId('tourn-day-2027-03-06')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-03-07')).toHaveAttribute('data-marks', /active/);
  await expect(page.getByTestId('tourn-day-2027-03-08').locator('.tourn-bar')).toHaveCount(0);
  await expect(page.getByTestId('tourn-month-event-6-afcl-2027')).toContainText('AFCL');
  await expect(page.getByTestId('tourn-month-event-6-afcl-2027')).toContainText('June 2027');
  await expect(page.getByTestId('tourn-month-event-1-ncca-2027')).toContainText('NCCA 2027 Youth League');
  await expect(page.getByTestId('tourn-month-event-2-hypl-spring-super')).toContainText('HYPL');
  await expect(page.getByTestId('tourn-month-event-3-hypl-spring-super')).toContainText('HYPL');
  await expect(page.getByTestId('tourn-day-2027-06-15').locator('.tourn-bar')).toHaveCount(0);
  await shot(page, 'tournaments-calendar-year');

  await page.getByTestId('tourn-day-2027-02-27').click();
  await expect(page.getByTestId('tourn-detail')).toBeVisible();
  await expect(page.getByTestId('tourn-detail').locator('.sheet-title')).toHaveText('February 27, 2027');
  await expect(page.getByTestId('tourn-hypl-spring-super')).toBeVisible();
  await expect(page.getByTestId('tourn-hypl-ncca-winter')).toBeVisible();
  await expect(page.getByTestId('tourn-detail')).toContainText('Feb 27–28 & Mar 6–7, 2027');
  await shot(page, 'tournaments-calendar-detail');
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('tourn-detail')).toHaveCount(0);
  await expect(page.getByTestId('tourn-day-2027-02-27')).toBeVisible();

  await page.getByTestId('tourn-month-event-6-afcl-2027').click();
  await expect(page.getByTestId('tourn-detail').locator('.sheet-title')).toHaveText('June 2027');
  await expect(page.getByTestId('tourn-afcl-2027')).toContainText('June 2027');
  await expect(page.getByTestId('tourn-afcl-2027')).toContainText('Dates, location, and details TBD');
  await page.getByTestId('sheet-close').click();

  await page.getByTestId('tourn-player-varun').click();
  await expect(page.getByTestId('tourn-day-2027-01-10').locator('.tourn-bar')).toHaveCount(0);
  await page.getByTestId('tourn-player-yuvan').click();
  await expect(page.getByTestId('tourn-day-2027-01-10')).toHaveAttribute('data-marks', /conflict/);
});

test('status badges, grouping, and player filters highlight relevance and conflicts', async ({ page }) => {
  await openBoard(page, 'ben');
  await openTournaments(page);
  await openList(page);
  await expect(page.getByTestId('tourn-group-deadlines')).toContainText('Immediate Deadlines');
  await expect(page.getByTestId('tourn-group-active')).toContainText('Confirmed / Active');
  await expect(page.getByTestId('tourn-group-amlca')).toContainText('AMLCA Holiday Placeholders');
  await expect(page.getByTestId('tourn-group-watch')).toContainText('Potential / Watch List');
  await expect(page.getByTestId('tourn-group-conflicts')).toContainText('Calendar Conflicts to Flag');
  await expect(page.getByTestId('tourn-ncca-2027').locator('.badge')).toHaveText('Reg Open');
  await expect(page.getByTestId('tourn-houston-presidents-day').locator('.badge')).toHaveText('Slot Confirmed');
  await expect(page.getByTestId('tourn-hypl-spring-super').locator('.badge')).toHaveText('Registered');
  await expect(page.getByTestId('tourn-aca-spring-u15').locator('.badge')).toHaveText('Deposit Paid');
  await expect(page.getByTestId('tourn-amlca-memorial-day').locator('.badge')).toHaveText('AMLCA TBD');
  await expect(page.getByTestId('tourn-afcl-2027').locator('.badge')).toHaveText('Potential');
  await expect(page.getByTestId('tourn-srca-u15-england').locator('.badge')).toHaveText('Watch / Check');
  await expect(page.getByTestId('tourn-hypl-ncca-winter')).toContainText('Feb 27 (Yuvan)');
  await expect(page.getByTestId('tourn-yuvan-jan-10')).toContainText('12:45 PM PT');
  await expect(page.getByText('Zelle youth@nccacricket.org')).toBeVisible();
  await shot(page, 'tournaments-parent-all');

  await page.getByTestId('tourn-player-yuvan').click();
  await expect(page.getByTestId('tourn-player-yuvan')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('tourn-yuvan-jan-10')).toBeVisible();
  await expect(page.getByTestId('tourn-ncca-2027')).toHaveAttribute('data-relevant', 'true');
  await expect(page.getByTestId('tourn-houston-presidents-day')).toBeVisible();

  await page.getByTestId('tourn-player-varun').click();
  await expect(page.getByTestId('tourn-yuvan-jan-10')).toHaveCount(0);
  await expect(page.getByTestId('tourn-hypl-ncca-winter')).toBeVisible();
  await expect(page.getByTestId('tourn-ncca-2027')).toContainText('Varun over cutoff');
  await shot(page, 'tournaments-parent-varun');

  await page.getByTestId('view-home').click();
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-view', 'home');
  await expect(page.getByTestId('range-3d')).toBeVisible();
  await expect(page.getByTestId('tournaments-view')).toHaveCount(0);
});

test('a live kid password still opens the shared 2027 calendar', async ({ page }) => {
  await page.route('**/js/config.js', (route) => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: `
export const CONFIG = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'anon-test', DEMO_PASSWORD: 'family' };
export function isDemoMode() { return false; }
`,
  }));
  await page.route('**/functions/v1/auth-gate', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'kid-token', role: 'kid', person_id: 'varun' }),
    });
  });
  await page.route('**/rest/v1/**', async (route) => {
    const url = route.request().url();
    const people = [
      { id: 'ben', name: 'Ben', role: 'parent', sort_order: 1 },
      { id: 'sangeetha', name: 'Sangeetha', role: 'parent', sort_order: 2 },
      { id: 'yuvan', name: 'Yuvan', role: 'kid', sort_order: 3 },
      { id: 'varun', name: 'Varun', role: 'kid', sort_order: 4 },
    ];
    const body = url.includes('/rest/v1/people') ? JSON.stringify(people) : '[]';
    await route.fulfill({ status: 200, contentType: 'application/json', body });
  });
  await page.route('**/storage/v1/**', (route) => route.fulfill({
    status: 404,
    contentType: 'application/json',
    body: '{}',
  }));

  await page.clock.install({ time: FIXED });
  await page.goto('/');
  await page.getByLabel('Password').fill('varun-secret');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
  await expect(page.getByTestId('sign-out')).toBeVisible();
  await openTournaments(page);
  await page.getByTestId('tourn-day-2027-01-15').click();
  await expect(page.getByTestId('tourn-ncca-2027')).toBeVisible();
  await expect(page.getByTestId('tourn-for-you-ncca-2027')).toHaveText('For Varun');
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('tourn-player-yuvan').click();
  await expect(page.getByTestId('tourn-day-2027-01-10')).toHaveAttribute('data-marks', /conflict/);
});

test('a kid sees the shared calendar and their own relevance marks', async ({ page }) => {
  await openBoard(page, 'yuvan');
  await expect(page.getByTestId('person-tabs')).toHaveCount(0);
  await openTournaments(page);
  await page.getByTestId('tourn-day-2027-01-15').click();
  await expect(page.getByTestId('tourn-for-you-ncca-2027')).toHaveText('For Yuvan');
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('tourn-day-2027-02-27').click();
  await expect(page.getByTestId('tourn-for-you-hypl-spring-super')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('tourn-day-2027-01-10').click();
  await expect(page.getByTestId('tourn-yuvan-jan-10')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('tourn-player-varun').click();
  await expect(page.getByTestId('tourn-day-2027-01-10').locator('.tourn-bar')).toHaveCount(0);
  await shot(page, 'tournaments-kid');
});
