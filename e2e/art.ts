// A stand-in for the game art, for the specs that name a picture.
//
// The pictures come from the user's copy of the MPQ export: `static/`, ~2 GB, not in the
// repository (AGENTS.md). So on a fresh checkout, and in CI, there is no file behind
// /images/... - and IdentityIcon answers a 404 the way it answers it for a player: it
// swaps the <img> for a blank box of the same size. A spec that then looks for
// `img[src="/images/..."]` finds no picture at all, so it would assert one thing on a
// machine with the export installed and another without it. A spec that changes meaning
// between two machines asserts nothing, hence this file.
//
// Serving one pixel is enough for the question these specs ask, which is the one the
// component can answer alone: which file did it assemble out of the codes of the answer.
// The other half - the blank frame a missing file draws - is covered by the unit test of
// IdentityIcon and of the equipment tile, where the error event is fired on purpose.
import { expect, test as base } from '@playwright/test';

// The smallest PNG a decoder accepts, so the load finishes and onError never fires.
const ONE_PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/**
 * The `test` of the specs that read an icon path: every request under /images/ is
 * answered here instead of by the dev server, which has no art to give. Requests under
 * /api/ are untouched - those specs run against the real backend, and that is the point.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/images/**', (route) =>
      route.fulfill({ contentType: 'image/png', body: ONE_PIXEL }),
    );
    // The second argument of a fixture is Playwright's own continuation and it is named
    // `use` in its documentation; the react-hooks rule reads that name and objects.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },
});

export { expect };
