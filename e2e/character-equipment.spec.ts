import { type Page } from '@playwright/test';

// The `test` of e2e/art.ts: the item icons come from static/, which CI does not fetch.
import { expect, test } from './art';

// The gear tab reads GET /characters/by-name/{name}/equipment and the slot
// dictionary /catalog/equipment-slots, both live here. The seed facts it relies on:
//   Tatasia (2) — 18 items in the 20 positions of the equipment area, nothing worn
//                 in Body (3) and Tabard (18); Planetary Helm is item level 200,
//                 required level 80, armor 1760, durability 80/80, enchanted
//                 "+37 Stamina and +20 Defense Rating"; Cloudstrider's Waraxe hits
//                 for 173-322 in 1900 ms and carries the enchant "Blood Draining";
//                 Bulwark of the Noble Protector blocks 204; Portable Hole is a bag
//                 of 24 cells; the relic of her ranged slot is Uncommon;
//   Keles (2507) — two items whose suffix "of the Bear" comes from the item's
//                 randomProperty, not from an enchant;
//   Auction (2501) — five level-1 items, 15 positions left empty.
// Item names are the localized half of the answer: ruRU renames the items and leaves
// the dictionary words (Head, Rare, Strength, the enchant text) as the server sends
// them. Icons are files of the MPQ export the dev server serves from static/.

function tiles(page: Page) {
  return page.getByRole('listitem');
}

/** The tile that names an item, by the name of the item as the answer sends it. */
function tile(page: Page, name: string) {
  return page.getByRole('listitem').filter({ hasText: name });
}

test('the gear tab walks the positions of the equipment area', async ({ page }) => {
  await page.goto('/characters/Tatasia');
  await page.getByRole('tab', { name: 'Equipment' }).click();
  await expect(page).toHaveURL(/\/characters\/Tatasia\?tab=equipment$/);
  // 18 worn items, 20 positions of the dictionary: the two empty ones are drawn too.
  await expect(tiles(page)).toHaveCount(20);

  const helm = tile(page, 'Planetary Helm');
  await expect(helm).toContainText('Head');
  // The quality travels as data: the word of the row, not a translation of it.
  await expect(helm).toContainText('Rare');
  await expect(helm).toContainText('1,760');
  await expect(helm).toContainText('80 / 80');
  await expect(helm).toContainText('Strength 80');
  await expect(helm).toContainText('+37 Stamina and +20 Defense Rating');

  const axe = tile(page, "Cloudstrider's Waraxe");
  await expect(axe).toContainText('173–322 Physical');
  await expect(axe).toContainText('1,900 ms');
  await expect(axe).toContainText('Blood Draining');

  const shield = tile(page, 'Bulwark of the Noble Protector');
  await expect(shield).toContainText('204');

  const bag = tile(page, 'Portable Hole');
  await expect(bag).toContainText('Bag1');
  await expect(bag).toContainText('24');
});

test('the positions nothing is worn in stay on the screen', async ({ page }) => {
  await page.goto('/characters/Tatasia?tab=equipment');
  // The names of these two positions come from the dictionary: the equipment answer
  // has no row for them at all.
  await expect(tile(page, 'Body')).toBeVisible();
  await expect(tile(page, 'Tabard')).toBeVisible();
  // And a character who wears almost nothing still gets the whole area: five items
  // of Auction leave fifteen positions empty.
  await page.goto('/characters/Auction?tab=equipment');
  await expect(tiles(page)).toHaveCount(20);
  await expect(tile(page, 'Thug Shirt')).toBeVisible();
  await expect(tile(page, 'Worn Dagger')).toBeVisible();
  await expect(tile(page, 'Head')).toBeVisible();
});

test('the icons of the items are the files of the MPQ export', async ({ page }) => {
  await page.goto('/characters/Tatasia?tab=equipment');
  // The answer sends the file name; the path is built from it. Only the src is
  // asserted, and the bytes are the one pixel of e2e/art.ts: the files belong to the
  // deployment, not to the repository.
  await expect(tile(page, 'Planetary Helm').locator('img')).toHaveAttribute(
    'src',
    '/images/wow/icons/large/inv_helmet_130.jpg',
  );
  await expect(tile(page, 'Portable Hole').locator('img')).toHaveAttribute(
    'src',
    '/images/wow/icons/large/inv_misc_shadowegg.jpg',
  );
});

test('the suffix of an instance is part of its name', async ({ page }) => {
  await page.goto('/characters/Keles?tab=equipment');
  // Battleforge Girdle and Battleforge Cloak take their suffix from randomPropertyId:
  // the answer sends the two halves apart, and the panel spells them the way the
  // client does — one name, suffix and all.
  await expect(page.getByText('Battleforge Girdle of the Bear')).toBeVisible();
  await expect(page.getByText('Battleforge Cloak of the Bear')).toBeVisible();
  // The suffix belongs to the name, not to the facts of the item: there is no row
  // for it, and the tile claims no enchant this instance does not carry.
  const girdle = page.getByRole('listitem').filter({ hasText: 'Battleforge Girdle of the Bear' });
  await expect(girdle).not.toContainText('Enchant');
  // ruRU translates the name of the template and sends the text of the suffix in
  // English, so the joined name of the client reads half in each language. That is
  // the data of the answer, and the frontend translates neither half.
  await page.getByLabel('Language').selectOption('ruRU');
  await expect(page.getByText('Ремень боевого горна of the Bear')).toBeVisible();
});

test('the gear speaks the language of the page for its item names', async ({ page }) => {
  await page.goto('/characters/Tatasia?tab=equipment');
  await page.getByLabel('Language').selectOption('ruRU');
  await expect(page.getByRole('tab', { name: 'Экипировка' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  // The names of the items are the localized half of the answer...
  await expect(tile(page, 'Покров Вселенной')).toBeVisible();
  // ...while the dictionary words the rows carry are printed as the server sends them.
  await expect(tile(page, 'Покров Вселенной')).toContainText('Head');
  await expect(tile(page, 'Покров Вселенной')).toContainText('Rare');
  await expect(page.getByText('Сила')).toHaveCount(0);
  // The positions of the area keep their English names in both locales too.
  await expect(tile(page, 'Tabard')).toBeVisible();
});
