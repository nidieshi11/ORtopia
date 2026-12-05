window.createBenchmarkDomainCharts = function ({ section, english, iconSheet, domainHref, radarDescription }) {
  function domainIcon(id, className = 'domain-icon') {
    const icon = svgElement('svg', {
      class: className,
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    icon.append(svgElement('use', {
      href: iconSheet + '#domain-' + id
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
    link.href = domainHref(id);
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

  function renderBoardRows(table, total, passes, models) {
    const ordered = models.map(({ identity }, i) => ({ identity, passed: passes[i] }))
      .sort((a, b) => b.passed - a.passed);
    const body = table.tBodies[0];
    const template = body.rows[0];
    const rows = document.createDocumentFragment();
    let rank = 0;
    ordered.forEach(({ identity, passed }, i) => {
      if (i === 0 || passed !== ordered[i - 1].passed) rank = i + 1;
      const row = template.cloneNode(true);
      const percent = 100 * passed / total;
      row.dataset.rank = rank;
      row.querySelector('.board-place').textContent = '#' + rank;
      row.querySelector('.model-identity').replaceWith(identity.cloneNode(true));
      row.querySelector('.board-fill').style.width = percent + '%';
      row.querySelector('.board-percent').textContent = percent.toFixed(2) + '%';
      row.querySelector('.board-count').textContent = passed + '/' + total;
      row.querySelector('.board-invalid').textContent = total - passed;
      rows.append(row);
    });
    body.replaceChildren(rows);
  }

  function renderDomainModelRanking(domains, models) {
    const grid = section.querySelector('#domain-bars-view');
    const cardTemplate = grid.querySelector('.domain-board').cloneNode(true);
    const cards = document.createDocumentFragment();

    for (const { id, label, total, passes } of domains) {
      const card = cardTemplate.cloneNode(true);
      card.dataset.domain = id;
      const heading = card.querySelector('h4');
      heading.id = 'rank-' + id;
      heading.querySelector('a').href = domainHref(id);
      heading.querySelector('use').setAttribute('href', iconSheet + '#domain-' + id);
      heading.querySelector('.rank-domain-name').textContent = label;
      const table = card.querySelector('table');
      table.setAttribute('aria-labelledby', heading.id);
      renderBoardRows(table, total, passes, models);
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

  function renderDifficultyList(list, domains, index) {
    list.replaceChildren();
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
      renderDifficultyList(list, domains, index);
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
    chart.append(svgElement('title', { id: titleId }, name + ' — ' + radarDescription));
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
      const href = domainHref(id);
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
        if (className === 'name') part.append(domainIcon(id, 'radar-domain-icon'), document.createTextNode(value));
        else part.textContent = value;
        keyLink.append(part);
      }
      item.append(keyLink);
      key.append(item);
    });
    card.querySelector('.model-radar-plot').append(chart);
  }


  function renderModelRadar(card, domains, modelIndex) {
    card.querySelector('.model-radar-plot').replaceChildren();
    card.querySelector('.radar-key').replaceChildren();
    const name = card.querySelector('.model-label').textContent;
    const results = domains.map(({ id, label, total, passes }) => ({
      id, label, total, passed: passes[modelIndex], rate: passes[modelIndex] / total
    }));
    drawRadar(card, results, name);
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
      renderModelRadar(card, domains, i);
      cards.append(card);
    }
    section.querySelector('#model-radar-grid').replaceChildren(cards);
  }

  function renderRadar(domains, models) {
    const chart = section.querySelector('#difficulty-radar');
    const svg = chart.querySelector('.radar-plot');
    const radius = 116;
    svg.setAttribute('viewBox', '-280 -162 560 324');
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
    const key = document.createElement('ul');
    key.className = 'radar-axis-key';
    domains.forEach(({ id, label }, i) => {
      const [x, y] = point(i, 1);
      layer.append(svgElement('line', {
        class: 'radar-spoke', x1: 0, y1: 0, x2: x * radius, y2: y * radius
      }));
      const cx = 132 * x;
      const cy = 132 * y;
      const centered = Math.abs(x) < .01;
      const textX = centered ? cx : cx + Math.sign(x) * 13;
      const textY = centered ? cy + Math.sign(y) * 16 : cy;
      const lines = radarLabelLines(label);
      const link = svgElement('a', {
        class: 'category-jump radar-axis-link', href: domainHref(id), 'aria-label': label
      });
      link.append(svgElement('title', {}, label));
      const icon = domainIcon(id, 'radar-axis-icon');
      for (const [attr, value] of Object.entries({ x: cx - 5.7, y: cy - 5.7, width: 11.4, height: 11.4 })) {
        icon.setAttribute(attr, value);
      }
      link.append(svgElement('circle', { class: 'radar-axis-badge', cx, cy, r: 8.4 }), icon);
      const name = svgElement('text', {
        class: 'radar-axis-name', 'text-anchor': centered ? 'middle' : (x > 0 ? 'start' : 'end')
      });
      lines.forEach((line, j) => name.append(svgElement('tspan', {
        x: textX, y: textY + 3.1 + (j - (lines.length - 1) / 2) * 10.5
      }, line)));
      link.append(name);
      layer.append(link);
      const item = document.createElement('li');
      item.append(domainLink(id, domainLabel(id, label, 'radar-key-domain')));
      key.append(item);
    });
    const existingKey = chart.querySelector('.radar-axis-key');
    if (existingKey) existingKey.replaceWith(key);
    else chart.querySelector('.radar-layout').after(key);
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

  return { domainLabel, renderBoardRows, renderDomainModelRanking, renderModelHeatmap, renderDomainAverages, renderModelCounts,
    renderDifficultyByModel, renderDifficultyList, renderModelRadars, renderModelRadar, renderRadar };
};
