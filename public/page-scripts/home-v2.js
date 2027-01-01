;(function () {
  const root = document.querySelector('.source-page-home-v2');
  if (!root) return;
  const controller = new AbortController(), cleanups = [];
  let disposed = false;
  const listen = (target, event, handler, options = {}) => target?.addEventListener(event, handler, { ...options, signal: controller.signal });
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const finder = root.querySelector('#doctorForm');
  if (finder) {
    const speciality = finder.querySelector('#speciality'), doctor = finder.querySelector('#doctor');
    const options = [...doctor.options].slice(1).map(option => option.cloneNode(true));
    listen(speciality, 'change', () => {
      const matching = options.filter(option => !speciality.value || option.dataset.specialityId === speciality.value);
      doctor.replaceChildren(new Option(window.ArshI18n.t(matching.length ? 'Select doctor' : 'No doctors listed'), ''), ...matching.map(option => option.cloneNode(true)));
    });
    listen(finder, 'submit', event => {
      event.preventDefault();
      const slug = doctor.selectedOptions[0]?.dataset.slug;
      if (slug) { location.assign(`/doctors/${encodeURIComponent(slug)}`); return; }
      const params = new URLSearchParams(), query = finder.querySelector('#doctorSearch').value.trim();
      if (speciality.value) params.set('speciality_id', speciality.value);
      if (query) params.set('q', query);
      location.assign(`/doctors${params.size ? `?${params}` : ''}`);
    });
  }

  // Each tab group controls only its own panels.
  function tabs(buttonSelector, panelSelector, buttonKey, panelKey) {
    const buttons = [...root.querySelectorAll(buttonSelector)], panels = [...root.querySelectorAll(panelSelector)];
    buttons.forEach((button, index) => {
      button.type = 'button';
      button.setAttribute('role', 'tab');
      button.id = `home-${buttonKey}-tab-${index}`;
      const panel = panels.find(item => item.dataset[panelKey] === button.dataset[buttonKey]);
      if (panel) {
        panel.id = `home-${panelKey}-panel-${index}`;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', button.id);
        button.setAttribute('aria-controls', panel.id);
      }
      const activate = () => {
        if (buttonKey === 'g') root.dispatchEvent(new Event('arsh:stop-inline-stories', { bubbles: true }));
        buttons.forEach(item => {
          const on = item === button;
          item.classList.toggle('on', on);
          item.setAttribute('aria-selected', String(on));
          item.tabIndex = on ? 0 : -1;
        });
        panels.forEach(item => {
          const on = item.dataset[panelKey] === button.dataset[buttonKey];
          item.classList.toggle('on', on);
          item.hidden = !on;
        });
      };
      listen(button, 'click', activate);
      listen(button, 'keydown', event => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].click(); buttons[next].focus();
      });
      button.setAttribute('aria-selected', String(button.classList.contains('on')));
      button.tabIndex = button.classList.contains('on') ? 0 : -1;
    });
  }
  tabs('[data-fc]', '[data-fcp]', 'fc', 'fcp');
  tabs('#stories .gtab[data-g]', '#stories .gpanel', 'g', 'gp');

  const doctorGrid = root.querySelector('.doc-grid');
  root.querySelectorAll('[data-doctor-filter]').forEach(button => listen(button, 'click', () => {
    const filtered = button.dataset.doctorFilter !== 'all';
    doctorGrid?.classList.toggle('open', filtered);
    root.querySelectorAll('[data-doctor-filter]').forEach(item => {
      item.classList.toggle('on', item === button);
      item.setAttribute('aria-pressed', String(item === button));
    });
    root.querySelectorAll('[data-doctor-department]').forEach(card => {
      card.hidden = button.dataset.doctorFilter !== 'all' && card.dataset.doctorDepartment !== button.dataset.doctorFilter;
    });
  }));

  // A fixed image frame prevents the banner from moving the page during load.
  const hero = root.querySelector('#heroSlider');
  if (hero) {
    const slides = [...hero.querySelectorAll('.slide')], dots = [...hero.querySelectorAll('.dot')];
    let current = 0, timer, ticket = 0, animations = [], touchX = null;
    const stop = () => { clearInterval(timer); hero.classList.add('paused'); };
    const restart = () => {
      stop();
      if (slides.length > 1 && !reducedMotion && !document.hidden) {
        hero.classList.remove('paused');
        timer = setInterval(() => go(current + 1), 3000);
      }
    };
    const warm = () => {
      const image = slides[(current + 1) % slides.length]?.querySelector('img');
      if (image) { image.loading = 'eager'; image.fetchPriority = 'low'; }
    };
    async function go(index) {
      if (!slides.length) return;
      const next = (index + slides.length) % slides.length, request = ++ticket, direction = index < current ? -1 : 1;
      const image = slides[next].querySelector('img');
      if (image && next !== current) {
        image.loading = 'eager';
        try { await image.decode(); } catch { if (!image.complete || !image.naturalWidth) return; }
      }
      if (disposed || request !== ticket) return;
      const previous = current;
      animations.forEach(animation => animation.cancel()); animations = [];
      slides.forEach((slide, key) => {
        slide.classList.remove('is-leaving');
        slide.classList.toggle('on', key === next);
        slide.setAttribute('aria-hidden', String(key !== next));
        slide.inert = key !== next;
      });
      dots.forEach((dot, key) => {
        dot.classList.toggle('on', key === next);
        dot.classList.toggle('done', key < next);
        dot.setAttribute('aria-pressed', String(key === next));
      });
      current = next; warm();
      if (previous !== next && !reducedMotion && hero.classList.contains('hero--api')) {
        const outgoing = slides[previous], incoming = slides[next], options = { duration: 650, easing: 'cubic-bezier(.22,.61,.36,1)' };
        outgoing.classList.add('is-leaving');
        const leave = outgoing.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${-direction * 100}%)`, opacity: .65 }], options);
        const enter = incoming.animate([{ transform: `translateX(${direction * 100}%)`, opacity: .8 }, { transform: 'translateX(0)', opacity: 1 }], options);
        leave.onfinish = () => outgoing.classList.remove('is-leaving');
        animations = [leave, enter];
      }
    }
    listen(hero.querySelector('[data-slide-prev]'), 'click', () => { go(current - 1); restart(); });
    listen(hero.querySelector('[data-slide-next]'), 'click', () => { go(current + 1); restart(); });
    dots.forEach((dot, index) => listen(dot, 'click', () => { go(index); restart(); }));
    listen(hero, 'mouseenter', stop); listen(hero, 'mouseleave', restart);
    listen(hero, 'focusin', stop);
    listen(hero, 'focusout', event => { if (!hero.contains(event.relatedTarget)) restart(); });
    listen(hero, 'touchstart', event => { touchX = event.touches[0].clientX; }, { passive: true });
    listen(hero, 'touchend', event => {
      if (touchX == null) return;
      const distance = event.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(distance) > 50) { go(current + (distance < 0 ? 1 : -1)); restart(); }
    }, { passive: true });
    listen(document, 'visibilitychange', () => document.hidden ? stop() : restart());
    go(0); restart();
    cleanups.push(() => { ticket++; stop(); animations.forEach(animation => animation.cancel()); });
  }

  const insurance = root.querySelector('#tpaModal'), news = root.querySelector('#prModal');
  const insuranceSearch = insurance?.querySelector('#tpaSearch');
  const insuranceRows = [...(insurance?.querySelectorAll('[data-tpa-search]') || [])];
  listen(insuranceSearch, 'input', () => {
    const words = insuranceSearch.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let matches = 0;
    insuranceRows.forEach(row => {
      const text = row.dataset.tpaSearch.toLocaleLowerCase();
      row.hidden = !words.every(word => text.includes(word));
      if (!row.hidden) matches++;
    });
    const empty = insurance.querySelector('#tpaEmpty');
    if (empty && insuranceRows.length) empty.hidden = matches > 0;
  });
  let insuranceOpener = null;
  listen(root, 'click', event => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target?.closest('[data-tpa]');
    if (trigger && insurance) {
      event.preventDefault(); insuranceOpener = trigger;
      if (typeof insurance.showModal === 'function') insurance.showModal();
      else location.assign('/contact');
    }
    if (target?.closest('[data-close]')) target.closest('dialog')?.close();
    if (target?.closest('#tpaModal [data-cb]')) insurance?.close();
  });
  listen(insurance, 'click', event => { if (event.target === insurance) insurance.close(); });
  listen(insurance, 'close', () => insuranceOpener?.focus());
  if (news) {
    let pending = true;
    const showPopup = () => {
      if (pending && !disposed && root.isConnected && !document.querySelector('dialog[open]')) {
        news.show(); pending = false;
      }
    };
    const timer = setTimeout(showPopup, 1800);
    cleanups.push(() => clearTimeout(timer));
    // If another dialog was open at startup, show the announcement after it closes.
    listen(root, 'close', showPopup, { capture: true });
    listen(news, 'keydown', event => { if (event.key === 'Escape') { event.preventDefault(); news.close(); } });
    listen(news, 'click', event => { if (event.target instanceof Element && event.target.closest('a,[data-cb]')) news.close(); });
  }
  cleanups.push(() => { if (insurance?.open) insurance.close(); if (news?.open) news.close(); });

  const dialog = root.querySelector('#cbModal'), callbackType = root.querySelector('#cbType');
  let opener = null;
  listen(root, 'click', event => {
    const trigger = event.target instanceof Element ? event.target.closest('[data-cb]') : null;
    if (!trigger || !dialog) return;
    event.preventDefault(); opener = trigger;
    callbackType.value = trigger.dataset.cb || 'callback';
    root.querySelector('#cbOk').style.display = 'none';
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else location.assign('/contact');
  });
  listen(root.querySelector('#cbX'), 'click', () => dialog.close());
  listen(dialog, 'click', event => { if (event.target === dialog) dialog.close(); });
  listen(dialog, 'close', () => opener?.focus());
  cleanups.push(() => { if (dialog?.open) dialog.close(); });

  function enquiry(formId, statusId, callback) {
    const form = root.querySelector(formId), status = root.querySelector(statusId);
    if (!form || !status) return;
    listen(form, 'submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const submit = form.querySelector('[type="submit"]'), original = submit.textContent, fields = new FormData(form);
      if (submit.disabled) return;
      const selected = form.querySelector('select');
      const reason = selected?.selectedOptions[0]?.textContent || 'General enquiry';
      const message = callback ? `Callback request: ${reason}` : [`Appointment assistance request`, `Speciality: ${reason}`, `Preferred date: ${fields.get('date') || 'Please call to arrange'}`, String(fields.get('message') || '')].join('\n');
      status.style.display = 'none'; status.classList.remove('is-error');
      submit.disabled = true; submit.textContent = window.ArshI18n.t('Sending…'); form.setAttribute('aria-busy', 'true');
      try {
        await window.ArshApi.post('enquiries', { name: String(fields.get('name') || '').trim(), phone: String(fields.get('phone') || '').trim(), email: String(fields.get('email') || '').trim(), subject: callback ? 'Request a call back' : 'Appointment assistance', message });
        if (disposed) return;
        status.textContent = window.ArshI18n.t(callback ? 'Thank you. Your callback request has been sent to our patient care team.' : 'Thank you. Your request has been sent. Our team will contact you to confirm availability.');
        form.reset();
      } catch (error) {
        if (disposed) return;
        status.classList.add('is-error');
        status.textContent = window.ArshI18n.t(error.message || 'Unable to send your request. Please try again or call the hospital.');
      } finally {
        if (!disposed) { submit.disabled = false; submit.textContent = window.ArshI18n.t(original); status.style.display = 'block'; form.removeAttribute('aria-busy'); }
      }
    });
  }
  enquiry('#apptForm', '#formSuccess', false);
  enquiry('#cbForm', '#cbOk', true);
  const date = root.querySelector('input[name="date"]');
  if (date) {
    const today = new Date();
    date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  if (!reducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
    }), { threshold: .08 });
    root.querySelectorAll('.dept,.doc,.fac,.art,.emg-band,.stat-panel').forEach(element => {
      element.classList.add('rv'); observer.observe(element);
    });
    cleanups.push(() => observer.disconnect());
  }
  window.__arshPageScriptCleanup = () => {
    disposed = true; controller.abort(); cleanups.forEach(cleanup => cleanup());
  };
})();
