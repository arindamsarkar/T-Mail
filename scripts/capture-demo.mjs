// Reproducible captures of the real app using synthetic sample messages only.
// Requires npm ci, a Playwright Chromium install, and Python 3 with Pillow.
import {chromium} from '@playwright/test';
import {mkdir, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createDemoServer} from './serve.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'docs', 'media');
const frames = await mkdtemp(join(tmpdir(), 'tmail-capture-'));
const python = process.env.TMAIL_PYTHON || 'python3';
execFileSync(python, ['-c', 'from PIL import Image'], {stdio: 'pipe'});
const server = createDemoServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
let browser;

try {
  await mkdir(output, {recursive: true});
  browser = await chromium.launch({
    ...(process.env.TMAIL_CHROMIUM_EXECUTABLE ? {executablePath: process.env.TMAIL_CHROMIUM_EXECUTABLE} : {}),
  });
  const context = await browser.newContext({
    viewport: {width: 1280, height: 900}, locale: 'en-US', timezoneId: 'Asia/Kolkata',
    colorScheme: 'light', reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  // Keep timer-dependent frames repeatable without waiting for real seconds.
  await page.clock.install({time: new Date('2026-12-13T10:00:00Z')});
  await page.goto(url);
  await page.locator('#message-list .message-item').first().waitFor();
  await page.screenshot({path: join(output, 'tmail-desktop.png')});
  await page.screenshot({path: join(frames, '01.png')});

  await page.locator('#compose-button').click();
  await page.locator('#draft-recipient').fill('maya@tmail.example');
  await page.locator('#draft-subject').fill('A small correction, clearly handled');
  await page.locator('#draft-body').fill('Hi Maya,\n\nOur meeting starts at 3 pm.\nनमस्ते · مرحبًا · 你好 · 👋🏽\n\nThis is a fictional demo message.');
  await page.screenshot({path: join(frames, '02.png')});
  await page.locator('#compose-form button[type="submit"]').click();
  await page.locator('#utility-dialog').getByRole('button', {name: 'Continue simulation', exact: true}).click();
  await page.locator('#send-status').waitFor();
  await page.screenshot({path: join(frames, '03.png')});

  await page.locator('#try-recall').click();
  await page.locator('#utility-dialog .copy-row').first().waitFor();
  await page.screenshot({path: join(frames, '04.png')});
  await page.locator('#utility-dialog').getByRole('button', {name: /Simulate open/}).first().click();
  await page.locator('#utility-dialog').getByRole('button', {name: /Recall selected/}).click();
  await page.screenshot({path: join(output, 'tmail-recall.png')});
  await page.screenshot({path: join(frames, '05.png')});

  const mobile = await browser.newContext({
    viewport: {width: 375, height: 812}, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce',
  });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(url);
  await mobilePage.locator('#language-select').selectOption('ar');
  await mobilePage.locator('.mail-app').scrollIntoViewIfNeeded();
  await mobilePage.screenshot({path: join(output, 'tmail-mobile-rtl.png')});

  const encode = [
    'from PIL import Image',
    'from pathlib import Path',
    'import sys',
    'paths=sorted(Path(sys.argv[1]).glob("*.png"))',
    'frames=[Image.open(p).convert("RGB").resize((960,675),Image.Resampling.LANCZOS) for p in paths]',
    'palette=frames[0].quantize(colors=128)',
    'frames=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]',
    'frames[0].save(sys.argv[2],save_all=True,append_images=frames[1:],duration=[1800,2000,1800,2200,3000],loop=0,optimize=True,disposal=2)',
  ].join('\n');
  execFileSync(python, ['-c', encode, frames, join(output, 'tmail-demo.gif')], {stdio: 'inherit'});
  console.log('Captured docs/media/tmail-desktop.png, tmail-recall.png, tmail-mobile-rtl.png and tmail-demo.gif.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  await rm(frames, {recursive: true, force: true});
}
