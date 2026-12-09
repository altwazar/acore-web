import { expect, test, type Page } from '@playwright/test';

// These specs run against the live acore-api (seeded testdb, `make run` in
// ../acore-api). Card facts they rely on come from the seed:
//   Tatasia (id 2)  — level 80 Female BloodElf Paladin of the Horde, bot (RNDbot),
//                     guild Brotherhood of Twilight, rank Veteran, 20497012 copper,
//                     312600 s of play time, 35229 honor, 31 achievements / 305 points,
//                     71 talent points in one build (Protection 53, Retribution 18),
//                     38 skills;
//   Zanlatha (346)  — 3 arena teams (captain of Azeroth Athletes and Victorious)
//                     and personal ratings of all three brackets;
//   Auction (2501)  — level 1, no guild, no arena, no talents, no achievements,
//                     0 copper and 0 seconds of play time;
//   Keles (2507)    — guild master of Restless Fools, and the only seed character
//                     with the second talent build open: he stands in it (13 points,
//                     Holy 10), while build 1 holds 28 (Retribution 16).
// The lookup by name ignores case, a name that is not one to twelve Latin letters is
// a 400, and a well-formed name that is absent is a 404 whose problem document the
// page replaces with its own message (the server writes the detail in Russian).

async function openCard(page: Page, name: string) {
  await page.goto(`/characters/${name}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

function tabs(page: Page) {
  return page.getByRole('tab');
}

test('a name in the list opens the card of that character', async ({ page }) => {
  await page.goto('/characters');
  await page.getByRole('link', { name: 'Tatasia' }).click();
  await expect(page).toHaveURL(/\/characters\/Tatasia$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Tatasia' })).toBeVisible();
  // The identity line of the card: the words the API sends, not our translations.
  await expect(page.getByText('BloodElf')).toBeVisible();
  await expect(page.getByText('Paladin')).toBeVisible();
  await expect(page.getByText('Horde')).toBeVisible();
});

test('the card prints who it is about, above the tabs', async ({ page }) => {
  await openCard(page, 'Tatasia');
  await expect(page.getByRole('link', { name: 'Brotherhood of Twilight' })).toBeVisible();
  await expect(page.getByText('Veteran')).toBeVisible();
  // A bot card says so, and the overview names the kind of bot the answer holds.
  await expect(page.getByText('bot', { exact: true })).toBeVisible();
  await expect(page.getByText('RNDbot')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to characters' })).toBeVisible();
});

test('the card answers a name spelled differently, and shows the spelling of the server', async ({
  page,
}) => {
  await page.goto('/characters/tatasia');
  await expect(page.getByRole('heading', { level: 1, name: 'Tatasia' })).toBeVisible();
});

test('the overview splits the wallet, the clocks and the counters', async ({ page }) => {
  await openCard(page, 'Tatasia');
  // characters.money and characters.totaltime are one integer each.
  await expect(page.getByText('2049 gold 70 silver 12 copper')).toBeVisible();
  await expect(page.getByText('3 d 14 h 50 m')).toBeVisible();
  await expect(page.getByText('35,229')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Achievements' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'PvP' })).toBeVisible();
  // Timestamps come back in UTC and are printed as such.
  await expect(page.getByText(/Mar 23, 2026/)).toBeVisible();
});

test('the card of a fresh character keeps its zeros', async ({ page }) => {
  await openCard(page, 'Auction');
  await expect(page.getByText('0 copper')).toBeVisible();
  await expect(page.getByText('0 m')).toHaveCount(2);
  // Nothing to count: the row of achievements is there with the dash of the list.
  await expect(page.getByText('Achievements')).toBeVisible();
  await expect(page.getByText('bot', { exact: true })).toHaveCount(0);
});

test('tabs appear only for the blocks the answer carries', async ({ page }) => {
  await openCard(page, 'Tatasia');
  // Five tabs: the four blocks of the card plus the gear, which the card cannot
  // judge — it lives in an endpoint of its own and is always offered.
  await expect(tabs(page)).toHaveCount(5);
  await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await page.goto('/characters/Auction');
  await expect(tabs(page)).toHaveCount(3);
  await expect(page.getByRole('tab', { name: 'Skills' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Equipment' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Arena' })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Talents' })).toHaveCount(0);
});

test('a tab click writes the tab to the URL, the default tab leaves no param', async ({
  page,
}) => {
  await openCard(page, 'Tatasia');
  await page.getByRole('tab', { name: 'Arena' }).click();
  await expect(page).toHaveURL(/\/characters\/Tatasia\?tab=arena$/);
  await expect(page.getByRole('heading', { name: 'Arena teams' })).toBeVisible();

  await page.getByRole('tab', { name: 'Overview' }).click();
  await expect(page).toHaveURL(/\/characters\/Tatasia$/);
  await expect(page.getByRole('heading', { name: 'PvP' })).toBeVisible();
  // Back and forward walk through the tabs the same way they walk through filters.
  await page.goBack();
  await expect(page).toHaveURL(/tab=arena/);
  await expect(page.getByRole('heading', { name: 'Arena teams' })).toBeVisible();
});

test('the arena panel shows the teams and the personal ratings', async ({ page }) => {
  await page.goto('/characters/Zanlatha?tab=arena');
  await expect(page.getByRole('heading', { name: 'Arena teams' })).toBeVisible();
  await expect(page.getByRole('cell', { name: /Azeroth Athletes/ })).toBeVisible();
  await expect(page.getByRole('cell', { name: /Victorious/ })).toBeVisible();
  await expect(page.getByText('captain')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Personal ratings' })).toBeVisible();
  // Best rating of the 3v3 bracket, higher than the rating of her team.
  await expect(page.getByRole('row', { name: /^3v3/ }).last()).toContainText('1,500');
});

test('the talents panel of a one-build character names its specialization', async ({ page }) => {
  await page.goto('/characters/Tatasia?tab=talents');
  // Nothing to switch between: no build buttons at all.
  await expect(page.getByRole('button', { name: /^Build/ })).toHaveCount(0);
  await expect(page.getByText('Build 1 · 71 Points')).toBeVisible();
  await expect(page.getByRole('row', { name: /Protection/ })).toContainText('53');
  await expect(page.getByRole('row', { name: /Retribution/ })).toContainText('18');
  // The tree the build spent most points in — the only spec name the page can give.
  await expect(page.getByText('Specialization').locator('xpath=following-sibling::dd')).toHaveText(
    'Protection',
  );
});

test('the talents panel switches between the two builds of Keles', async ({ page }) => {
  await page.goto('/characters/Keles?tab=talents');
  // He stands in build 2: it opens by default and is marked active.
  await expect(page.getByRole('button', { name: /Build 2/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Build 2 · 13 Points')).toBeVisible();
  await expect(page.getByRole('button', { name: /Build 1/ })).not.toContainText('active');
  await expect(page.getByText('Specialization').locator('xpath=following-sibling::dd')).toHaveText(
    'Holy',
  );

  await page.getByRole('button', { name: /Build 1/ }).click();
  await expect(page.getByText('Build 1 · 28 Points')).toBeVisible();
  await expect(page.getByRole('row', { name: /Retribution/ })).toContainText('16');
  await expect(page.getByText('Specialization').locator('xpath=following-sibling::dd')).toHaveText(
    'Retribution',
  );
  // The switcher is the page's own state: it never touches the URL.
  await expect(page).toHaveURL('/characters/Keles?tab=talents');
});

test('the skills panel groups the rows under the categories of the answer', async ({ page }) => {
  await page.goto('/characters/Tatasia?tab=skills');
  await expect(page.getByRole('heading', { name: 'Weapons' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Professions' })).toBeVisible();
  // exact: the seed also knows Two-Handed Swords.
  await expect(page.getByRole('cell', { name: 'Swords', exact: true })).toBeVisible();
});

test('a bookmarked tab the card has no data for shows the overview, URL and all', async ({
  page,
}) => {
  // The address someone shared is not rewritten on their behalf.
  await page.goto('/characters/Auction?tab=arena');
  await expect(page).toHaveURL(/tab=arena/);
  await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('heading', { name: 'PvP' })).toBeVisible();
});

test('a guild or class in the card header leads to the list filtered by it', async ({ page }) => {
  await openCard(page, 'Tatasia');
  await page.getByRole('link', { name: 'Paladin' }).click();
  await expect(page).toHaveURL(/\/characters\?class=2$/);
  await expect(page.getByText('8 found')).toBeVisible();

  await page.goBack();
  await page.getByRole('link', { name: 'Brotherhood of Twilight' }).click();
  await expect(page).toHaveURL(/guildName=Brotherhood/);
  await expect(page.getByText('2 found')).toBeVisible();
});

test('the guild leader is marked as such', async ({ page }) => {
  await openCard(page, 'Keles');
  await expect(page.getByText('Guild Master')).toBeVisible();
  await expect(page.getByText('leader')).toBeVisible();
});

test('a well-formed name that is not in the database reads as a missing character', async ({
  page,
}) => {
  await page.goto('/characters/Nosuchchar');
  // The server's own detail is Russian whatever ?locale= says, so the page speaks
  // for itself here.
  await expect(page.getByRole('alert').getByText('No such character')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
});

test('a name that cannot be one is refused without asking the API', async ({ page }) => {
  const requests: string[] = [];
  // The listener itself is synchronous; only the assertions wait.
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/characters')) requests.push(request.url());
  });
  await page.goto('/characters/Adnin2');
  await expect(page.getByRole('alert')).toContainText(
    'A character name is one to twelve Latin letters',
  );
  expect(requests).toHaveLength(0);
});

test('switching the language re-renders the card and leaves its data alone', async ({ page }) => {
  await openCard(page, 'Tatasia');
  await page.getByLabel('Language').selectOption('ruRU');
  await expect(page.getByRole('tab', { name: 'Таланты' })).toBeVisible();
  await expect(page.getByText('Достижения')).toBeVisible();
  // Names of the guild, race and class are data the server sends, not our text.
  await expect(page.getByRole('link', { name: 'Brotherhood of Twilight' })).toBeVisible();
  await expect(page.getByText('BloodElf')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Навыки' })).toBeVisible();
});
