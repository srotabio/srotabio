const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'script.js'), 'utf8');

function element(properties = {}) {
  const handlers = new Map();
  return Object.assign({
    handlers,
    dataset: {},
    addEventListener(type, listener) { handlers.set(type, listener); },
    setAttribute() {},
    removeAttribute() {},
    focus() {},
    async fire(type) {
      const event = {preventDefault() { this.defaultPrevented = true; }};
      await handlers.get(type)?.(event);
      return event;
    },
  }, properties);
}

function page({pixel = 'available', calendar = true, request = 'resolve'} = {}) {
  const calls = [];
  const emailLinks = [element(), element()];
  const calendarLinks = [element(), element(), element()];
  const calendarBlocks = calendarLinks.map(link => element({hidden: true, querySelector: () => link}));
  const status = element();
  const button = element({innerHTML: 'Get in touch', disabled: false});
  const field = value => element({value, validity: {valid: true}});
  const contactForm = element({
    elements: {
      name: field('Example Visitor'),
      phone: field(''),
      email: field('visitor@example.com'),
      _gotcha: field(''),
    },
    querySelector: () => button,
    resets: 0,
    reset() { this.resets++; },
  });
  const document = {
    querySelector(selector) {
      return {'#contact-form': contactForm, '#form-status': status}[selector] ?? null;
    },
    querySelectorAll(selector) {
      return {'[data-contact-email]': emailLinks, '[data-book-call]': calendarBlocks}[selector] ?? [];
    },
    addEventListener() {},
  };
  const window = {SROTA_SITE_CONFIG: {
    calendarUrl: calendar ? 'https://example.com/book' : '',
    contactForm: {action: 'https://example.com/submit', fields: {name: 'n', phone: 'p', email: 'e'}},
  }};
  if (pixel !== 'missing') window.fbq = (...args) => {
    if (pixel === 'throwing') throw new Error('Analytics unavailable');
    calls.push(args);
  };
  let fetches = 0;
  const fetch = async () => {
    fetches++;
    if (request === 'reject') throw new Error('Network unavailable');
    return {type: 'opaque'};
  };
  vm.runInNewContext(source, {window, document, fetch, URLSearchParams});
  return {
    calls, emailLinks, calendarLinks, calendarBlocks, contactForm, status, button,
    fetches: () => fetches,
    events: () => JSON.parse(JSON.stringify(calls)),
  };
}

test('loading a page does not emit Contact or duplicate PageView', () => {
  assert.deepEqual(page().events(), []);
});

test('each configured booking button retains its destination and emits one booking intent', async () => {
  const p = page();
  for (const [index, link] of p.calendarLinks.entries()) {
    assert.equal(link.href, 'https://example.com/book');
    assert.equal(p.calendarBlocks[index].hidden, false);
    const event = await link.fire('click');
    assert.equal(event.defaultPrevented, undefined);
  }
  assert.deepEqual(p.events(), Array.from({length: 3}, () => ['track', 'Contact', {contact_action: 'booking_click'}]));
});

test('missing calendar configuration leaves buttons hidden and untracked', async () => {
  const p = page({calendar: false});
  for (const [index, link] of p.calendarLinks.entries()) {
    assert.equal(p.calendarBlocks[index].hidden, true);
    await link.fire('click');
  }
  assert.deepEqual(p.events(), []);
});

test('enquiry email links emit email intent without preventing navigation', async () => {
  const p = page();
  const event = await p.emailLinks[0].fire('click');
  assert.equal(event.defaultPrevented, undefined);
  assert.deepEqual(p.events(), [['track', 'Contact', {contact_action: 'email_click'}]]);
});

test('a resolved opaque form request emits one dispatch event without submitted values', async () => {
  const p = page();
  await p.contactForm.fire('submit');
  assert.equal(p.fetches(), 1);
  assert.equal(p.contactForm.resets, 1);
  assert.equal(p.button.disabled, false);
  assert.equal(p.status.dataset.state, 'success');
  assert.deepEqual(p.events(), [['track', 'Contact', {contact_action: 'form_request_sent'}]]);
});

test('invalid and honeypot submissions emit no event or request', async () => {
  for (const invalid of ['name', 'honeypot', 'email']) {
    const p = page();
    if (invalid === 'name') p.contactForm.elements.name.value = '';
    if (invalid === 'honeypot') p.contactForm.elements._gotcha.value = 'bot';
    if (invalid === 'email') p.contactForm.elements.email.validity.valid = false;
    await p.contactForm.fire('submit');
    assert.equal(p.fetches(), 0);
    assert.deepEqual(p.events(), []);
  }
});

test('a failed request emits no Contact and preserves retry behaviour', async () => {
  const p = page({request: 'reject'});
  await p.contactForm.fire('submit');
  assert.deepEqual(p.events(), []);
  assert.equal(p.contactForm.resets, 0);
  assert.equal(p.status.dataset.state, 'error');
  assert.equal(p.button.disabled, false);
});

test('missing or throwing Pixel never prevents contact actions or successful forms', async () => {
  for (const pixel of ['missing', 'throwing']) {
    const p = page({pixel});
    assert.equal((await p.calendarLinks[0].fire('click')).defaultPrevented, undefined);
    assert.equal((await p.emailLinks[0].fire('click')).defaultPrevented, undefined);
    await p.contactForm.fire('submit');
    assert.equal(p.contactForm.resets, 1);
    assert.equal(p.status.dataset.state, 'success');
    assert.equal(p.button.disabled, false);
  }
});

test('only business-enquiry mail links are marked; privacy requests stay excluded', () => {
  for (const name of ['index.html', 'contact.html']) {
    const html = fs.readFileSync(path.join(root, name), 'utf8');
    const marked = html.match(/<a\b[^>]*data-contact-email[^>]*>/g) ?? [];
    assert.equal(marked.length, 1);
    assert.match(marked[0], /href="mailto:contact@srotabio\.com"/);
  }
  const privacy = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');
  assert.doesNotMatch(privacy, /data-contact-email/);
});
