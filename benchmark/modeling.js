(() => {
  const section = document.getElementById('problems');
  if (!section) return;
  const details = section.querySelector('.case-details');
  const search = section.querySelector('#problem-search');
  const domain = section.querySelector('#problem-domain');
  const previous = section.querySelector('#prev');
  const next = section.querySelector('#next');
  const pageLabel = section.querySelector('#result-range');
  const english = document.documentElement.lang.startsWith('en');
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

    const buckets = new Map();
    function collect(id, label, row) {
      if (!buckets.has(id)) buckets.set(id, { label, rows: [] });
      buckets.get(id).rows.push(row);
    }
    for (const problem of catalog) {
      sourceNames.set(problem.domainId, problem.domain);
      const entry = assessed.get(problem.id);
      if (!entry) continue;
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
      ? (english ? `Page ${page + 1}` : `第 ${page + 1} 页`)
      : (english ? 'No matching problems.' : '没有匹配的题目。');
    previous.disabled = page === 0;
    next.disabled = first + pageSize >= matches;
  }

  function domainLink(id, label) {
    const link = document.createElement('a');
    link.className = 'category-jump';
    link.href = '#cases-' + id;
    link.textContent = label;
    return link;
  }

  function barPart(className, text) {
    const part = document.createElement('span');
    part.className = className;
    part.textContent = text;
    return part;
  }

  function renderCoverage(domains, largest) {
    const list = section.querySelector('.coverage-list');
    const items = document.createDocumentFragment();
    let coveredCount = 0;
    let problemCount = 0;
    for (const { id, label, total, covered } of domains) {
      coveredCount += covered;
      problemCount += total;
      const item = document.createElement('li');
      item.dataset.domain = id;
      const link = domainLink(id, '');
      link.setAttribute('aria-label', english
        ? label + ', ' + covered + ' of ' + total + ' problems with a verified reformulation'
        : label + '，' + total + ' 题中有 ' + covered + ' 题已有效重构');
      const plot = barPart('coverage-plot', '');
      plot.setAttribute('aria-hidden', 'true');
      const entire = barPart('coverage-total', '');
      entire.style.width = (100 * total / largest) + '%';
      const passed = barPart('coverage-pass', '');
      passed.style.width = (100 * covered / total) + '%';
      entire.append(passed);
      plot.append(entire);
      link.append(barPart('coverage-name', label), plot,
        barPart('coverage-count', covered + ' / ' + total));
      item.append(link);
      items.append(item);
    }
    list.replaceChildren(items);
    const summary = section.querySelector('.coverage-summary-count');
    if (summary) summary.textContent = coveredCount + ' / ' + problemCount;
  }

  function renderModelCounts(domains, models) {
    const table = section.querySelector('#domain-model-counts .model-counts-table');
    if (!table) return;

    const header = document.createElement('tr');
    const domainHeading = document.createElement('th');
    domainHeading.scope = 'col';
    domainHeading.textContent = english ? 'Domain' : '领域';
    header.append(domainHeading);
    for (const { identity } of models) {
      const heading = document.createElement('th');
      heading.scope = 'col';
      heading.append(identity.cloneNode(true));
      header.append(heading);
    }
    table.tHead.replaceChildren(header);

    const body = document.createDocumentFragment();
    for (const { id, label, total, passes } of domains) {
      const row = document.createElement('tr');
      row.dataset.domain = id;
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.append(domainLink(id, label));
      row.append(heading);

      for (const passed of passes) {
        const cell = document.createElement('td');
        cell.dataset.count = passed;
        const mark = barPart('count-mark', '');
        const plot = barPart('count-plot', '');
        plot.setAttribute('aria-hidden', 'true');
        const fill = barPart('count-fill', '');
        fill.style.width = (100 * passed / total) + '%';
        plot.append(fill);
        mark.append(plot, barPart('count-value', passed + '/' + total));
        cell.append(mark);
        row.append(cell);
      }
      body.append(row);
    }
    table.tBodies[0].replaceChildren(body);
  }

  function renderDomainModelRanking(domains, models) {
    const chart = section.querySelector('#domain-model-ranking .rank-landscape');
    if (!chart) return;
    const iconTemplate = chart.querySelector('.rank-domain-image');
    const rows = document.createDocumentFragment();
    for (const { id, label, total, passes } of domains) {
      const row = document.createElement('div');
      row.className = 'rank-landscape-row';
      row.dataset.domain = id;
      const heading = document.createElement('h3');
      heading.id = 'rank-' + id;
      const icon = iconTemplate.cloneNode(true);
      icon.querySelector('use').setAttribute('href', '../dataset/domain-icons.svg#domain-' + id);
      const link = domainLink(id, '');
      link.append(icon, barPart('rank-domain-name', label));
      heading.append(link);
      const list = document.createElement('ol');
      list.setAttribute('aria-labelledby', heading.id);
      const ordered = models.map(({ identity }, i) => ({ identity, passed: passes[i] }))
        .sort((a, b) => b.passed - a.passed);
      let rank = 0;
      ordered.forEach(({ identity, passed }, i) => {
        if (i === 0 || passed !== ordered[i - 1].passed) rank = i + 1;
        const percent = 100 * passed / total;
        const item = document.createElement('li');
        item.value = rank;
        const score = barPart('rank-score', '');
        const rate = barPart('rank-rate', percent.toFixed(2) + '%');
        const count = barPart('rank-count', passed + '/' + total);
        score.append(barPart('rank-place', '#' + rank), count, rate);
        const track = barPart('rank-track', '');
        track.setAttribute('aria-hidden', 'true');
        const fill = barPart('rank-fill', '');
        fill.style.width = percent + '%';
        track.append(fill);
        item.append(identity.cloneNode(true), score, track);
        list.append(item);
      });
      row.append(heading, list);
      rows.append(row);
    }
    chart.replaceChildren(rows);
  }


  function renderDomainCharts() {
    const grid = section.querySelector('#domain-bars-view');
    const template = section.querySelector('#domain-chart-template');
    const table = section.querySelector('.domain-heatmap');
    const columns = Array.from(section.querySelectorAll('.case-results thead th[scope="col"]'))
      .slice(1).map(cell => normalize(cell.textContent));
    const models = [];
    for (const original of document.querySelectorAll('.model-scores tbody .model-identity')) {
      const name = original.querySelector('.model-label').textContent.trim();
      const column = columns.indexOf(normalize(name));
      if (column === -1) continue;
      const identity = original.cloneNode(true);
      const path = identity.querySelector('img')?.getAttribute('src');
      const brand = path?.split('/').pop().replace(/\.svg$/, '');
      models.push({ column, identity, brand });
    }
    if (!models.length) return;

    const domains = groups.filter(group => group.rows.length > 0).map(({ id, body, rows }) => ({
      id, label: body.querySelector('.domain-heading th').textContent.trim(), total: rows.length,
      covered: rows.filter(entry => models.some(({ column }) => entry.valid[column])).length,
      passes: models.map(({ column }) => rows.filter(entry => entry.valid[column]).length)
    }));
    const largest = Math.max(0, ...domains.map(domain => domain.total));
    renderCoverage(domains, largest);
    renderDomainModelRanking(domains, models);
    renderModelCounts(domains, models);
    const cards = document.createDocumentFragment();
    models.forEach(({ identity, column, brand }, index) => {
      const card = template.content.firstElementChild.cloneNode(true);
      if (brand) card.dataset.brand = brand;
      const heading = card.querySelector('h4');
      heading.id = 'domain-model-' + column;
      heading.append(identity.cloneNode(true));
      const list = card.querySelector('.domain-bars');
      list.setAttribute('aria-labelledby', heading.id);
      for (const { id, label, total, passes } of domains) {
        const passed = passes[index];
        const rate = total ? 100 * passed / total : 0;
        const item = document.createElement('li');
        item.dataset.domain = id;
        const link = domainLink(id, '');
        const track = barPart('domain-bar-track', '');
        track.setAttribute('aria-hidden', 'true');
        const fill = barPart('domain-bar-fill', '');
        fill.style.width = rate + '%';
        track.append(fill);
        link.append(barPart('bar-name', label), track, barPart('bar-count', passed + '/' + total),
          barPart('bar-rate', total ? rate.toFixed(1) + '%' : '—'));
        item.append(link);
        list.append(item);
      }
      cards.append(card);
    });
    grid.replaceChildren(cards);

    const header = document.createElement('tr');
    for (const { identity } of models) {
      const th = document.createElement('th');
      th.scope = 'col';
      identity.classList.add('heat-model');
      th.append(identity);
      header.append(th);
    }
    table.tHead.replaceChildren(header);
    const ranked = models.map((_, index) =>
      domains.map(({ id, label, total, passes }) => ({
        id, label, total, passed: passes[index]
      })).sort((a, b) => b.passed * a.total - a.passed * b.total)
    );
    const body = document.createDocumentFragment();
    for (let i = 0; i < domains.length; i++) {
      const row = document.createElement('tr');
      for (const column of ranked) {
        const { id, label, passed, total } = column[i];
        const cell = document.createElement('td');
        const link = domainLink(id, '');
        const rate = 100 * passed / total;
        cell.dataset.level = Math.min(5, Math.floor(6 * passed / total));
        link.title = passed + '/' + total;
        link.append(barPart('heat-domain', label), barPart('heat-rate', rate.toFixed(1) + '%'));
        cell.append(link);
        row.append(cell);
      }
      body.append(row);
    }
    table.tBodies[0].replaceChildren(body);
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
    details.classList.toggle('is-open', open);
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
