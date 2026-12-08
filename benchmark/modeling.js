(() => {
  const section = document.getElementById('problems');
  if (!section) return;
  const search = section.querySelector('#problem-search');
  const domain = section.querySelector('#problem-domain');
  const previous = section.querySelector('#prev');
  const next = section.querySelector('#next');
  const pageLabel = section.querySelector('#result-range');
  const english = document.documentElement.lang.startsWith('en');
  const { domainLabel, renderDomainModelRanking, renderModelHeatmap, renderDomainAverages, renderModelCounts,
    renderDifficultyByModel, renderModelRadars, renderRadar } = window.createBenchmarkDomainCharts({
    section, english, iconSheet: '../dataset/domain-icons.svg', domainHref: id => '#cases-' + id,
    radarDescription: english ? 'modeling pass rates by domain, from 0% to 100%' : '各领域建模通过率，范围 0% 至 100%'
  });

  const normalize = value => value.normalize('NFKC').trim().toLowerCase();
  const pageSize = 15;
  let page = 0;

  const sourceDomainOf = new WeakMap();
  const oldDomainNames = new Map();

  function alignCaseDomains() {
    const catalog = window.ORTOPIA_SIMULATIONS;
    const splits = window.ORTOPIA_SUBDOMAINS;
    if (!Array.isArray(catalog) || !splits) return;

    // Dataset and Simulation assign split domains by problem ID, including cross-domain moves.
    const overrides = new Map();
    for (const children of Object.values(splits)) {
      for (const child of children) {
        for (const id of child.ids) overrides.set(id, child);
      }
    }

    const table = section.querySelector('.case-results');
    const originalBodies = Array.from(table.tBodies);
    const sourceNames = new Map();
    const assessed = new Map();
    for (const body of originalBodies) {
      const label = body.querySelector('.domain-heading th').textContent.trim();
      for (const row of body.querySelectorAll('tr:not(.domain-heading)')) {
        const id = row.querySelector('th strong').textContent.trim();
        assessed.set(id, { row, group: body.dataset.domain, label });
      }
    }

    const labels = {};
    for (const cls of ['pass', 'fail']) {
      const exemplar = table.querySelector('.verdict.' + cls);
      if (exemplar) labels[cls] = exemplar.textContent.trim();
    }
    const buckets = new Map();
    function collect(id, label, row) {
      if (!buckets.has(id)) buckets.set(id, { label, rows: [] });
      buckets.get(id).rows.push(row);
    }
    for (const problem of catalog) {
      sourceNames.set(problem.domainId, problem.domain);
      const entry = assessed.get(problem.id);
      if (!entry) continue;
      const title = entry.row.querySelector('[data-catalog-title]');
      if (title) title.textContent = problem.title;
      for (const cell of entry.row.querySelectorAll('.verdict')) {
        if (/^[01]$/.test(cell.textContent.trim())) {
          const label = labels[cell.classList.contains('pass') ? 'pass' : 'fail'];
          if (label) cell.textContent = label;
        }
      }
      const child = overrides.get(problem.id);
      collect(child?.key ?? problem.domainId, child?.label ?? problem.domain, entry.row);
      sourceDomainOf.set(entry.row, problem.domainId);
      assessed.delete(problem.id);
    }
    // Keep locally published scores visible if a new record precedes the catalog update.
    for (const { row, group, label } of assessed.values()) collect(group, label, row);

    const order = new Set();
    for (const parent of Array.from(sourceNames.keys()).sort()) {
      for (const child of splits[parent] || []) order.add(child.key);
      order.add(parent);
      if (splits[parent] && !buckets.has(parent)) oldDomainNames.set(parent, sourceNames.get(parent));
    }
    for (const id of buckets.keys()) order.add(id);

    const bodies = document.createDocumentFragment();
    const options = document.createDocumentFragment();
    options.append(domain.options[0].cloneNode(true));
    const headingTemplate = originalBodies[0].querySelector('.domain-heading');
    for (const id of order) {
      const group = buckets.get(id);
      if (!group) continue;
      const body = document.createElement('tbody');
      body.id = 'cases-' + id;
      body.dataset.domain = id;
      const heading = headingTemplate.cloneNode(true);
      heading.querySelector('th').textContent = group.label;
      body.append(heading, ...group.rows);
      bodies.append(body);
      options.append(new Option(group.label, id));
    }
    for (const body of originalBodies) body.remove();
    table.append(bodies);
    domain.replaceChildren(options);
  }
  alignCaseDomains();

  function replaceHash(hash) {
    if (location.hash === hash) return;
    history.replaceState(history.state, '', hash);
    // replaceState does not fire the hashchange used by the language switch.
    const languageLink = document.querySelector('.language-link');
    if (languageLink) languageLink.hash = hash;
  }

  const groups = Array.from(section.querySelectorAll('.case-results tbody[data-domain]'), body => {
    const heading = body.querySelector('.domain-heading th');
    heading.replaceChildren(domainLabel(body.dataset.domain, heading.textContent.trim(), 'domain-label'));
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
    const legacy = oldDomainNames.has(domain.value);
    for (const group of groups) {
      const selected = !domain.value || domain.value === group.id;
      let visible = false;
      for (const entry of group.rows) {
        const legacyMatch = legacy && sourceDomainOf.get(entry.row) === domain.value;
        const match = (selected || legacyMatch) && entry.name.includes(term);
        const show = match && matches >= first && matches < first + pageSize;
        entry.row.hidden = !show;
        visible ||= show;
        if (match) matches++;
      }
      group.body.hidden = !visible;
    }
    pageLabel.textContent = matches
      ? (english
        ? `Showing ${first + 1}–${Math.min(first + pageSize, matches)} of ${matches} problems · Page ${page + 1} of ${Math.ceil(matches / pageSize)}`
        : `显示第 ${first + 1}–${Math.min(first + pageSize, matches)} 题，共 ${matches} 题 · 第 ${page + 1}/${Math.ceil(matches / pageSize)} 页`)
      : (english ? 'No matching problems.' : '没有匹配的题目。');
    previous.disabled = page === 0;
    next.disabled = first + pageSize >= matches;
  }

  function renderDomainCharts() {
    const columns = Array.from(section.querySelectorAll('.case-results thead th[scope="col"]'))
      .slice(1).map(cell => normalize(cell.textContent));
    const models = [];
    for (const original of document.querySelectorAll('.model-scores tbody .model-identity')) {
      const name = original.querySelector('.model-label').textContent.trim();
      const column = columns.indexOf(normalize(name));
      if (column === -1) continue;
      const identity = original.cloneNode(true);
      models.push({ column, identity });
    }
    if (!models.length) return;

    const domains = groups.filter(group => group.rows.length > 0).map(({ id, body, rows }) => {
      const passes = models.map(({ column }) => rows.filter(entry => entry.valid[column]).length);
      return {
        id, label: body.querySelector('.domain-heading th').textContent.trim(), total: rows.length,
        passes, sum: passes.reduce((sum, count) => sum + count, 0)
      };
    });
    if (!domains.length) return;
    const hardestFirst = [...domains].sort((a, b) => a.sum * b.total - b.sum * a.total);
    renderDomainModelRanking(domains, models);
    renderModelHeatmap(domains, models);
    renderDomainAverages(hardestFirst, models.length);
    renderModelCounts(hardestFirst, models);
    renderDifficultyByModel(domains, models);
    renderModelRadars(domains, models);
    renderRadar(domains, models);
  }

  function resetPage() { page = 0; showPage(); }
  search.addEventListener('input', resetPage);
  domain.addEventListener('change', () => {
    const hash = domain.value ? '#cases-' + domain.value : '#case-list-title';
    const legacy = domain.querySelector('option[data-legacy]');
    if (legacy) legacy.remove();
    replaceHash(hash);
    resetPage();
  });
  previous.addEventListener('click', () => { page--; showPage(); });
  next.addEventListener('click', () => { page++; showPage(); });

  function selectLinkedDomain() {
    const hash = location.hash;
    const id = hash.startsWith('#cases-') ? hash.slice('#cases-'.length) : '';
    const open = hash === '#case-list-title' || byDomain.has(id) || oldDomainNames.has(id);
    if (!open) return;
    const legacy = domain.querySelector('option[data-legacy]');
    if (legacy) legacy.remove();
    if (id && !byDomain.has(id)) {
      // Old bookmarks retain their original set of problems under the current headings.
      const option = new Option(oldDomainNames.get(id), id);
      option.dataset.legacy = '';
      option.hidden = true;
      domain.add(option);
    }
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
      // A repeated link does not fire hashchange. Reset its filter as on a fresh visit.
      if (link.hash === location.hash) {
        event.preventDefault();
        selectLinkedDomain();
      }
    });
  });
  window.addEventListener('hashchange', selectLinkedDomain);
  section.querySelector('.filter-tools').hidden = false;
  section.querySelector('.page-controls').hidden = false;
  showPage();
  selectLinkedDomain();
})();
