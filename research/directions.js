(() => {
  const narrow = matchMedia('(max-width:900px)');
  function setupMenu(selector, label, className) {
    const nav = document.querySelector(selector);
    const button = document.createElement('button');
    nav.id = className + '-links';
    button.type = 'button';
    button.className = className;
    button.setAttribute('aria-controls', nav.id);
    button.setAttribute('aria-label', label);
    nav.before(button);
    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      nav.hidden = narrow.matches && !open;
      button.textContent = className === 'rd-menu' ? (open ? '×' : '☰') : label;
    }
    button.addEventListener('click', () => setOpen(nav.hidden));
    document.addEventListener('click', event => {
      if (!nav.contains(event.target) && event.target !== button) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
        setOpen(false);
        button.focus();
      }
    });
    narrow.addEventListener('change', () => setOpen(false));
    setOpen(false);
  }
  setupMenu('.rd-header nav', '主导航', 'rd-menu');
  setupMenu('.rd-poster-tools nav', '切换研究方向', 'rd-switch');

  const box = document.querySelector('.rd-lightbox');
  if (!box.showModal) return;
  const content = box.querySelector('.rd-lightbox-content');
  const caption = box.querySelector('.rd-lightbox-caption');
  const counter = box.querySelector('.rd-lightbox-tools span');
  const zoom = box.querySelector('.rd-zoom');
  const figures = [...document.querySelectorAll('.rd-figure > a')];
  let index = 0;

  function setZoom(enlarged) {
    content.classList.toggle('zoomed', enlarged);
    zoom.textContent = enlarged ? '还原' : '放大';
    zoom.setAttribute('aria-pressed', String(enlarged));
    content.scrollLeft = (content.scrollWidth - content.clientWidth) / 2;
    content.scrollTop = (content.scrollHeight - content.clientHeight) / 2;
  }
  function showFigure(next) {
    index = (next + figures.length) % figures.length;
    const image = figures[index].querySelector('img').cloneNode();
    image.loading = 'eager';
    image.fetchPriority = 'high';
    content.replaceChildren(image);
    caption.textContent = image.alt;
    counter.textContent = (index + 1) + ' / ' + figures.length;
    setZoom(false);
  }

  figures.forEach((link, position) => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showFigure(position);
      box.showModal();
    });
  });
  zoom.addEventListener('click', () => setZoom(!content.classList.contains('zoomed')));
  content.addEventListener('click', event => {
    if (event.target.tagName === 'IMG') zoom.click();
  });
  box.querySelector('.rd-lightbox-close').addEventListener('click', () => box.close());
  box.querySelector('.rd-prev').addEventListener('click', () => showFigure(index - 1));
  box.querySelector('.rd-next').addEventListener('click', () => showFigure(index + 1));
  box.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showFigure(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  box.addEventListener('click', event => {
    if (event.target === box) box.close();
  });
  box.addEventListener('close', () => content.replaceChildren());
})();
