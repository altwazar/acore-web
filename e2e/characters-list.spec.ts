import { expect, test, type Page } from '@playwright/test';

// These specs run against the live acore-api (seeded testdb, `make run` in
// ../acore-api). Facts they rely on come from the seed: 58 characters, 51 of
// them bots, 26 male and 32 female, name "Adnin" matches ?name=adnin, 21 guilds
// with 48 guilded characters (10 are guildless). ?guildName= is a substring
// filter like ?name=: "sturg" finds the two members of Sturgeon Empire, "dyn"
// spans two guilds (4 characters), "of" spans eight (17 characters), and LIKE
// wildcards in the term are literal.

async function openList(page: Page) {
  await page.goto('/characters');
  await expect(page.getByRole('table')).toBeVisible();
}

function dataRows(page: Page) {
  return page.locator('table tbody tr');
}

test('root redirects to the character list', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/characters$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Characters' })).toBeVisible();
});

test('shows the first page of the list with totals', async ({ page }) => {
  await openList(page);
  await expect(page.getByText('58 found')).toBeVisible();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(50);
});

test('sorting by a column header updates the URL and the table', async ({ page }) => {
  await openList(page);
  await page.getByRole('button', { name: 'Level', exact: true }).click();
  await expect(page).toHaveURL(/\/characters\?sort=level/);
  await expect(page.getByRole('columnheader', { name: /Level/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  await page.getByRole('button', { name: 'Level', exact: true }).click();
  await expect(page).toHaveURL(/order=desc/);
  await expect(page.getByRole('columnheader', { name: /Level/ })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  // Highest level first; the seed tops out at 80.
  await expect(page.locator('table tbody tr').first().locator('td').nth(2)).toHaveText('80');
});

test('a deep link with sort params renders that state after reload', async ({ page }) => {
  await page.goto('/characters?sort=level&order=desc');
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('columnheader', { name: /Level/ })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
});

test('name search narrows the list and lands in the URL', async ({ page }) => {
  await openList(page);
  await page.getByLabel('Name contains').fill('adnin');
  await expect(page).toHaveURL(/name=adnin/);
  await expect(dataRows(page)).toHaveCount(1);
  await expect(page.getByRole('cell', { name: 'Adnin' })).toBeVisible();
});

test('the name filter works from a deep link', async ({ page }) => {
  await page.goto('/characters?name=adnin');
  await expect(page.getByRole('cell', { name: 'Adnin' })).toBeVisible();
  await expect(dataRows(page)).toHaveCount(1);
});

test('a search that matches nothing shows the empty state', async ({ page }) => {
  await page.goto('/characters?name=zzzz-no-such-name');
  await expect(page.getByText('Nothing found')).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('the bots segment filters bots out of the list', async ({ page }) => {
  await openList(page);
  await page.getByRole('button', { name: 'Players only' }).click();
  await expect(page).toHaveURL(/isBot=false/);
  await expect(page.getByText('7 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(7);
  await expect(page.getByText('bot', { exact: true })).toHaveCount(0);
});

test('a row carries the art its codes name', async ({ page }) => {
  // The pictures belong to the user's copy of the MPQ export (static/, not in the
  // repository), so the spec pins the paths the table builds out of the codes.
  await page.goto('/characters?name=tatasia');
  const row = page.getByRole('row', { name: /Tatasia/ });
  // Tatasia: level 80, female Blood Elf paladin, Horde — the 80 band of the portrait.
  await expect(row.locator('img').first()).toHaveAttribute(
    'src',
    '/images/wow/icons/medium/chr_bloodelf_female_paladin04.jpg',
  );
  await expect(
    row.locator('img[src="/images/wow/icons/medium/class_paladin.jpg"]'),
  ).toHaveCount(1);
  await expect(row.locator('img[src="/images/Icon/flags/flag-horde-medium.png"]')).toHaveCount(1);
  // The art decorates the words, it does not replace them.
  await expect(row.locator('td').nth(2)).toHaveText('80');
  await expect(row.locator('td').nth(3)).toHaveText('Female');
  await expect(row.getByText('BloodElf')).toBeVisible();
  await expect(row.getByText('Paladin')).toBeVisible();
});

test('the portrait follows the level band, the gender and the race', async ({ page }) => {
  await page.goto('/characters?name=adnin');
  // Adnin: level 80, male Draenei shaman, Alliance.
  await expect(
    page.getByRole('row', { name: /Adnin/ }).locator('img').first(),
  ).toHaveAttribute('src', '/images/wow/icons/medium/chr_draenei_male_shaman04.jpg');
  await page.goto('/characters?name=ylivoris');
  // Ylivoris: level 9, male Night Elf priest — the youngest band of the export.
  await expect(
    page.getByRole('row', { name: /Ylivoris/ }).locator('img').first(),
  ).toHaveAttribute('src', '/images/wow/icons/medium/chr_nightelf_male_priest01.jpg');
});

test('the gender column renders and sorts', async ({ page }) => {
  await openList(page);
  await expect(page.getByRole('columnheader', { name: /Gender/ })).toBeVisible();
  await page.getByRole('button', { name: 'Gender', exact: true }).click();
  await expect(page).toHaveURL(/sort=gender/);
  await expect(page.getByRole('columnheader', { name: /Gender/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  // gender 0 (Male) comes first; gender is the fourth column.
  await expect(dataRows(page).first().locator('td').nth(3)).toHaveText('Male');
});

test('the gender select narrows the list, 0 being a real filter', async ({ page }) => {
  await openList(page);
  await page.getByLabel('Gender').selectOption({ label: 'Female' });
  await expect(page).toHaveURL(/gender=1/);
  await expect(page.getByText('32 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(32);

  await page.getByLabel('Gender').selectOption({ label: 'Male' });
  await expect(page).toHaveURL(/gender=0/);
  await expect(page.getByText('26 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(26);
});

test('a deep link with gender=0 keeps Male and offers to clear it', async ({ page }) => {
  await page.goto('/characters?gender=0');
  await expect(page.getByText('26 found')).toBeVisible();
  await expect(page.getByLabel('Gender')).toHaveValue('0');
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();
});

test('race and guild filters combine', async ({ page }) => {
  await openList(page);
  await page.getByLabel('Race').selectOption({ label: 'NightElf' });
  await expect(page).toHaveURL(/race=4/);
  await expect(dataRows(page)).not.toHaveCount(0);

  await page.getByLabel('Guild').fill('Sturgeon Empire');
  await expect(page).toHaveURL(/guildName=Sturgeon/);
  // Only one Sturgeon Empire member is a Night Elf (the seeded Dalran): the
  // list narrows to the intersection of both filters.
  await expect(dataRows(page)).toHaveCount(1);
  await expect(page.getByRole('cell', { name: 'Dalran' })).toBeVisible();
});

test('a partial guild term narrows the list and ignores case', async ({ page }) => {
  // The seeded roster has no other guild whose name contains "sturg".
  await page.goto('/characters?guildName=sturg');
  await expect(page.getByText('2 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(2);

  await page.goto('/characters?guildName=STURG');
  await expect(dataRows(page)).toHaveCount(2);
  await expect(page.getByRole('cell', { name: 'Sturgeon Empire' })).toHaveCount(2);
});

test('one guild term can span several guilds', async ({ page }) => {
  // "dyn" is inside Dynasty of Winterwood and Endless Dynasty: 4 characters.
  await page.goto('/characters?guildName=dyn');
  await expect(page.getByText('4 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(4);
  await expect(page.getByRole('cell', { name: 'Dynasty of Winterwood' })).toHaveCount(2);
  await expect(page.getByRole('cell', { name: 'Endless Dynasty' })).toHaveCount(2);
});

test('LIKE wildcards in a guild term search literally', async ({ page }) => {
  // Otherwise % would read as "every guilded character" instead of a broken term.
  await page.goto('/characters?guildName=%25');
  await expect(page.getByText('Nothing found')).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('the guild field is autocompleted from the guild directory', async ({ page }) => {
  await openList(page);
  const guildInput = page.getByLabel('Guild');
  await expect(guildInput).toHaveAttribute('list', 'guild-options');
  // The 21 seeded guilds; the directory is only a suggestion list, the filter
  // itself is the API's, so a term typed by hand works the same way.
  await expect(page.locator('#guild-options option')).toHaveCount(21);
  await expect(page.locator('#guild-options option[value="Sturgeon Empire"]')).toHaveCount(1);

  await guildInput.fill('sturg');
  await expect(page).toHaveURL(/guildName=sturg/);
  await expect(dataRows(page)).toHaveCount(2);
});

test('pagination steps through pages without dropping filters', async ({ page }) => {
  await page.goto('/characters?sort=name&order=asc');
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(8);
  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(page).toHaveURL(/characters\?sort=name&order=asc/);
});

test('clear filters drops every narrowing and re-enables the full list', async ({ page }) => {
  await page.goto('/characters?name=adnin&isBot=true');
  await expect(dataRows(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:5173\/characters$/);
  await expect(page.getByText('58 found')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear filters' })).toHaveCount(0);
});

test('browser back and forward walk through filter changes', async ({ page }) => {
  await openList(page);
  await page.getByLabel('Race').selectOption({ label: 'NightElf' });
  await page.getByRole('button', { name: 'Bots only' }).click();
  await expect(page).toHaveURL(/race=4&isBot=true/);
  await page.goBack();
  await expect(page).toHaveURL(/race=4/);
  await expect(page.getByLabel('Race')).toHaveValue('4');
  await page.goForward();
  await expect(page).toHaveURL(/race=4&isBot=true/);
});

test('switching the language re-renders the UI and persists', async ({ page }) => {
  await openList(page);
  await page.getByLabel('Language').selectOption('ruRU');
  await expect(page.getByRole('heading', { level: 1, name: 'Персонажи' })).toBeVisible();
  await expect(page.getByText('Найдено: 58')).toBeVisible();
  // Header text is UI (translated); the gender value itself comes from the API
  // and is rendered as sent, so it stays English in the Russian tree too.
  await expect(page.getByRole('columnheader', { name: /Пол/ })).toBeVisible();
  await expect(dataRows(page).first().locator('td').nth(3)).toHaveText('Female');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Персонажи' })).toBeVisible();
});

test('surfaces an API problem document with a retry button', async ({ page }) => {
  await page.route('**/api/v1/characters*', (route) =>
    route.fulfill({
      status: 400,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        detail: 'simulated validation failure',
      }),
    }),
  );
  await page.goto('/characters');
  const alert = page.getByRole('alert');
  await expect(alert.getByText('simulated validation failure')).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Retry' })).toBeVisible();
});

test('surfaces transport failures the same way', async ({ page }) => {
  await page.route('**/api/v1/characters*', (route) => route.abort('failed'));
  await page.goto('/characters');
  await expect(page.getByRole('alert')).toBeVisible();
});
