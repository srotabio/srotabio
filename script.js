const config = window.SROTA_SITE_CONFIG ?? {};
const form = document.querySelector('#waitlist-form');
const email = document.querySelector('#email');
const status = document.querySelector('#form-status');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();
menu?.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  menu.querySelector('span').textContent = open ? '−' : '+';
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    menu.click();
    menu.focus();
  }
});
function showStatus(message, state) {
  status.textContent = message;
  status.dataset.state = state;
}
// Contact measures an initiated enquiry, not a confirmed appointment or enrolment.
function trackContactAction(action) {
  if (typeof window.fbq !== 'function') return;
  try {
    window.fbq('track', 'Contact', {contact_action: action});
  } catch {
    // Analytics must never interrupt navigation or form handling.
  }
}
document.querySelectorAll('[data-contact-email]').forEach(link => {
  link.addEventListener('click', () => trackContactAction('email_click'));
});
form?.addEventListener('submit', async event => {
  event.preventDefault();
  email.value = email.value.trim();
  if (!email.validity.valid) {
    email.setAttribute('aria-invalid', 'true');
    showStatus('Please enter a valid email address.', 'error');
    email.focus();
    return;
  }
  email.removeAttribute('aria-invalid');
  const endpoint = config.waitlistEndpoint?.trim();
  if (!endpoint) {
    showStatus('Signups are not open yet. Please contact us at contact@srotabio.com.', 'error');
    return;
  }
  const button = form.querySelector('button[type=submit]');
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Submitting…';
  try {
    const response = await fetch(endpoint, {method:'POST', body:new FormData(form), headers:{Accept:'application/json'}});
    if (!response.ok) throw new Error('Signup unavailable');
    form.reset();
    showStatus('Thank you. Your interest has been received.', 'success');
  } catch {
    showStatus('We couldn’t save your interest. Please try again or email contact@srotabio.com.', 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
});
// A link activation cannot confirm a booking on the external calendar.
function trackCalendarOpen(event) {
  if (event.defaultPrevented) return;
  const expectedButton = event.type === 'auxclick' ? 1 : 0;
  if (event.button !== expectedButton) return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event: 'open_intro_calendar'});
  } catch {
    // A blocked or broken tag manager must leave the link and Meta independent.
  }
  trackContactAction('booking_click');
}
const calendarUrl = config.calendarUrl?.trim();
document.querySelectorAll('[data-book-call] a, a[data-calendar-fallback]').forEach(link => {
  const block = link.closest('[data-book-call]');
  if (block) {
    if (!calendarUrl) return;
    link.href = calendarUrl;
    block.hidden = false;
  }
  link.addEventListener('click', trackCalendarOpen);
  link.addEventListener('auxclick', trackCalendarOpen);
});
const contactForm = document.querySelector('#contact-form');
contactForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const name = contactForm.elements.name;
  const phone = contactForm.elements.phone;
  const mail = contactForm.elements.email;
  [name, phone, mail].forEach(field => {
    field.value = field.value.trim();
    field.removeAttribute('aria-invalid');
  });
  const phoneDigits = phone.value.replace(/\D/g, '');
  let invalid;
  if (!name.value) invalid = [name, 'Please enter your name.'];
  else if (!phone.value && !mail.value) invalid = [phone, 'Please share a phone number or an email address.'];
  else if (phone.value && (!/^\+?[\d\s()-]+$/.test(phone.value) || phoneDigits.length < 7 || phoneDigits.length > 15)) invalid = [phone, 'Please enter a valid phone number.'];
  else if (mail.value && !mail.validity.valid) invalid = [mail, 'Please enter a valid email address.'];
  if (invalid) {
    invalid[0].setAttribute('aria-invalid', 'true');
    showStatus(invalid[1], 'error');
    invalid[0].focus();
    return;
  }
  if (contactForm.elements._gotcha.value) return;
  const target = config.contactForm ?? {};
  if (!target.action?.trim()) {
    showStatus('This form is not open yet. Please contact us at contact@srotabio.com.', 'error');
    return;
  }
  const body = new URLSearchParams();
  body.append(target.fields.name, name.value);
  body.append(target.fields.phone, phone.value);
  body.append(target.fields.email, mail.value);
  const button = contactForm.querySelector('button[type=submit]');
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Sending…';
  try {
    // Google Forms does not send CORS headers, so the response cannot be read.
    await fetch(target.action.trim(), {method:'POST', mode:'no-cors', body});
    // The opaque response confirms dispatch, not acceptance by Google Forms.
    trackContactAction('form_request_sent');
    contactForm.reset();
    showStatus('Thank you. Our team will be in touch soon.', 'success');
  } catch {
    showStatus('We couldn’t send your details. Please try again or email contact@srotabio.com.', 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
});
