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

  function meanResult(sum, total, modelCount) {
    const meanCount = Number((sum / modelCount).toFixed(2));
    const rate = 100 * sum / (total * modelCount);
    const mark = barPart('coverage-count', '');
    mark.append(barPart('mean-rate', rate.toFixed(2) + '%'),
      barPart('mean-count', meanCount + ' / ' + total));
    return { mark, rate };
  }

  function renderDomainAverages(domains, modelCount) {
    const list = section.querySelector('.coverage-list');
    const items = document.createDocumentFragment();
    let allPasses = 0;
    let allProblems = 0;
    for (const { id, label, total, sum } of domains) {
      allPasses += sum;
      allProblems += total;
      const { mark, rate } = meanResult(sum, total, modelCount);
      const item = document.createElement('li');
      item.dataset.domain = id;
      const link = domainLink(id, '');
      const track = barPart('coverage-total', '');
      const fill = barPart('coverage-pass', '');
      fill.style.width = rate + '%';
      track.append(fill);
      const plot = barPart('coverage-plot', '');
      plot.setAttribute('aria-hidden', 'true');
      plot.append(track);
      link.append(barPart('coverage-name', label), plot, mark);
      item.append(link);
      items.append(item);
    }
    list.replaceChildren(items);
    const summary = section.querySelector('.coverage-summary-count');
    const { mark } = meanResult(allPasses, allProblems, modelCount);
    summary.replaceChildren(...mark.childNodes);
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
    const grid = section.querySelector('#domain-bars-view');
    const cardTemplate = grid.querySelector('.domain-board').cloneNode(true);
    const rowTemplate = cardTemplate.querySelector('tbody tr');
    cardTemplate.querySelector('tbody').replaceChildren();
    const cards = document.createDocumentFragment();

    for (const { id, label, total, passes } of domains) {
      const card = cardTemplate.cloneNode(true);
      card.dataset.domain = id;
      const heading = card.querySelector('h4');
      heading.id = 'rank-' + id;
      heading.querySelector('a').href = '#cases-' + id;
      heading.querySelector('use').setAttribute('href', '../dataset/domain-icons.svg#domain-' + id);
      heading.querySelector('.rank-domain-name').textContent = label;
      const table = card.querySelector('table');
      table.setAttribute('aria-labelledby', heading.id);
      const ordered = models.map(({ identity }, i) => ({ identity, passed: passes[i] }))
        .sort((a, b) => b.passed - a.passed);
      let rank = 0;
      ordered.forEach(({ identity, passed }, i) => {
        if (i === 0 || passed !== ordered[i - 1].passed) rank = i + 1;
        const row = rowTemplate.cloneNode(true);
        const percent = 100 * passed / total;
        row.dataset.rank = rank;
        row.querySelector('.board-place').textContent = '#' + rank;
        row.querySelector('.model-identity').replaceWith(identity.cloneNode(true));
        row.querySelector('.board-fill').style.width = percent + '%';
        row.querySelector('.board-percent').textContent = percent.toFixed(2) + '%';
        row.querySelector('.board-count').textContent = passed + '/' + total;
        row.querySelector('.board-invalid').textContent = total - passed;
        table.tBodies[0].append(row);
      });
      cards.append(card);
    }
    grid.replaceChildren(cards);
  }



  // Use integer counts to compare rates before rounding the labels.
  function renderJointHeatmap(domains, models) {
    const table = section.querySelector('.domain-heatmap');
    const head = document.createElement('tr');
    const corner = document.createElement('th');
    corner.scope = 'col';
    corner.textContent = english ? 'Domain' : '领域';
    head.append(corner);
    for (const { identity } of models) {
      const th = document.createElement('th');
      th.scope = 'col';
      const label = identity.cloneNode(true);
      label.classList.add('heat-model');
      th.append(label);
      head.append(th);
    }
    table.tHead.replaceChildren(head);

    const pairs = domains.flatMap(d => d.passes.map(passed => ({ passed, total: d.total })));
    const byAverage = [...domains].sort((a, b) => b.sum * a.total - a.sum * b.total);
    const body = document.createDocumentFragment();
    for (const { id, label, total, passes } of byAverage) {
      const row = document.createElement('tr');
      row.dataset.domain = id;
      const name = document.createElement('th');
      name.scope = 'row';
      name.append(domainLink(id, label));
      row.append(name);
      for (const passed of passes) {
        const rank = 1 + pairs.filter(other => other.passed * total > passed * other.total).length;
        const rate = (100 * passed / total).toFixed(1) + '%';
        const cell = document.createElement('td');
        cell.dataset.level = Math.min(5, Math.floor(6 * passed / total));
        const link = domainLink(id, '');
        link.title = passed + '/' + total;
        link.append(barPart('heat-rate', rate), barPart('heat-rank', '#' + rank));
        cell.append(link);
        row.append(cell);
      }
      body.append(row);
    }
    table.tBodies[0].replaceChildren(body);
  }

  function renderDifficultyByModel(domains, models) {
    const cards = document.createDocumentFragment();
    models.forEach(({ identity }, index) => {
      const card = document.createElement('article');
      card.className = 'domain-chart';
      card.dataset.brand = identity.querySelector('img').alt.toLowerCase();
      const header = document.createElement('header');
      const heading = document.createElement('h4');
      heading.append(identity.cloneNode(true));
      header.append(heading);
      const list = document.createElement('ol');
      list.className = 'domain-bars';
      const ordered = [...domains].sort((a, b) => a.passes[index] * b.total - b.passes[index] * a.total);
      for (const { id, label, total, passes } of ordered) {
        const passed = passes[index];
        const rate = 100 * passed / total;
        const item = document.createElement('li');
        const link = domainLink(id, '');
        const track = barPart('domain-bar-track', '');
        track.setAttribute('aria-hidden', 'true');
        const fill = barPart('domain-bar-fill', '');
        fill.style.width = rate + '%';
        track.append(fill);
        link.append(barPart('bar-name', label), track, barPart('bar-count', passed + '/' + total),
          barPart('bar-rate', rate.toFixed(1) + '%'));
        item.append(link);
        list.append(item);
      }
      card.append(header, list);
      cards.append(card);
    });
    section.querySelector('#model-difficulty-cards').replaceChildren(cards);
  }

  function renderRadar(domains, models) {
    const chart = section.querySelector('#difficulty-radar');
    const svg = chart.querySelector('.radar-plot');
    const ns = svg.namespaceURI;
    function mark(tag, attrs, text) {
      const node = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      if (text !== undefined) node.textContent = text;
      return node;
    }
    function point(index, radius) {
      const angle = index * 2 * Math.PI / domains.length - Math.PI / 2;
      return [220 + radius * Math.cos(angle), 220 + radius * Math.sin(angle)].map(n => n.toFixed(2));
    }
    const layer = document.createDocumentFragment();
    for (const pct of [25, 50, 75, 100]) {
      layer.append(mark('polygon', { class: 'radar-ring', points: domains.map((_, j) => point(j, 1.74 * pct).join(',')).join(' ') }));
    }
    const keys = document.createDocumentFragment();
    domains.forEach(({ id, label }, i) => {
      const [x, y] = point(i, 174);
      const [lx, ly] = point(i, 198);
      layer.append(mark('line', { class: 'radar-spoke', x1: 220, y1: 220, x2: x, y2: y }),
        mark('text', {x: lx, y: ly, class: 'radar-index'}, i + 1));
      const key = document.createElement('li');
      key.append(domainLink(id, label));
      keys.append(key);
    });
    const legend = document.createDocumentFragment();
    models.forEach(({ identity }, i) => {
      const name = identity.querySelector('.model-label').textContent;
      const series = mark('g', { class: 'radar-series', 'data-series': i });
      series.append(mark('title', {}, name));
      const positions = domains.map((d, j) => point(j, 174 * (d.total - d.passes[i]) / d.total));
      series.append(mark('polygon', { points: positions.map(p => p.join(',')).join(' ') }));
      positions.forEach(([cx, cy], j) => {
        const d = domains[j];
        const invalid = d.total - d.passes[i];
        const dot = mark('circle', {cx, cy, r: 2.4});
        dot.append(mark('title', {}, name + ' · ' + d.label + ' · ' + invalid + '/' + d.total +
          ' (' + (100 * invalid / d.total).toFixed(1) + '%)'));
        series.append(dot);
      });
      layer.append(series);
      const key = document.createElement('li');
      key.dataset.series = i;
      const sample = mark('svg', {viewBox: '0 0 32 10', width: 32, height: 10, 'aria-hidden': 'true'});
      sample.append(mark('line', {x1: 0, y1: 5, x2: 32, y2: 5}));
      key.append(sample, document.createTextNode(name));
      legend.append(key);
    });
    for (const pct of [25, 50, 75, 100]) {
      layer.append(mark('text', { x: 226, y: 220 - 1.74 * pct + 4, class: 'radar-scale' }, pct + '%'));
    }
    svg.querySelector('.radar-drawing').replaceChildren(layer);
    chart.querySelector('.radar-domains').replaceChildren(keys);
    chart.querySelector('.radar-legend').replaceChildren(legend);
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
    renderJointHeatmap(domains, models);
    renderDomainAverages(hardestFirst, models.length);
    renderModelCounts(hardestFirst, models);
    renderDifficultyByModel(domains, models);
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
