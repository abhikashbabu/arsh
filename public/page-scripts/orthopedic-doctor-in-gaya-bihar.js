(function () {
  const root = document.querySelector('.source-page-orthopedic-doctor-in-gaya-bihar');
  if (!root) return;
  const controller = new AbortController();
  let disposed = false, submitting = false;
  const listen = (target, event, handler, options = {}) => target?.addEventListener(event, handler, { ...options, signal: controller.signal });

  // The shared React header owns its menus; this script only controls this page.
  root.querySelectorAll('.cx').forEach(carousel => {
    const track = carousel.querySelector('.snap'), previous = carousel.querySelector('.prev'), next = carousel.querySelector('.next');
    if (!track || !previous || !next) return;
    const update = () => { previous.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2; };
    listen(previous, 'click', () => track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' }));
    listen(next, 'click', () => track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }));
    listen(track, 'scroll', update, { passive: true });
    listen(window, 'resize', update);
    update();
  });

  const form = root.querySelector('#form'), status = root.querySelector('#success');
  const showStatus = (message, error) => {
    if (!status || disposed) return;
    status.textContent = window.ArshI18n.t(message);
    status.classList.remove('d-none', 'alert-success', 'alert-danger');
    status.classList.add(error ? 'alert-danger' : 'alert-success');
    status.setAttribute('role', error ? 'alert' : 'status');
  };
  const phoneInput = form?.querySelector('[name="phone"]');
  listen(phoneInput, 'input', () => phoneInput.setCustomValidity(window.ArshI18n.t('')));
  listen(form, 'submit', async event => {
    event.preventDefault();
    if (submitting) return;
    const fields = new FormData(form), name = String(fields.get('name') ?? form.querySelector('#fn')?.value ?? '').trim(), phone = String(fields.get('phone') ?? form.querySelector('#fp')?.value ?? '').trim();
    if (phoneInput) phoneInput.setCustomValidity(window.ArshI18n.t(!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, '')) ? 'Please enter a valid phone number.' : ''));
    if (!form.reportValidity()) return;
    if (!name) { showStatus('Please enter your full name.', true); form.querySelector('#fn')?.focus(); return; }
    const specialityId = form.dataset.specialityId || '', specialityName = form.dataset.specialityName || 'Specialist';
    const concern = String(fields.get('concern') ?? form.querySelector('#fc')?.value ?? '').trim(), message = String(fields.get('message') ?? form.querySelector('#fm')?.value ?? '').trim();
    const button = form.querySelector('[type="submit"]'), original = button.innerHTML;
    submitting = true; button.disabled = true; button.textContent = window.ArshI18n.t('Sending appointment request…'); form.setAttribute('aria-busy', 'true'); status?.classList.add('d-none');
    try {
      await window.ArshApi.post('enquiries', {
        name, phone, email: '', speciality_id: specialityId || undefined, concern,
        subject: `${specialityName} consultation request`,
        message: [`Speciality: ${specialityName}`, specialityId ? `Speciality ID: ${specialityId}` : '', concern ? `Concern: ${concern}` : '', message].filter(Boolean).join('\n'),
      });
      if (!disposed) {
        form.reset();
        showStatus('Thank you. Your appointment request has been sent. Our patient care team will contact you to confirm availability.', false);
      }
    } catch (error) {
      showStatus(error?.message || 'Unable to send your request. Please try again or call the hospital.', true);
    } finally {
      submitting = false;
      if (!disposed) { button.disabled = false; button.innerHTML = window.ArshI18n.html(original); form.removeAttribute('aria-busy'); }
    }
  });

  // FAQs still use Bootstrap; loading it must not delay the appointment form.
  if (!window.bootstrap && !document.querySelector('script[src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"]')) {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js';
    script.async = true;
    document.head.appendChild(script);
  }
  window.__arshPageScriptCleanup = () => { disposed = true; controller.abort(); };
})();
