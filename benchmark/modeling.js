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
      link.append(text, svgElement('text', {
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
        part.textContent = value;
        keyLink.append(part);
        if (className === 'name') {
          const track = document.createElement('span');
          track.className = 'domain-bar-track';
          track.setAttribute('aria-hidden', 'true');
          const fill = document.createElement('span');
          fill.className = 'domain-bar-fill';
          fill.style.width = (100 * rate) + '%';
          track.append(fill);
          keyLink.append(track);
        }
      }
      item.append(keyLink);
      key.append(item);
    });
    card.querySelector('.radar-plot').append(chart);
  }

  function renderDomainCharts() {
    const grid = section.querySelector('.domain-chart-grid');
    const template = section.querySelector('#domain-chart-template');
    const columns = Array.from(section.querySelectorAll('.case-results thead th[scope="col"]'))
      .slice(1).map(cell => normalize(cell.textContent));
    const companies = {
      claude: ['Anthropic', 'anthropic.svg'], gemini: ['Google', 'google.svg'],
      openai: ['OpenAI', 'openai.svg'], deepseek: ['DeepSeek', 'deepseek.svg']
    };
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
      const card = template.content.firstElementChild.cloneNode(true);
      const heading = card.querySelector('h4');
      heading.id = 'domain-model-' + column;
      heading.append(identity.cloneNode(true));
      const logo = heading.querySelector('img');
      if (logo) {
        const brand = logo.getAttribute('src').split('/').pop().replace(/\.svg$/, '');
        card.dataset.brand = brand;
        if (Object.hasOwn(companies, brand)) {
          const [company, filename] = companies[brand];
          logo.setAttribute('src', logo.getAttribute('src').replace(/[^/]+$/, filename));
          logo.alt = company;
        }
      }
      drawRadar(card, results, name);
      cards.append(card);
    }
    if (cards.childElementCount) grid.replaceChildren(cards);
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
    if (!location.hash.startsWith('#cases-')) return;
    const id = location.hash.slice('#cases-'.length);
    if (!byDomain.has(id) && !oldDomainNames.has(id)) return;
    const legacy = domain.querySelector('option[data-legacy]');
    if (legacy) legacy.remove();
    if (!byDomain.has(id)) {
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
      event.preventDefault();
      replaceHash(link.getAttribute('href'));
      selectLinkedDomain();
    });
  });
  window.addEventListener('hashchange', selectLinkedDomain);
  section.querySelector('.filter-tools').hidden = false;
  section.querySelector('.page-controls').hidden = false;
  showPage();
  selectLinkedDomain();
})();
