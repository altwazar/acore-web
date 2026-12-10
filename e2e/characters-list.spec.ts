import { type Page } from '@playwright/test';

// The `test` of e2e/art.ts: this file names art paths, and the export those pictures
// come from (static/) is neither in the repository nor in CI.
import { expect, test } from './art';

// These specs run against the live acore-api (seeded testdb, `make run` in
// ../acore-api). Facts they rely on come from the seed: 58 characters, 51 of
// them bots, 26 male and 32 female, 22 Alliance and 36 Horde, name "Adnin"
// matches ?name=adnin, 21 guilds with 48 guilded characters (10 are guildless).
// ?guildName= is a substring filter like ?name=: "sturg" finds the two members
// of Sturgeon Empire, "dyn" spans two guilds (4 characters), "of" spans eight
// (17 characters), and LIKE wildcards in the term are literal.

async function openList(page: Page) {
  await page.goto('/characters');
  await expect(page.getByRole('table')).toBeVisible();
}

function dataRows(page: Page) {
  return page.locator('table tbody tr');
}

// Race, class and gender are our own listboxes: an <option> of a native <select>
// cannot carry a picture, and those three filters paint one. The trigger is named
// by its caption and its current value, so "Race All" is the untouched control.
async function choose(page: Page, trigger: string, option: string) {
  await page.getByRole('button', { name: trigger, exact: true }).click();
  // Scoped to the panel: the guild field keeps a <datalist> of option elements.
  await page.getByRole('listbox').getByRole('option', { name: option, exact: true }).click();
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
  // repository), so the spec pins the paths the table builds out of the codes. The
  // bytes come from e2e/art.ts, which answers /images/: without it a row on a machine
  // without the export draws the blank frame a missing file deserves, and there is no
  // path left to read.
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

test('the gender list narrows the list, 0 being a real filter', async ({ page }) => {
  await openList(page);
  await choose(page, 'Gender All', 'Female');
  await expect(page).toHaveURL(/gender=1/);
  await expect(page.getByText('32 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(32);

  await choose(page, 'Gender Female', 'Male');
  await expect(page).toHaveURL(/gender=0/);
  await expect(page.getByText('26 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(26);
});

test('a deep link with gender=0 keeps Male and offers to clear it', async ({ page }) => {
  await page.goto('/characters?gender=0');
  await expect(page.getByText('26 found')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gender Male', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();
});

test('race and guild filters combine', async ({ page }) => {
  await openList(page);
  await choose(page, 'Race All', 'NightElf');
  await expect(page).toHaveURL(/race=4/);
  await expect(dataRows(page)).not.toHaveCount(0);

  await page.getByLabel('Guild').fill('Sturgeon Empire');
  await expect(page).toHaveURL(/guildName=Sturgeon/);
  // Only one Sturgeon Empire member is a Night Elf (the seeded Dalran): the
  // list narrows to the intersection of both filters.
  await expect(dataRows(page)).toHaveCount(1);
  await expect(page.getByRole('cell', { name: 'Dalran' })).toBeVisible();
});

test('the faction segment narrows the list to the races of one faction', async ({ page }) => {
  await openList(page);
  const segment = page.getByRole('group', { name: 'Faction' });
  await expect(segment.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await segment.getByRole('button', { name: 'Horde', exact: true }).click();
  await expect(page).toHaveURL(/faction=Horde/);
  await expect(page.getByText('36 found')).toBeVisible();
  await expect(dataRows(page)).toHaveCount(36);

  await segment.getByRole('button', { name: 'Alliance', exact: true }).click();
  await expect(page).toHaveURL(/faction=Alliance/);
  await expect(page.getByText('22 found')).toBeVisible();
  // 22 + 36 is the whole roster: every playable race of the seed belongs to one.
  await segment.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:5173\/characters$/);
  await expect(page.getByText('58 found')).toBeVisible();
});

test('the segment paints the banners a row paints, one step smaller', async ({ page }) => {
  await openList(page);
  const segment = page.getByRole('group', { name: 'Faction' });
  // No banner on "All": that state has no faction to name.
  await expect(segment.locator('img')).toHaveCount(2);
  await expect(segment.locator('img').first()).toHaveAttribute(
    'src',
    '/images/Icon/flags/flag-alliance-small.png',
  );
  await expect(segment.locator('img').nth(1)).toHaveAttribute(
    'src',
    '/images/Icon/flags/flag-horde-small.png',
  );
  await expect(segment.locator('img').first()).toHaveAttribute('width', '13');
});

test('a faction deep link survives a reload and clears with the rest', async ({ page }) => {
  await page.goto('/characters?faction=Horde');
  await expect(page.getByText('36 found')).toBeVisible();
  const segment = page.getByRole('group', { name: 'Faction' });
  await expect(segment.getByRole('button', { name: 'Horde', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:5173\/characters$/);
  await expect(page.getByText('58 found')).toBeVisible();
});

test('a faction and a race that cannot meet answer an empty list', async ({ page }) => {
  // The contract answers this with total 0, not 400, and the page invents no
  // explanation: neither filter is rewritten on the reader's behalf.
  await page.goto('/characters?faction=Horde&race=4');
  await expect(page.getByText('Nothing found')).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Race NightElf', exact: true })).toBeVisible();
  const segment = page.getByRole('group', { name: 'Faction' });
  await expect(segment.getByRole('button', { name: 'Horde', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('a faction spelled the wrong way is dropped rather than sent', async ({ page }) => {
  // The API answers 400 to faction=horde; the schema reads it as no filter.
  await page.goto('/characters?faction=horde');
  await expect(page.getByText('58 found')).toBeVisible();
  const segment = page.getByRole('group', { name: 'Faction' });
  await expect(segment.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('a race option paints the two faces the export draws for that race', async ({ page }) => {
  await openList(page);
  await page.getByRole('button', { name: 'Race All', exact: true }).click();
  const bloodElf = page.getByRole('listbox').getByRole('option', { name: 'BloodElf', exact: true });
  await expect(bloodElf.locator('img')).toHaveCount(2);
  // The man first, then the woman: the race row says both, so it implies neither.
  await expect(bloodElf.locator('img').first()).toHaveAttribute(
    'src',
    '/images/wow/icons/small/race_bloodelf_male.jpg',
  );
  await expect(bloodElf.locator('img').nth(1)).toHaveAttribute(
    'src',
    '/images/wow/icons/small/race_bloodelf_female.jpg',
  );
  // The Forsen: the API names the race Undead, the export signs its art scourge.
  const undead = page.getByRole('listbox').getByRole('option', { name: 'Undead', exact: true });
  await expect(undead.locator('img').first()).toHaveAttribute('src', /race_scourge_male\.jpg$/);
  await expect(undead.locator('img').nth(1)).toHaveAttribute('src', /race_scourge_female\.jpg$/);
});

test('the class and gender lists paint the crest and the mark of their value', async ({ page }) => {
  await openList(page);
  await page.getByRole('button', { name: 'Class All', exact: true }).click();
  await expect(
    page.getByRole('listbox').getByRole('option', { name: 'DeathKnight', exact: true }).locator('img'),
  ).toHaveAttribute('src', '/images/wow/icons/small/class_deathknight.jpg');
  // One click moves the focus: that closes the panel that was open, and opens this one.
  await page.getByRole('button', { name: 'Gender All', exact: true }).click();
  await expect(page.getByRole('listbox')).toHaveCount(1);
  const gender = page.getByRole('listbox').getByRole('option', { name: 'Female', exact: true });
  await expect(gender.locator('img')).toHaveCount(1);
  // A gender has no race to borrow a face from, so this is the site's own mark.
  await expect(gender.locator('img')).toHaveAttribute('src', '/images/icons/female.png');
});

test('the keyboard walks the race list and Enter chooses the row under it', async ({ page }) => {
  await openList(page);
  const trigger = page.getByRole('button', { name: 'Race All', exact: true });
  await trigger.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  // The panel opens on the row that is already chosen — "All" — so one step lands
  // on the first race the catalog sends.
  await trigger.press('ArrowDown');
  await trigger.press('Enter');
  await expect(page).toHaveURL(/race=1/);
  await expect(page.getByRole('button', { name: 'Race Human', exact: true })).toBeVisible();
});

test('Escape closes the list without touching the URL', async ({ page }) => {
  await openList(page);
  const trigger = page.getByRole('button', { name: 'Race All', exact: true });
  await trigger.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await trigger.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:5173\/characters$/);
});

test('a click on the page around the list closes it without touching the URL', async ({ page }) => {
  await openList(page);
  const trigger = page.getByRole('button', { name: 'Race All', exact: true });
  await trigger.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  // The counter is a piece of text: nothing here can take the focus, so no focus
  // walk reports the click to the control — the panel has to watch for the press.
  await page.getByText('58 found').click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:5173\/characters$/);
});

test('a click on another filter closes the list it leaves and opens its own', async ({ page }) => {
  await openList(page);
  await page.getByRole('button', { name: 'Race All', exact: true }).click();
  await expect(
    page.getByRole('listbox').getByRole('option', { name: 'NightElf', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Class All', exact: true }).click();
  // One panel at a time, and the press that moved away from the race chose nothing.
  await expect(page.getByRole('listbox')).toHaveCount(1);
  await expect(
    page.getByRole('listbox').getByRole('option', { name: 'DeathKnight', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Race All', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:5173\/characters$/);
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
  await choose(page, 'Race All', 'NightElf');
  await page.getByRole('button', { name: 'Bots only' }).click();
  await expect(page).toHaveURL(/race=4&isBot=true/);
  await page.goBack();
  await expect(page).toHaveURL(/race=4/);
  await expect(page.getByRole('button', { name: 'Race NightElf', exact: true })).toBeVisible();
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
