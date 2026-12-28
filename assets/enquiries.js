/* Test copy: forms are not connected, so submitting reports that nothing was sent. */
(() => {
  'use strict';
  const partner = document.querySelector('#partner-send');
  if (partner) partner.disabled = false;
  document.addEventListener('submit', event => {
    if (!event.target.matches('form[data-enquiry]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    event.target.querySelector('[role=status]').textContent = 'Nothing was sent. Forms are not connected on this test copy.';
  }, true);
})();
