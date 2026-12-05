(() => {
  const section = document.querySelector('#solving-domains');
  if (!section) return;
  const english = document.documentElement.lang.startsWith('en');
  const rows = JSON.parse(document.querySelector('#solve-domain-data').textContent);
  const overall = section.querySelector('.size-scores tbody');
  const models = Array.from(overall.rows, row => ({ row, identity: row.querySelector('.model-identity') }));
  const links = new Map(rows.map(row => [row.id, row.href]));
  const controls = document.querySelector('#domain-rank-scales');
  const charts = window.createBenchmarkDomainCharts({
    section, english, iconSheet: '../../dataset/domain-icons.svg', domainHref: id => links.get(id),
    radarDescription: english ? 'solving pass rates by domain, from 0% to 100%' : '各领域求解通过率，范围 0% 至 100%'
  });

  function render(size) {
    const selectedOption = controls.querySelector('input:checked');
    const sizeLabel = selectedOption.dataset.label;
    for (const label of section.querySelectorAll('.current-scale')) label.textContent = sizeLabel;
    for (const cell of section.querySelectorAll('.size-scores [data-size]')) {
      cell.classList.toggle('selected-size', cell.dataset.size === size);
    }
    const domains = rows.map(({ id, label, counts }) => {
      const [total, ...passes] = size === 'all'
        ? counts.large.map((value, i) => value + counts.medium[i] + counts.small[i])
        : counts[size];
      return { id, label, total, passes, sum: passes.reduce((sum, n) => sum + n, 0) };
    });
    const total = domains.reduce((n, d) => n + d.total, 0);
    const ranking = models.map(({ row }, i) => ({
      row, passed: domains.reduce((n, d) => n + d.passes[i], 0)
    })).sort((a, b) => b.passed - a.passed);
    overall.replaceChildren(...ranking.map(({ row }) => row));
    const hardestFirst = [...domains].sort((a, b) => a.sum * b.total - b.sum * a.total);
    // Each scale has its own ranks. Order the rows by the selected column.
    for (const card of section.querySelectorAll('.domain-board')) {
      const body = card.querySelector('tbody');
      const modelRows = Array.from(body.rows);
      const rank = row => Number(row.querySelector('[data-size="' + size + '"]').dataset.rank);
      modelRows.sort((a, b) => rank(a) - rank(b) || Number(a.dataset.model) - Number(b.dataset.model));
      body.replaceChildren(...modelRows);
      for (const cell of card.querySelectorAll('[data-size]')) {
        cell.classList.toggle('selected-size', cell.dataset.size === size);
      }
    }
    for (const option of section.querySelectorAll('.chart-scale-picker input')) option.checked = option.value === size;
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
    charts.renderDomainAverages(hardestFirst, models.length);
    charts.renderModelCounts(hardestFirst, models);
    charts.renderDifficultyByModel(domains, models);
    charts.renderRadar(domains, models);
    charts.renderModelRadars(domains, models);
  }
  controls.addEventListener('change', event => render(event.target.value));
  section.addEventListener('change', event => {
    if (!event.target.matches('.chart-scale-picker input')) return;
    const size = event.target.value;
    controls.querySelector('input[value="' + size + '"]').checked = true;
    render(size);
  });
  render(controls.querySelector('input:checked').value);
  for (const picker of section.querySelectorAll('.chart-scale-picker')) picker.hidden = false;
  controls.hidden = false;
})();
