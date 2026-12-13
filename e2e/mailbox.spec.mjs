import {test, expect} from '@playwright/test';

async function openNavigation(page) {
  const menu = page.locator('#mobile-navigation');
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') !== 'true') await menu.click();
}

async function openComposer(page) {
  await openNavigation(page);
  await page.locator('#compose-button').click();
  await expect(page.locator('#compose-dialog')).toBeVisible();
}

async function fillDraft(page, {to = 'friend@tmail.example', subject = 'Synthetic release notes', body = 'नमस्ते 🌍 مرحبًا — a fictional message.'} = {}) {
  await page.locator('#draft-recipient').fill(to);
  await page.locator('#draft-subject').fill(subject);
  await page.locator('#draft-body').fill(body);
}

async function queueDraft(page) {
  await page.locator('#compose-form button[type="submit"]').click();
  await page.locator('#utility-dialog').getByRole('button', {name: 'Continue simulation', exact: true}).click();
  await expect(page.locator('#compose-dialog')).not.toBeVisible();
  await expect(page.locator('#send-status')).toBeVisible();
}

async function chooseFolder(page, name) {
  await openNavigation(page);
  await page.locator('#folder-nav').getByRole('button', {name: new RegExp(name, 'i')}).click();
}

async function assertNoHorizontalOverflow(page) {
  const dimensions = await page.evaluate(() => ({width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth}));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 1);
}

test('opens a labelled demo without app errors or unsolicited external requests', async ({page, baseURL}) => {
  const errors = [];
  const external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).origin !== new URL(baseURL).origin) external.push(request.url());
  });
  await page.goto('./');
  await expect(page.locator('.demo-ribbon').first()).toBeVisible();
  await expect(page.locator('#message-list .message-item').first()).toBeVisible();
  await openComposer(page);
  await expect(page.locator('#compose-dialog .demo-ribbon')).toBeVisible();
  await fillDraft(page);
  await page.locator('#close-compose').click();
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  await assertNoHorizontalOverflow(page);
});

test('a paid feature preview never changes the verification badge', async ({page}) => {
  await page.goto('./');
  await openNavigation(page);
  const details = page.locator('.identity-lab');
  if (!(await details.getAttribute('open') !== null)) await details.locator('summary').click();
  await page.locator('#verification-select').selectOption('verified');
  await page.locator('#plan-select').selectOption('free');
  const badge = page.locator('#account-badge .verification-badge');
  const freeBadge = await badge.getAttribute('class');
  const freeMeaning = await badge.getAttribute('aria-label');
  await page.locator('#plan-select').selectOption('plus');
  await expect(badge).toHaveAttribute('class', freeBadge);
  await expect(badge).toHaveAttribute('aria-label', freeMeaning);
  expect(freeBadge).not.toContain('premium');
  await page.locator('#verification-select').selectOption('unverified');
  await expect(page.locator('#account-badge svg')).toHaveCount(0);
});

test('badge, settings and about dialogs each retain a visible demo label', async ({page}) => {
  await page.goto('./');
  await openNavigation(page);
  await page.locator('#account-badge button').click();
  await expect(page.locator('#badge-dialog .demo-ribbon')).toBeVisible();
  await page.keyboard.press('Escape');
  for (const id of ['settings-button', 'about-button']) {
    await page.locator(`#${id}`).click();
    await expect(page.locator('#utility-dialog .demo-ribbon')).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('real-service requirements stay visibly separate from the demo', async ({page}) => {
  await page.goto('./service.html');
  await expect(page.locator('.demo-ribbon')).toBeVisible();
  await expect(page.locator('h1')).toBeVisible();
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1] + 1);
});

test('autosaved Unicode draft survives reload and can be reopened', async ({page}) => {
  await page.goto('./');
  await openComposer(page);
  await fillDraft(page, {subject: 'Refresh keeps this demo draft 👋🏽', body: 'ہمارا ڈرافٹ · নমস্কার · 繁體中文 · 👨‍👩‍👧‍👦'});
  await page.reload();
  await chooseFolder(page, 'Drafts');
  await page.locator('.message-item').filter({hasText: 'Refresh keeps this demo draft 👋🏽'}).click();
  await page.locator('#reader-actions').getByRole('button', {name: /Edit draft/}).click();
  await expect(page.locator('#draft-recipient')).toHaveValue('friend@tmail.example');
  await expect(page.locator('#draft-body')).toHaveValue('ہمارا ڈرافٹ · নমস্কার · 繁體中文 · 👨‍👩‍👧‍👦');
});

test('queued send can be cancelled after reload before its deadline', async ({page}) => {
  await page.clock.install({time: new Date('2026-12-13T10:00:00Z')});
  await page.goto('./');
  await openComposer(page);
  await fillDraft(page);
  await queueDraft(page);
  await page.reload();
  await chooseFolder(page, 'Outbox');
  await page.locator('#message-list .message-item').first().click();
  await page.locator('#send-status button').click();
  await expect(page.locator('#compose-dialog')).toBeVisible();
  await expect(page.locator('#draft-body')).toHaveValue('नमस्ते 🌍 مرحبًا — a fictional message.');
  await page.locator('#close-compose').click();
  await chooseFolder(page, 'Outbox');
  await expect(page.locator('#message-list .message-item')).toHaveCount(0);
});

test('reload reconciles overdue queued mail without reviving its undo window', async ({page}) => {
  await page.clock.install({time: new Date('2026-12-13T10:00:00Z')});
  await page.goto('./');
  await openComposer(page);
  await fillDraft(page, {subject: 'Deadline remains absolute'});
  await queueDraft(page);
  await page.clock.setSystemTime(new Date('2026-12-13T10:00:30Z'));
  await page.reload();
  await chooseFolder(page, 'Sent');
  await expect(page.locator('.message-item').filter({hasText: 'Deadline remains absolute'})).toBeVisible();
  await chooseFolder(page, 'Outbox');
  await expect(page.locator('#message-list .message-item')).toHaveCount(0);
});

test('guided recall withdraws only unread internal copies and persists the result', async ({page}) => {
  await page.goto('./');
  await page.locator('#try-recall').click();
  const dialog = page.locator('#utility-dialog');
  await expect(dialog.locator('.demo-ribbon')).toBeVisible();
  await expect(dialog.locator('.copy-row')).toHaveCount(3);
  await expect(dialog.locator('.copy-row input[type="checkbox"]')).toHaveCount(2);
  await dialog.getByRole('button', {name: /Simulate open/}).first().click();
  await expect(dialog.locator('.copy-row input[type="checkbox"]')).toHaveCount(1);
  await dialog.getByRole('button', {name: /Recall selected/}).click();
  await expect(dialog.locator('.copy-status').filter({hasText: /Recalled/i})).toHaveCount(1);
  await expect(dialog.locator('.copy-status').filter({hasText: /Opened/i})).toHaveCount(1);
  await expect(dialog.locator('.copy-status').filter({hasText: /External/i})).toHaveCount(1);
  await page.reload();
  await chooseFolder(page, 'Sent');
  await page.locator('#message-list .message-item').first().click();
  await page.locator('#send-status button').click();
  await expect(dialog.locator('.copy-status').filter({hasText: /Recalled/i})).toHaveCount(1);
  await expect(dialog.locator('.copy-status').filter({hasText: /Opened/i})).toHaveCount(1);
});

test('keyboard navigation preserves focus; composer typing does not trigger shortcuts', async ({page}) => {
  await page.goto('./');
  const items = page.locator('#message-list .message-item');
  await items.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  const subject = await items.nth(1).locator('.message-item-subject').textContent();
  await page.keyboard.press('Enter');
  await expect(page.locator('#message-subject')).toHaveText(subject);
  await page.keyboard.press('Escape');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('c');
  await expect(page.locator('#draft-recipient')).toBeFocused();
  await page.locator('#draft-body').fill('c / s ? Arabic العربية 👋🏽');
  await expect(page.locator('#compose-dialog')).toBeVisible();
  await expect(page.locator('#utility-dialog')).not.toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#compose-dialog')).not.toBeVisible();
  await page.keyboard.press('/');
  await expect(page.locator('#search-input')).toBeFocused();
  await page.locator('#search-input').fill('c/s?');
  await expect(page.locator('#compose-dialog')).not.toBeVisible();
});

for (const locale of ['ar', 'ur']) {
  test(`${locale} stays within the viewport with usable navigation and dialogs`, async ({page}, testInfo) => {
    await page.goto('./');
    await page.locator('#language-select').selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await assertNoHorizontalOverflow(page);
    if (testInfo.project.name === 'mobile') {
      await page.locator('#mobile-navigation').click();
      await expect(page.locator('#mobile-navigation')).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#mail-sidebar')).toBeVisible();
    }
    await page.locator('#compose-button').click();
    await expect(page.locator('#compose-dialog .demo-ribbon')).toBeVisible();
    await page.locator('#draft-recipient').fill('friend@tmail.example');
    await page.locator('#draft-body').fill('سلام مرحبًا 👋🏽 — mixed text');
    await assertNoHorizontalOverflow(page);
    const size = await page.locator('#compose-dialog').boundingBox();
    expect(size.width).toBeLessThanOrEqual(page.viewportSize().width);
    await page.locator('#close-compose').click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
}

test('reset clears only this demo and leaves unrelated origin storage alone', async ({page}) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('unrelated-demo-test', 'keep-me'));
  await openComposer(page);
  await fillDraft(page, {subject: 'Remove this synthetic draft'});
  await page.locator('#close-compose').click();
  await page.locator('#reset-demo').click();
  await page.locator('#confirm-reset-demo').click();
  await chooseFolder(page, 'Drafts');
  await expect(page.locator('#message-list .message-item')).toHaveCount(0);
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('unrelated-demo-test'))).toBe('keep-me');
});

test('corrupt saved data does not crash the UI or silently overwrite the original', async ({page}) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('tmail-demo:state:v1', '{broken'));
  await page.reload();
  await expect(page.locator('#message-list .message-item').first()).toBeVisible();
  await expect(page.locator('.demo-ribbon').first()).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('tmail-demo:state:v1'))).toBe('{broken');
});

test('storage denied by browser settings still allows a usable session', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, 'getItem', {value() {throw new DOMException('Storage denied for test', 'SecurityError');}});
    Object.defineProperty(Storage.prototype, 'setItem', {value() {throw new DOMException('Storage denied for test', 'SecurityError');}});
  });
  await page.goto('./');
  await openComposer(page);
  await fillDraft(page, {subject: 'Memory-only browser fallback'});
  await page.locator('#close-compose').click();
  await chooseFolder(page, 'Drafts');
  await expect(page.locator('.message-item').filter({hasText: 'Memory-only browser fallback'})).toBeVisible();
  expect(errors).toEqual([]);
});
