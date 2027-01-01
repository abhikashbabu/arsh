export function initializeInformationPage(root) {
  const controller = new AbortController();
  let disposed = false, opener, observer;
  const listen = (element, event, handler) => element?.addEventListener(event, handler, { signal: controller.signal });
  const dialog = root.querySelector('#cbModal'), reason = root.querySelector('#cbType');
  const callbackStatus = root.querySelector('#cbOk');
  root.querySelectorAll('[data-cb]').forEach(button => listen(button, 'click', event => {
    event.preventDefault(); opener = button;
    reason.value = button.dataset.cb; callbackStatus.style.display = 'none'; dialog.showModal();
  }));
  listen(root.querySelector('#cbX'), 'click', () => dialog.close());
  listen(dialog, 'click', event => { if (event.target === dialog) dialog.close(); });
  listen(dialog, 'close', () => opener?.focus());

  function enquiry(form, status, international) {
    if (!form || !status) return;
    listen(form, 'submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form), submit = form.querySelector('[type="submit"]');
      const original = submit.textContent, selectedReason = reason?.selectedOptions[0]?.textContent || 'Call back';
      const message = international ? [
        'International patient enquiry', `Country: ${fields.get('country') || ''}`,
        `Speciality: ${fields.get('speciality') || 'Not sure yet'}`,
        `Planned travel: ${fields.get('travel_month') || 'Not specified'}`,
        String(fields.get('message') || '').trim(),
      ].join('\n') : `Callback request from ${root.classList.contains('source-page-about') ? 'About ARSH' : 'International Patients'}: ${selectedReason}`;
      submit.disabled = true; submit.textContent = window.ArshI18n.t('Sending…'); form.setAttribute('aria-busy', 'true');
      status.style.display = 'none'; status.classList.remove('is-error');
      try {
        await window.ArshApi.post('enquiries', {
          name: String(fields.get('name') || '').trim(), phone: String(fields.get('phone') || '').trim(),
          email: String(fields.get('email') || '').trim(),
          subject: international ? 'International patient enquiry' : 'Request a call back', message,
        });
        if (disposed) return;
        status.textContent = window.ArshI18n.t(international ? 'Thank you. Your enquiry has been sent to our international patient desk.' : 'Thank you. Your callback request has been sent to our patient care team.');
        form.reset();
      } catch (error) {
        if (disposed) return;
        status.classList.add('is-error');
        status.textContent = window.ArshI18n.t(error.message || 'Unable to send your request. Please try again or call +91 92622 60554.');
      } finally {
        if (!disposed) { submit.disabled = false; submit.textContent = window.ArshI18n.t(original); status.style.display = 'block'; form.removeAttribute('aria-busy'); }
      }
    });
  }
  enquiry(root.querySelector('#cbForm'), callbackStatus, false);
  enquiry(root.querySelector('#ipForm'), root.querySelector('#ipOk'), true);
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
    }), { threshold: .08 });
    root.querySelectorAll('.ab-gap,.ab-mv,.ab-lead,.ab-tl li,.ab-depts a,.ab-vl,.ip-card,.ip-step,.ip-cty,.ip-g,.ip-box').forEach(element => {
      element.classList.add('rv'); observer.observe(element);
    });
  }
  window.__arshPageScriptCleanup = () => {
    disposed = true; controller.abort(); observer?.disconnect();
    if (dialog?.open) dialog.close();
  };
}
