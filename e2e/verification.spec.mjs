import {test, expect} from '@playwright/test';

const endpoint = 'https://cloudflare-dns.com/dns-query*';
// Public-shaped synthetic fixture. Every lookup is intercepted: no claim that
// this domain is owned, and no live provider success is inferred from this test.
const domain = 'tmail-e2e-fixture.com';

test('DNS needs explicit consent; a wrong challenge never verifies; a matching response is session scoped', async ({page}) => {
  const lookups = [];
  let recordName = '', recordValue = '', matches = false;
  await page.route(endpoint, async route => {
    lookups.push(route.request().url());
    await route.fulfill({
      status: 200,
      headers: {'content-type': 'application/dns-json', 'access-control-allow-origin': '*'},
      body: JSON.stringify({Status: 0, TC: false, Question: [{name: `${recordName}.`, type: 16}],
        Answer: [{name: `${recordName}.`, type: 16, TTL: 300, data: JSON.stringify(matches ? recordValue : 'wrong-challenge')}] }),
    });
  });
  await page.goto('./verify.html');
  await expect(page.locator('.demo-ribbon')).toBeVisible();
  await page.locator('#domain').fill(domain);
  await page.locator('#domain').press('Enter');
  await expect(page.locator('#challenge-card')).toBeVisible();
  recordName = await page.locator('#record-name').inputValue();
  recordValue = await page.locator('#record-value').inputValue();
  expect(recordName).toBe(`_tmail-challenge.${domain}`);
  expect(recordValue).toMatch(new RegExp(`^tmail-domain-verification=v1:${domain}:[0-9a-f]{64}$`));
  await expect(page.locator('#check-domain')).toBeDisabled();
  expect(lookups).toEqual([]);
  await page.locator('#lookup-consent').check();
  expect(lookups).toEqual([]);
  await page.locator('#check-domain').click();
  await expect(page.locator('#check-domain')).toBeEnabled();
  await expect(page.locator('#verification-result')).not.toBeVisible();
  expect(lookups).toHaveLength(1);
  matches = true;
  await page.locator('#check-domain').click();
  await expect(page.locator('#verification-result')).toBeVisible();
  await expect(page.locator('#verified-domain')).toHaveText(domain);
  await expect(page.locator('#verification-result')).toContainText('Domain control verified');
  await expect(page.locator('#verification-result')).toContainText('does not establish a legal identity');
  expect(new URL(lookups[1]).searchParams.get('name')).toBe(recordName);
  expect(new URL(lookups[1]).searchParams.get('type')).toBe('TXT');
  await page.reload();
  await expect(page.locator('#verification-result')).not.toBeVisible();
  await expect(page.locator('#challenge-card')).not.toBeVisible();
  expect(lookups).toHaveLength(2);
});

test('a provider failure cannot leave a successful-looking result', async ({page}) => {
  await page.route(endpoint, route => route.abort('failed'));
  await page.goto('./verify.html');
  await page.locator('#domain').fill(domain);
  await page.locator('#generate-challenge').click();
  await page.locator('#lookup-consent').check();
  await page.locator('#check-domain').click();
  await expect(page.locator('#check-domain')).toBeEnabled();
  await expect(page.locator('#verification-result')).not.toBeVisible();
  await expect(page.locator('#verify-status')).not.toBeEmpty();
});

for (const locale of ['ar', 'ur']) {
  test(`verification instructions are usable in ${locale} without horizontal scrolling`, async ({page}) => {
    await page.goto(`./verify.html?lang=${locale}`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await page.locator('#domain').fill(domain);
    await page.locator('#generate-challenge').click();
    await expect(page.locator('#record-name')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#record-value')).toHaveAttribute('dir', 'ltr');
    const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(widths[0]).toBeLessThanOrEqual(widths[1] + 1);
    await expect(page.locator('.demo-ribbon')).toBeVisible();
  });
}
