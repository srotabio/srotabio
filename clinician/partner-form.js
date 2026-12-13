(() => {
  const form = document.getElementById('partner-form');
  const {name, email, whatsapp, _gotcha} = form.elements;
  const status = document.getElementById('partner-status');
  const button = form.querySelector('button[type="submit"]');
  const fields = [name, email, whatsapp];
  for (const field of fields) field.addEventListener('input', () => {
    field.removeAttribute('aria-invalid');
    status.textContent = '';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || _gotcha.value) return;
    for (const field of fields) {
      field.value = field.value.trim();
      field.removeAttribute('aria-invalid');
    }
    function error(field, message) {
      field.setAttribute('aria-invalid', 'true');
      status.textContent = message;
      field.focus();
    }
    if (!name.value) return error(name, 'Please enter your name.');
    if (!email.value && !whatsapp.value) return error(email, 'Please enter an email address or WhatsApp number.');
    if (email.value && !email.validity.valid) return error(email, 'Please enter a valid email address.');
    const digits = whatsapp.value.replace(/\D/g, '');
    if (whatsapp.value && (!/^\+?[\d\s()-]+$/.test(whatsapp.value) || digits.length < 7 || digits.length > 15)) return error(whatsapp, 'Please enter a valid WhatsApp number.');
    const target = window.SROTA_SITE_CONFIG?.clinicianInquiryForm;
    if (!target?.action || !target.fields) {
      status.textContent = 'Please send your inquiry to contact@srotabio.com.';
      return;
    }
    const body = new URLSearchParams({[target.fields.name]: name.value});
    if (email.value) body.set(target.fields.email, email.value);
    if (whatsapp.value) body.set(target.fields.whatsapp, whatsapp.value);
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = '';
    try {
      // Same cross-origin Google Forms transport as the existing clinicians page.
      const response = await fetch(target.action, {method:'POST', mode:'no-cors', body});
      if (response.type !== 'opaque' && !response.ok) throw new Error('Inquiry unavailable');
      form.reset();
      status.textContent = 'Thank you for getting in touch! Our team will reach out soon.';
    } catch {
      status.textContent = 'We couldn’t send your details. Please try again or email contact@srotabio.com.';
    } finally {
      button.disabled = false;
      button.textContent = 'Submit details';
    }
  });
  button.disabled = false;
})();
