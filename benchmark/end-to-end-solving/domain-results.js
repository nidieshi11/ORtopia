(() => {
  const section = document.querySelector('#solving-domains');
  if (!section) return;
  const select = section.querySelector('#solving-domain-size');
  const cards = Array.from(section.querySelectorAll('.domain-chart'));
  const table = section.querySelector('.domain-heatmap');
  const matrix = table.tBodies[0];
  const modelTotals = table.querySelectorAll('.heat-model-count');
  const scaleChoices = section.querySelector('#domain-rank-scales');
  const options = Array.from(scaleChoices.querySelectorAll('input'));
  const domains = Array.from(cards[0].querySelectorAll('.domain-bars > li'), row => ({
    counts: JSON.parse(row.dataset.counts),
    label: row.querySelector('.bar-name').textContent,
    link: row.querySelector('a').getAttribute('href')
  }));
  function setDomainLabel(element, domain) {
    const id = decodeURIComponent(domain.link.split('/domain/')[1]);
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'domain-icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '/dataset/domain-icons.svg#domain-' + id);
    icon.append(use);
    element.replaceChildren(icon, document.createTextNode(domain.label));
  }
  cards.forEach(card => {
    card.querySelectorAll('.domain-bars > li').forEach((row, i) => {
      setDomainLabel(row.querySelector('.bar-name'), domains[i]);
    });
  });
  function sumColumns(rows) {
    return rows[0].map((_, i) => rows.reduce((sum, row) => sum + row[i], 0));
  }
  // Each row contains the domain denominator followed by the four model pass counts.
  const bySize = {};
  for (const size of ['large', 'medium', 'small']) {
    bySize[size] = domains.map(domain => domain.counts[size]);
  }
  bySize.all = domains.map((_, i) => sumColumns([bySize.large[i], bySize.medium[i], bySize.small[i]]));
  const totals = Object.fromEntries(Object.entries(bySize).map(([size, rows]) => [size, sumColumns(rows)]));
  for (const option of options) {
    option.closest('label').querySelector('.rank-base').textContent = totals[option.value][0];
  }

  function rateLabel(passed, total) {
    return (Math.round(1000 * passed / total) / 10).toFixed(1) + '%';
  }

  function render() {
    const counts = bySize[select.value];
    const total = totals[select.value];
    for (const option of options) option.checked = option.value === select.value;
    modelTotals.forEach((element, m) => {
      element.textContent = total[m + 1] + ' / ' + total[0];
    });
    const sorted = [];
    cards.forEach((card, m) => {
      const ranks = domains.map((_, i) => i).sort((a, b) =>
        counts[b][m + 1] * counts[a][0] - counts[a][m + 1] * counts[b][0]);
      sorted.push(ranks);
      card.querySelectorAll('.domain-bars > li').forEach((item, i) => {
        const total = counts[i][0];
        const passed = counts[i][m + 1];
        const percent = 100 * passed / total;
        item.querySelector('.domain-bar-fill').style.width = percent + '%';
        item.querySelector('.bar-count').textContent = passed + '/' + total;
        item.querySelector('.bar-rate').textContent = rateLabel(passed, total);
      });
    });
    Array.from(matrix.rows).forEach((row, rank) => {
      Array.from(row.cells).forEach((cell, m) => {
        const i = sorted[m][rank];
        const total = counts[i][0];
        const passed = counts[i][m + 1];
        const link = cell.querySelector('a');
        link.setAttribute('href', domains[i].link);
        link.title = passed + '/' + total;
        cell.querySelector('.heat-count').textContent = passed + ' / ' + total;
        setDomainLabel(cell.querySelector('.heat-domain'), domains[i]);
        cell.querySelector('.heat-rate').textContent = rateLabel(passed, total);
        cell.dataset.level = Math.min(5, Math.floor(6 * passed / total));
      });
    });
  }
  scaleChoices.addEventListener('change', event => {
    select.value = event.target.value;
    render();
  });
  select.addEventListener('change', render);
  scaleChoices.hidden = false;
  select.closest('label').hidden = false;
  render();
})();
