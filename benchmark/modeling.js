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
      ? (english ? `Page ${page + 1}` : `第 ${page + 1} 页`)
      : (english ? 'No matching problems.' : '没有匹配的题目。');
    previous.disabled = page === 0;
    next.disabled = first + pageSize >= matches;
  }

  function domainIcon(id, className = 'domain-icon') {
    const icon = svgElement('svg', {
      class: className,
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    icon.append(svgElement('use', {
      href: '../dataset/domain-icons.svg#domain-' + id
    }));
    return icon;
  }

  function domainLabel(id, label, className) {
    const part = barPart(className, '');
    part.append(domainIcon(id), document.createTextNode(label));
    return part;
  }

  function domainLink(id, label) {
    const link = document.createElement('a');
    link.className = 'category-jump';
    link.href = '#cases-' + id;
    if (typeof label === 'string') link.textContent = label;
    else link.append(label);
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
      link.append(domainLabel(id, label, 'coverage-name'), plot, mark);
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
      heading.append(domainLink(id, domainLabel(id, label, 'domain-label')));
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
  function renderModelHeatmap(domains, models) {
    const table = section.querySelector('.domain-heatmap');
    const head = document.createElement('tr');
    for (const { identity } of models) {
      const th = document.createElement('th');
      th.scope = 'col';
      const label = identity.cloneNode(true);
      label.classList.add('heat-model');
      th.append(label);
      head.append(th);
    }
    table.tHead.replaceChildren(head);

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
        link.append(domainLabel(id, label, 'heat-domain'), barPart('heat-rate', rate.toFixed(1) + '%'));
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
        link.append(domainLabel(id, label, 'bar-name'), track, barPart('bar-count', passed + '/' + total),
          barPart('bar-rate', rate.toFixed(1) + '%'));
        item.append(link);
        list.append(item);
      }
      card.append(header, list);
      cards.append(card);
    });
    section.querySelector('#model-difficulty-cards').replaceChildren(cards);
  }

  function svgElement(tag, attributes, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function radarLabelLines(label) {
    const lines = [];
    for (const word of label.split(/\s+/)) {
      const last = lines.length - 1;
      if (last >= 0 && lines[last].length + word.length < 22) lines[last] += ' ' + word;
      else lines.push(word);
    }
    return lines;
  }

  function drawRadar(card, results, name) {
    const radius = 116;
    const axes = results.map((_, i) => {
      const angle = 2 * Math.PI * i / results.length;
      return { x: Math.sin(angle), y: -Math.cos(angle) };
    });
    // The same axes and scale are used on every card, regardless of the scores.
    const points = rates => axes.map(({ x, y }, i) =>
      (x * radius * rates[i]).toFixed(3) + ',' + (y * radius * rates[i]).toFixed(3)
    ).join(' ');
    const chart = svgElement('svg', { class: 'radar-svg', viewBox: '-314 -177 628 354', role: 'group' });
    const titleId = card.querySelector('h4').id + '-chart-title';
    chart.setAttribute('aria-labelledby', titleId);
    chart.append(svgElement('title', { id: titleId }, name + (english
      ? ' — modeling pass rates by domain, from 0% to 100%'
      : ' — 各领域建模通过率，范围 0% 至 100%')));
    for (const { x, y } of axes) {
      chart.append(svgElement('line', { class: 'radar-axis', x1: 0, y1: 0, x2: x * radius, y2: y * radius }));
    }
    for (const rate of [.25, .5, .75, 1]) {
      chart.append(svgElement('polygon', { class: 'radar-ring', points: points(results.map(() => rate)) }));
    }
    chart.append(svgElement('polygon', { class: 'radar-area', points: points(results.map(r => r.rate)) }));

    const key = card.querySelector('.radar-key');
    results.forEach(({ id, label, passed, total, rate }, i) => {
      const { x, y } = axes[i];
      const percent = total ? (100 * rate).toFixed(1) + '%' : '—';
      const count = passed + '/' + total;
      const tooltip = label + ' · ' + count + ' · ' + percent;
      const href = '#cases-' + id;
      const link = svgElement('a', {
        class: 'category-jump radar-label-link', href, 'data-domain': id, 'aria-label': tooltip
      });
      link.append(svgElement('title', {}, tooltip));
      link.append(svgElement('circle', {
        class: 'radar-point', 'data-domain': id, cx: x * radius * rate, cy: y * radius * rate, r: 2.7
      }));

      const centered = Math.abs(x) < .01;
      const anchor = centered ? 'middle' : (x > 0 ? 'start' : 'end');
      const labelX = centered ? 0 : 135 * x + Math.sign(x) * 5;
      // Space side labels evenly so multi-line domain names have room near the poles.
      const labelY = centered ? Math.sign(y) * 152 : 168 * Math.asin(y) / (Math.PI / 2);
      const lines = radarLabelLines(label);
      const text = svgElement('text', { class: 'radar-label', 'text-anchor': anchor });
      const firstY = labelY + 4 - lines.length * 7;
      lines.forEach((line, j) => text.append(svgElement('tspan', { x: labelX, y: firstY + j * 14 }, line)));
      text.append(svgElement('tspan', { class: 'radar-percent', x: labelX, y: firstY + lines.length * 14 }, percent));
      const iconX = centered ? -36 : (anchor === 'start' ? labelX - 18 : labelX + 3);
      link.append(svgElement('use', {
        class: 'radar-domain-icon',
        href: '../dataset/domain-icons.svg#domain-' + id,
        x: iconX, y: firstY + (centered ? lines.length * 14 : 0) - 11, width: 14, height: 14,
        'aria-hidden': 'true'
      }), text, svgElement('text', {
        class: 'radar-number', x: 134 * x, y: 134 * y, 'text-anchor': 'middle', dy: '.34em', 'aria-hidden': true
      }, i + 1));
      chart.append(link);

      const item = document.createElement('li');
      item.dataset.domain = id;
      const keyLink = document.createElement('a');
      keyLink.className = 'category-jump';
      keyLink.href = href;
      for (const [className, value] of [['name', label], ['count', count], ['rate', percent]]) {
        const part = document.createElement(className === 'rate' ? 'strong' : 'span');
        part.className = 'radar-key-' + className;
        if (className === 'name') part.append(domainIcon(id, 'radar-domain-icon'), document.createTextNode(value));
        else part.textContent = value;
        keyLink.append(part);
      }
      item.append(keyLink);
      key.append(item);
    });
    card.querySelector('.model-radar-plot').append(chart);
  }


  function renderModelRadars(domains, models) {
    const template = section.querySelector('#model-radar-template');
    const cards = document.createDocumentFragment();
    for (const [i, { identity }] of models.entries()) {
      const card = template.content.firstElementChild.cloneNode(true);
      const heading = card.querySelector('h4');
      heading.id = 'radar-model-' + i;
      heading.append(identity.cloneNode(true));
      card.dataset.series = i;
      const name = identity.querySelector('.model-label').textContent;
      const results = domains.map(({ id, label, total, passes }) => ({
        id, label, total, passed: passes[i], rate: passes[i] / total
      }));
      drawRadar(card, results, name);
      cards.append(card);
    }
    section.querySelector('#model-radar-grid').replaceChildren(cards);
  }

  function renderRadar(domains, models) {
    const chart = section.querySelector('#difficulty-radar');
    const svg = chart.querySelector('.radar-plot');
    const radius = 116;
    svg.setAttribute('viewBox', '-314 -177 628 354');
    function point(index, radius) {
      const angle = index * 2 * Math.PI / domains.length;
      return [radius * Math.sin(angle), -radius * Math.cos(angle)];
    }
    const layer = document.createDocumentFragment();
    for (const pct of [25, 50, 75, 100]) {
      layer.append(svgElement('polygon', {
        class: 'radar-ring',
        points: domains.map((_, j) => point(j, radius * pct / 100).join(',')).join(' ')
      }));
    }
    domains.forEach(({ id, label }, i) => {
      const [x, y] = point(i, 1);
      layer.append(svgElement('line', {
        class: 'radar-spoke', x1: 0, y1: 0, x2: x * radius, y2: y * radius
      }));
      const centered = Math.abs(x) < .01;
      const anchor = centered ? 'middle' : (x > 0 ? 'start' : 'end');
      const labelX = centered ? 0 : 135 * x + Math.sign(x) * 5;
      const labelY = centered ? Math.sign(y) * 152 : 168 * Math.asin(y) / (Math.PI / 2);
      const lines = radarLabelLines(label);
      const firstY = labelY + 4 - lines.length * 7;
      const link = svgElement('a', {
        class: 'category-jump radar-axis-link', href: '#cases-' + id,
        'aria-label': label
      });
      link.append(svgElement('title', {}, label));
      link.append(svgElement('use', {
        class: 'radar-domain-icon',
        href: '../dataset/domain-icons.svg#domain-' + id,
        x: centered ? -36 : (anchor === 'start' ? labelX - 18 : labelX + 3),
        y: firstY + (centered ? lines.length * 14 : 0) - 11,
        width: 14, height: 14, 'aria-hidden': 'true'
      }));
      const name = svgElement('text', { class: 'radar-axis-name', 'text-anchor': anchor });
      lines.forEach((line, j) => name.append(svgElement('tspan', {
        x: labelX, y: firstY + j * 14
      }, line)));
      link.append(name);
      layer.append(link);
    });
    const legend = document.createDocumentFragment();
    models.forEach(({ identity }, i) => {
      const name = identity.querySelector('.model-label').textContent;
      const series = svgElement('g', { class: 'radar-series', 'data-series': i });
      series.append(svgElement('title', {}, name));
      const positions = domains.map((d, j) => point(j, radius * d.passes[i] / d.total));
      series.append(svgElement('polygon', { points: positions.map(p => p.join(',')).join(' ') }));
      positions.forEach(([cx, cy], j) => {
        const d = domains[j];
        const passed = d.passes[i];
        const dot = svgElement('circle', {cx, cy, r: 2.4});
        dot.append(svgElement('title', {}, name + ' · ' + d.label + ' · ' + passed + '/' + d.total +
          ' (' + (100 * passed / d.total).toFixed(1) + '%)'));
        series.append(dot);
      });
      layer.append(series);
      const key = document.createElement('li');
      key.dataset.series = i;
      const sample = svgElement('svg', {viewBox: '0 0 32 10', width: 32, height: 10, 'aria-hidden': 'true'});
      sample.append(svgElement('line', {x1: 0, y1: 5, x2: 32, y2: 5}));
      key.append(sample, identity.cloneNode(true));
      legend.append(key);
    });
    for (const pct of [25, 50, 75, 100]) {
      layer.append(svgElement('text', { x: 5, y: -radius * pct / 100 + 4, class: 'radar-scale' }, pct + '%'));
    }
    svg.querySelector('.radar-drawing').replaceChildren(layer);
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
