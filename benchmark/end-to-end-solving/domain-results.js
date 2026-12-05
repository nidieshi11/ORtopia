(() => {
  const section = document.querySelector('#solving-domains');
  if (!section) return;
  const english = document.documentElement.lang.startsWith('en');
  const rows = JSON.parse(document.querySelector('#solve-domain-data').textContent);
  const overall = section.querySelector('.size-scores tbody');
  const models = Array.from(overall.rows, row => ({ identity: row.querySelector('.model-identity') }));
  const links = new Map(rows.map(row => [row.id, row.href]));
  const charts = window.createBenchmarkDomainCharts({
    section, english, iconSheet: '../../dataset/domain-icons.svg', domainHref: id => links.get(id),
    radarDescription: english ? 'solving pass rates by domain, from 0% to 100%' : '各领域求解通过率，范围 0% 至 100%'
  });

  function domainResults(size) {
    return rows.map(({ id, label, counts }) => {
      const [total, ...passes] = size === 'all'
        ? counts.large.map((value, i) => value + counts.medium[i] + counts.small[i])
        : counts[size];
      return { id, label, total, passes, sum: passes.reduce((sum, n) => sum + n, 0) };
    });
  }

  function sortBoard(card, size) {
    const body = card.querySelector('tbody');
    const modelRows = Array.from(body.rows);
    const rank = row => Number(row.querySelector('[data-size="' + size + '"]').dataset.rank);
    modelRows.sort((a, b) => rank(a) - rank(b) || Number(a.dataset.model) - Number(b.dataset.model));
    body.replaceChildren(...modelRows);
    for (const cell of card.querySelectorAll('[data-size]')) {
      cell.classList.toggle('selected-size', cell.dataset.size === size);
    }
  }

  function renderHeatmap(domains) {
    const total = domains.reduce((n, d) => n + d.total, 0);
    charts.renderModelHeatmap(domains, models);
    // Show the per-domain denominator in each solve heatmap cell as well as its rate.
    section.querySelectorAll('.domain-heatmap td a').forEach(link => {
      const count = document.createElement('span');
      count.className = 'heat-count';
      count.textContent = link.title;
      link.append(count);
    });
    section.querySelectorAll('.domain-heatmap thead th').forEach((heading, i) => {
      const count = document.createElement('span');
      count.className = 'heat-model-total';
      count.textContent = (english ? 'Passed ' : '通过 ') + domains.reduce((n, d) => n + d.passes[i], 0) + ' / ' + total;
      heading.append(count);
    });
  }

  function byDifficulty(domains) {
    return [...domains].sort((a, b) => a.sum * b.total - b.sum * a.total);
  }

  function bindPicker(picker, render) {
    const selected = () => picker.querySelector('input:checked').value;
    picker.addEventListener('change', () => render(selected()));
    render(selected());
    picker.hidden = false;
  }

  const template = section.querySelector('#card-size-options');
  function addCardPicker(card, heading, render) {
    const picker = template.content.firstElementChild.cloneNode(true);
    picker.setAttribute('aria-describedby', heading.id);
    for (const option of picker.querySelectorAll('input')) option.name = 'scale-' + heading.id;
    heading.after(picker);
    bindPicker(picker, render);
  }

  for (const card of section.querySelectorAll('.domain-board')) {
    addCardPicker(card, card.querySelector('h4'), size => sortBoard(card, size));
  }
  for (const [i, card] of section.querySelectorAll('#model-difficulty-cards .domain-chart').entries()) {
    const heading = card.querySelector('h4');
    heading.id = 'difficulty-model-' + i;
    addCardPicker(card, heading, size =>
      charts.renderDifficultyList(card.querySelector('.domain-bars'), domainResults(size), i));
  }
  for (const card of section.querySelectorAll('#model-radar-grid .model-radar')) {
    addCardPicker(card, card.querySelector('h4'), size =>
      charts.renderModelRadar(card, domainResults(size), Number(card.dataset.series)));
  }

  bindPicker(section.querySelector('#domain-heatmap-view .chart-scale-picker'), size =>
    renderHeatmap(domainResults(size)));
  bindPicker(section.querySelector('#domain-model-counts .chart-scale-picker'), size =>
    charts.renderModelCounts(byDifficulty(domainResults(size)), models));
  bindPicker(section.querySelector('#difficulty-radar .chart-scale-picker'), size =>
    charts.renderRadar(domainResults(size), models));
  const coverage = section.querySelector('#domain-coverage');
  const coverageLabels = english
    ? { all: 'All instances', small: 'Small instances', medium: 'Medium instances', large: 'Large instances' }
    : { all: '全部实例', small: '小实例', medium: '中实例', large: '大实例' };
  bindPicker(coverage.querySelector('.chart-scale-picker'), size => {
    charts.renderDomainAverages(byDifficulty(domainResults(size)), models.length);
    coverage.querySelector('.coverage-summary strong').textContent = coverageLabels[size];
  });
})();
