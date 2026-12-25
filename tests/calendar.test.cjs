const assert = require('node:assert/strict');
const {test} = require('node:test');
const {execFileSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {chromium} = require('playwright');

const origin = 'https://site.test';
const event = {event: 'open_intro_calendar'};
const files = execFileSync('git', ['ls-files', '*.html'], {encoding: 'utf8'}).trim().split('\n');

test('calendar links across the site', async t => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const context = await browser.newContext();
  // Serve the checkout in memory. No requests reach analytics or Calendar.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'calendar.google.com') return route.fulfill({body: 'Calendar'});
    if (url.origin !== origin) return route.abort();
    const file = url.pathname.slice(1);
    if (file === 'book') return route.fulfill({path: 'book/index.html'});
    if (file === 'book/index.html') {
      // Simulate a browser that has disabled automatic refresh.
      const body = readFileSync(file, 'utf8').replace(/<meta http-equiv="refresh"[^>]+>/i, '');
      return route.fulfill({contentType: 'text/html', body});
    }
    if (files.includes(file) || /^(site-config|script|programs)\.js$/.test(file) ||
        /^[\w-]+\.css$/.test(file)) return route.fulfill({path: file});
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const opens = () => page.evaluate(() => (window.dataLayer || []).filter(x => x.event === 'open_intro_calendar'));
  async function activate(action) {
    const [popup] = await Promise.all([page.waitForEvent('popup'), action()]);
    await popup.waitForURL('https://calendar.google.com/**');
    await popup.close();
  }

  let count = 0;
  for (const file of files) {
    if (!/book a free (introductory )?call|data-book-call/i.test(readFileSync(file, 'utf8'))) continue;
    await page.goto(origin + '/' + file + '?test=private');
    assert.deepEqual(await opens(), [], file);
    const links = page.getByRole('link', {name: /book a free (introductory )?call/i, includeHidden: true});
    assert.ok(await links.count(), file);
    if (file === 'book/index.html') {
      assert.match(await links.getAttribute('href'), /^https:\/\/calendar\.google\.com\//);
      // Record the queue before this same-tab navigation unloads the document.
      const snapshot = page.waitForEvent('console', msg => msg.text().startsWith('queue='));
      await page.evaluate(() => window.addEventListener('click', () =>
        console.log('queue=' + JSON.stringify(window.dataLayer))));
      await links.click();
      await page.waitForURL('https://calendar.google.com/**');
      assert.equal((await snapshot).text(), 'queue=' + JSON.stringify([event]));
      continue;
    }
    await page.evaluate(() => {
      window.meta = [];
      window.fbq = (...args) => window.meta.push(args);
    });
    for (const [i, link] of (await links.all()).entries()) {
      assert.equal(await link.getAttribute('href'), '/book', file);
      assert.equal(await link.getAttribute('target'), '_blank');
      if (await link.evaluate(a => !!a.closest('nav'))) {
        await page.setViewportSize({width: 390, height: 844});
        await page.locator('.menu-toggle').click();
      } else {
        await page.setViewportSize({width: 1440, height: 900});
        if (!(await link.isVisible())) await page.locator('#tab-lifestyle').click();
      }
      await activate(() => link.click());
      assert.deepEqual(await opens(), Array(i + 1).fill(event), file);
      assert.deepEqual(await page.evaluate(() => window.meta.shift()),
        ['track', 'Contact', {contact_action: 'booking_click'}]);
      assert.equal(await page.evaluate(() => window.meta.length), 0);
      count++;
    }
  }
  assert.ok(count >= 19);
  t.diagnostic(count + ' site buttons plus the manual redirect fallback');

  await page.setViewportSize({width: 390, height: 844});
  await page.goto(origin + '/contact.html');
  await page.locator('.menu-toggle').click();
  const nav = page.locator('nav [data-book-call] a');
  await nav.click({button: 'right'});
  await page.keyboard.press('Escape');
  assert.deepEqual(await opens(), []);
  const link = page.locator('#book-call a');
  await activate(() => link.locator('span').click());
  await activate(() => link.press('Enter'));
  await link.click({button: 'middle'});
  assert.deepEqual(await opens(), [event, event, event]);
  await page.evaluate(() => { window.dataLayer.push = () => { throw Error('blocked'); }; });
  await activate(() => link.click());
});
