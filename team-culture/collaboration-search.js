(() => {
  const form = document.querySelector('#paper-search-form');
  const search = form.querySelector('#author-search');
  const year = form.querySelector('#year-search');
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s,，.·-]+/g, '');
  const papers = [...document.querySelectorAll('.paper-entry')].map(entry => {
    const slides = entry.querySelectorAll('.slide');
    slides.forEach(slide => {
      const link = document.createElement('a');
      link.href = slide.querySelector('.slide-image').getAttribute('href');
      link.className = 'read-paper';
      link.textContent = '阅读论文讲解 →';
      slide.querySelector('.slide-copy').append(link);
    });
    return {entry, text:normalize(entry.dataset.authors + ' ' + entry.textContent)};
  });
  function filter() {
    const terms = search.value.trim().split(/\s+/).map(normalize);
    let count = 0;
    papers.forEach(({entry,text}) => {
      const visible = terms.every(term => text.includes(term)) && (!year.value || entry.dataset.year === year.value);
      if (visible) count++;
      if (entry.hidden === visible) {
        entry.hidden = !visible;
        entry.dispatchEvent(new Event('paperfilter'));
      }
    });
    document.querySelector('#search-count').textContent = '共 ' + count + ' 篇论文';
    document.querySelector('#search-empty').hidden = count > 0;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    filter();
    document.querySelector('.paper-entry:not([hidden]),#search-empty:not([hidden])')?.scrollIntoView();
  });
  search.addEventListener('input', filter);
  year.addEventListener('change', filter);
  form.addEventListener('reset', () => requestAnimationFrame(filter));
  filter();
})();
