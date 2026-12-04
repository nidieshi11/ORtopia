(() => {
  const section = document.getElementById('problems');
  if (!section) return;
  const search = section.querySelector('#problem-search');
  const domain = section.querySelector('#problem-domain');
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

  function renderDomainCharts() {
    const grid = section.querySelector('.domain-chart-grid');
    const template = section.querySelector('#domain-chart-template');
    const columns = Array.from(section.querySelectorAll('.case-results thead th[scope="col"]'))
      .slice(1).map(cell => normalize(cell.textContent));
    const cards = document.createDocumentFragment();
    for (const identity of document.querySelectorAll('.model-scores tbody .model-identity')) {
      const name = identity.querySelector('.model-label').textContent;
      const column = columns.indexOf(normalize(name));
      if (column === -1) continue;

      const results = groups.map(({ body, rows }) => {
        const passed = rows.filter(entry => entry.valid[column]).length;
        return {
          id: body.dataset.domain,
          label: body.querySelector('.domain-heading th').textContent.trim(),
          passed, total: rows.length, rate: rows.length ? passed / rows.length : 0
        };
      });
      // Equal rates keep the domain order of the case table.
      results.sort((a, b) => b.rate - a.rate);

      const card = template.content.firstElementChild.cloneNode(true);
      const heading = card.querySelector('h4');
      heading.id = 'domain-model-' + column;
      heading.append(identity.cloneNode(true));
      card.querySelector('table').setAttribute('aria-labelledby', heading.id);

      const total = results.reduce((sum, result) => sum + result.total, 0);
      const passed = results.reduce((sum, result) => sum + result.passed, 0);
      card.querySelector('.domain-chart-overall span').textContent =
        total ? `${passed}/${total} · ${(100 * passed / total).toFixed(1)}%` : '—';

      const body = card.querySelector('tbody');
      const rowTemplate = body.firstElementChild;
      rowTemplate.remove();
      for (const result of results) {
        const row = rowTemplate.cloneNode(true);
        row.dataset.domain = result.id;
        const link = row.querySelector('.category-jump');
        link.href = '#cases-' + result.id;
        link.textContent = result.label;
        row.querySelector('.domain-chart-fill').style.width = (100 * result.rate) + '%';
        row.querySelector('.domain-chart-count').textContent = result.passed + '/' + result.total;
        row.querySelector('.domain-chart-percent').textContent =
          result.total ? (100 * result.rate).toFixed(1) + '%' : '—';
        body.append(row);
      }
      cards.append(card);
    }
    if (cards.childElementCount) grid.replaceChildren(cards);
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
  renderDomainCharts();
  section.querySelectorAll('.category-jump').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.replaceState(history.state, '', link.hash);
      selectLinkedDomain();
    });
  });
  window.addEventListener('hashchange', selectLinkedDomain);
  section.querySelector('.filter-tools').hidden = false;
  section.querySelector('.page-controls').hidden = false;
  showPage();
  selectLinkedDomain();
})();
