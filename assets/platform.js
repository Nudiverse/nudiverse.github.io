/* Shared browser safeguards. No network submissions or external services. */
(() => {
  'use strict';
  const emailPattern = /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
  function openEmailDraft({ inbox, subject, body, status, recipientLabel = 'Nudiverse' }) {
    if (!emailPattern.test(inbox)) {
      status.textContent = 'The contact address is unavailable. Download your draft to keep it.';
      return;
    }
    const makeURL = text => 'mailto:' + inbox + '?subject=' +
      encodeURIComponent(subject.slice(0, 160)) + '&body=' + encodeURIComponent(text);
    let url = makeURL(body);
    const shortened = url.length > 1800;
    if (shortened) {
      url = makeURL('Hello ' + recipientLabel + ',\n\nI would like to discuss: ' +
        subject.slice(0, 160) +
        '\n\nI will attach the full draft downloaded from your website.\n\nThank you.');
    }
    // The event lets browser tests inspect the handoff without opening an email app.
    const event = new CustomEvent('nudiverse:email-draft', {
      cancelable: true, detail: { url, shortened }
    });
    if (document.dispatchEvent(event)) window.location.href = url;
    status.textContent = shortened
      ? 'Email draft requested. Download your full brief and attach it, then review and send from your email app. You can also email ' + inbox + ' directly.'
      : 'Email draft requested. Review and send from your email app. If it does not open, download the draft and email ' + inbox + ' directly.';
  }
  window.Nudiverse = Object.freeze({
    validEmail: value => typeof value === 'string' && emailPattern.test(value),
    openEmailDraft
  });
  // Prevent personal data being added to a URL if a later script fails.
  document.addEventListener('submit', event => {
    if (event.target.matches('[data-local-form]')) event.preventDefault();
  });
  document.querySelectorAll('input[type="url"]').forEach(input => {
    const validate = () => {
      let valid = !input.value;
      try { valid = ['https:', 'http:'].includes(new URL(input.value).protocol); } catch {}
      input.setCustomValidity(valid ? '' : 'Use a complete website address starting with https:// or http://.');
    };
    input.addEventListener('input', validate);
    validate();
  });
})();
