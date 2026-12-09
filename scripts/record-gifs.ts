// Records the README demo GIFs from the running web UI. Same prerequisites as
// the e2e suite: seeded acore-api (`make run` in ../acore-api) and a frontend
// server (`make dev`, or the nginx deployment from deploy/nginx.conf). The GIF
// conversion shells out to ffmpeg (palettegen/paletteuse); it must be on PATH.
// Like the e2e suite the script signs in once (TESTUSER/passuser) — the app
// shows the login form instead of the list when signed out — and starts every
// recording with that session in localStorage.
//
// Usage: node scripts/record-gifs.ts [--base-url http://127.0.0.1:5173]
// (Node >= 23 strips the types itself; no build step is involved.)

import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium, expect, type Page } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const videoDir = path.join(root, 'test-results', 'gifs');
const gifDir = path.join(root, 'docs', 'img');

const FALLBACK_BASE_URL = 'http://127.0.0.1:5173';
const argv = process.argv.slice(2);
const baseUrl = argv[argv.indexOf('--base-url') + 1] ?? FALLBACK_BASE_URL;

// The GIFs are watched by humans, so scenes move slowly: a pause before and
// after every action, long enough for a still frame to register.
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function recordList(page: Page) {
  await page.goto(`${baseUrl}/characters`);
  await expect(page.getByRole('table')).toBeVisible();
  await pause(1200);

  // Clicking a column header sorts and marks the column.
  await page.getByRole('button', { name: 'Level', exact: true }).click();
  await pause(1500);

  // The faction segment carries the banners a row carries: 22 Alliance out of
  // 58, and its "All" leaves no word in the URL.
  const factions = page.getByRole('group', { name: 'Faction' });
  await factions.getByRole('button', { name: 'Alliance', exact: true }).click();
  await expect(page.getByText('22 found')).toBeVisible();
  await pause(1500);
  await factions.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.getByText('58 found')).toBeVisible();
  await pause(1200);

  // The race filter is a list of pictures: every race shows the man and the
  // woman the export draws for it.
  await page.getByRole('button', { name: 'Race All', exact: true }).click();
  await pause(1600);
  await page.getByRole('listbox').getByRole('option', { name: 'NightElf', exact: true }).click();
  await pause(1200);

  // A gender has no race to borrow a face from, so its list carries the site's
  // own mark.
  await page.getByRole('button', { name: 'Gender All', exact: true }).click();
  await pause(1600);
  await page.getByRole('listbox').getByRole('option', { name: 'Female', exact: true }).click();
  await expect(page.getByText('3 found')).toBeVisible();
  await pause(1400);

  // Two filters that cannot both hold stay as they are: the server answers an
  // empty page, and the page rewrites nothing behind the reader's back.
  await factions.getByRole('button', { name: 'Horde', exact: true }).click();
  await expect(page.getByText('Nothing found')).toBeVisible();
  await pause(1800);
}

async function recordCard(page: Page) {
  await page.goto(`${baseUrl}/characters?name=tatasia`);
  await expect(page.getByRole('cell', { name: 'Tatasia' })).toBeVisible();
  await pause(1200);
  await page.getByRole('link', { name: 'Tatasia' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tatasia' })).toBeVisible();
  await pause(1800);

  // Tabs switch content without a navigation; each shows a different block.
  for (const tab of ['Talents', 'Equipment', 'Arena', 'Skills', 'Overview']) {
    await page.getByRole('tab', { name: tab }).click();
    await pause(1800);
  }
}

// One login for all recordings — the route is throttled, and the token lives
// an hour, longer than a recording run.
async function signedInState() {
  const res = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'TESTUSER', password: 'passuser' }),
  });
  if (!res.ok) {
    throw new Error(`record-gifs: sign-in for TESTUSER failed with ${res.status} — is acore-api running?`);
  }
  const { data } = (await res.json()) as {
    data: { token: string; expiresAt: string; account: { username: string } };
  };
  return {
    cookies: [],
    origins: [
      {
        origin: baseUrl,
        localStorage: [
          {
            name: 'acore-web.auth',
            value: JSON.stringify({
              token: data.token,
              username: data.account.username,
              expiresAt: data.expiresAt,
            }),
          },
        ],
      },
    ],
  };
}

async function record(name: string, scene: (page: Page) => Promise<void>) {
  console.log(`recording ${name} from ${baseUrl}`);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
    storageState: await signedInState(),
  });
  const page = await context.newPage();
  await scene(page);
  const video = page.video();
  if (!video) throw new Error(`no video recorded for ${name}`);
  await context.close(); // the video is finalized only once the page is closed
  const webm = await video.path();

  const gif = path.join(gifDir, `${name}.gif`);
  // Static frames compress well, so a modest fps and 960px keep each GIF a few MB.
  const filter =
    'fps=12,scale=960:-2:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=full[p];[s1][p]paletteuse=dither=bayer';
  const ffmpeg = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', webm, '-vf', filter, gif]);
  if (ffmpeg.status !== 0) {
    console.error(ffmpeg.stderr.toString());
    process.exit(1);
  }
  const size = statSync(gif).size;
  console.log(`wrote ${path.relative(root, gif)} (${(size / 1e6).toFixed(1)} MB)`);
}

mkdirSync(videoDir, { recursive: true });
mkdirSync(gifDir, { recursive: true });

const browser = await chromium.launch();
try {
  await record('characters-list', recordList);
  await record('character-card', recordCard);
} finally {
  await browser.close();
}
