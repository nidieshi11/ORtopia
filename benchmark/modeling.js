(() => {
  const section = document.getElementById('problems');
  if (!section) return;
  const search = section.querySelector('#problem-search');
  const domain = section.querySelector('#problem-domain');
  const model = section.querySelector('#category-model');
  const previous = section.querySelector('#prev');
  const next = section.querySelector('#next');
  const pageLabel = section.querySelector('#result-range');
  const english = document.documentElement.lang.startsWith('en');
  const normalize = value => value.normalize('NFKC').trim().toLowerCase();
  const pageSize = 15;
  let page = 0;

  const groups = Array.from(section.querySelectorAll('.case-results tbody[data-domain]'), body => {
    const rows = Array.from(body.querySelectorAll('tr:not(.domain-heading)'), row => ({
      row,
      name: normalize(row.querySelector('th').textContent),
      valid: Array.from(row.querySelectorAll('td'), cell => cell.textContent.trim() === '1' || Boolean(cell.querySelector('.verdict.pass')))
    }));
    return { id: body.dataset.domain, body, rows };
  });
  const byDomain = new Map(groups.map(group => [group.id, group]));

  function showPage() {
    const term = normalize(search.value);
    const first = page * pageSize;
    let matches = 0;
    for (const group of groups) {
      const selected = !domain.value || domain.value === group.id;
      let visible = false;
      for (const entry of group.rows) {
        const match = selected && entry.name.includes(term);
        const show = match && matches >= first && matches < first + pageSize;
        entry.row.hidden = !show;
        visible ||= show;
        if (match) matches++;
      }
      group.body.hidden = !visible;
    }
    pageLabel.textContent = matches
      ? (english ? `Page ${page + 1}` : `第 ${page + 1} 页`)
      : (english ? 'No matching problems.' : '没有匹配的题目。');
    previous.disabled = page === 0;
    next.disabled = first + pageSize >= matches;
  }

  function updateRates() {
    const selected = model.value === 'all' ? null : model.value.split(',').map(Number);
    for (const summary of section.querySelectorAll('.category-summary tr[data-domain]')) {
      const { rows } = byDomain.get(summary.dataset.domain);
      let successes = 0;
      let submissions = 0;
      for (const entry of rows) {
        entry.valid.forEach((valid, index) => {
          if (selected && !selected.includes(index)) return;
          successes += Number(valid);
          submissions++;
        });
      }
      const count = summary.querySelector('.category-count');
      if (count) count.textContent = successes + '/' + submissions;
      const rate = (100 * successes / submissions).toFixed(1) + '%';
      summary.querySelector('.category-value').textContent = rate;
      summary.querySelector('.category-track span').style.width = rate;
    }
  }

  function resetPage() { page = 0; showPage(); }
  search.addEventListener('input', resetPage);
  domain.addEventListener('change', () => {
    const hash = domain.value ? '#cases-' + domain.value : '#case-list-title';
    history.replaceState(history.state, '', hash);
    resetPage();
  });
  previous.addEventListener('click', () => { page--; showPage(); });
  next.addEventListener('click', () => { page++; showPage(); });
  model.addEventListener('change', updateRates);

  function selectLinkedDomain() {
    if (!location.hash.startsWith('#cases-')) return;
    const id = location.hash.slice('#cases-'.length);
    if (!byDomain.has(id)) return;
    domain.value = id;
    search.value = '';
    resetPage();
    const heading = section.querySelector('#case-list-title');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }
  section.querySelectorAll('.category-jump').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.replaceState(history.state, '', link.hash);
      selectLinkedDomain();
    });
  });
  window.addEventListener('hashchange', selectLinkedDomain);
  model.closest('label').hidden = false;
  section.querySelector('.filter-tools').hidden = false;
  section.querySelector('.page-controls').hidden = false;
  updateRates();
  showPage();
  selectLinkedDomain();
})();
