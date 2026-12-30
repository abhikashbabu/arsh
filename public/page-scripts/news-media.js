;(function () {
  const root = document.querySelector('.source-page-news-media');
  if (!root) return;
  const controller = new AbortController();
  const listen = (target, name, handler, options = {}) => target?.addEventListener(name, handler, { ...options, signal: controller.signal });
  const tabs = [...root.querySelectorAll('#mediaTabs .nav-link')];
  const items = [...root.querySelectorAll('#mediaFeed [data-tab]')];
  const feed = root.querySelector('#mediaFeed');
  const activate = tab => {
    tabs.forEach(button => {
      const selected = button === tab;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    items.forEach(card => card.classList.toggle('d-none', card.dataset.tab !== tab.dataset.tab));
    feed?.setAttribute('aria-labelledby', tab.id);
  };
  tabs.forEach((tab, index) => {
    tab.id = `news-tab-${tab.dataset.tab}`;
    tab.setAttribute('aria-controls', 'mediaFeed');
    listen(tab, 'click', () => activate(tab));
    listen(tab, 'keydown', event => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      activate(tabs[next]); tabs[next].focus();
    });
  });
  feed?.setAttribute('role', 'tabpanel');
  if (tabs.length) activate(tabs.find(tab => tab.classList.contains('active')) || tabs[0]);
  const viewer = root.querySelector('#galleryLightbox');
  const photos = [...root.querySelectorAll('[data-gallery-photo]')];
  root.querySelectorAll('.gallery-card-open').forEach(button => listen(button, 'click', () => {
    button.closest('.gcard')?.querySelector('[data-gallery-photo]')?.click();
  }));
  let currentPhoto = 0, photoOpener = null;
  const showPhoto = index => {
    currentPhoto = (index + photos.length) % photos.length;
    const photo = photos[currentPhoto], image = viewer.querySelector('.gallery-lightbox-image');
    image.src = photo.querySelector('img')?.currentSrc || photo.href;
    image.alt = photo.dataset.title || '';
    viewer.querySelector('#galleryLightboxTitle').textContent = window.ArshI18n.t(photo.dataset.title || '');
    viewer.querySelector('.gallery-lightbox-description').textContent = window.ArshI18n.t(photo.dataset.description || '');
    viewer.querySelector('.gallery-lightbox-date').textContent = window.ArshI18n.t(photo.dataset.date || '');
    viewer.querySelector('.gallery-lightbox-counter').textContent = window.ArshI18n.t(`${currentPhoto + 1} / ${photos.length}`);
    viewer.querySelectorAll('.gallery-lightbox-prev,.gallery-lightbox-next').forEach(button => { button.hidden = photos.length < 2; });
  };
  photos.forEach((photo, index) => listen(photo, 'click', event => {
    if (!viewer || typeof viewer.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); photoOpener = photo; showPhoto(index); viewer.showModal();
  }));
  listen(viewer?.querySelector('.gallery-lightbox-close'), 'click', () => viewer.close());
  listen(viewer?.querySelector('.gallery-lightbox-prev'), 'click', () => showPhoto(currentPhoto - 1));
  listen(viewer?.querySelector('.gallery-lightbox-next'), 'click', () => showPhoto(currentPhoto + 1));
  listen(viewer, 'click', event => { if (event.target === viewer) viewer.close(); });
  listen(viewer, 'keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); showPhoto(currentPhoto + (event.key === 'ArrowRight' ? 1 : -1)); }
  });
  listen(viewer, 'close', () => photoOpener?.focus({ preventScroll: true }));
  const observers = [];
  root.querySelectorAll('.cx').forEach(carousel => {
    const track = carousel.querySelector('.snap'), previous = carousel.querySelector('.prev'), next = carousel.querySelector('.next');
    if (!track || !previous || !next) return;
    const update = () => {
      previous.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    const behavior = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
    listen(previous, 'click', () => track.scrollBy({ left: -track.clientWidth, behavior }));
    listen(next, 'click', () => track.scrollBy({ left: track.clientWidth, behavior }));
    listen(track, 'scroll', update, { passive: true });
    listen(window, 'resize', update);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(update);
      observer.observe(track); observers.push(observer);
    }
    update();
  });
  window.__arshPageScriptCleanup = () => {
    if (viewer?.open) viewer.close();
    controller.abort(); observers.forEach(observer => observer.disconnect());
  };
})();
