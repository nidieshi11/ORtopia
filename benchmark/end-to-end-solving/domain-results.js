(() => {
  const section = document.querySelector('#solving-domains');
  if (!section) return;
  const english = document.documentElement.lang.startsWith('en');
  const rows = JSON.parse(document.querySelector('#solve-domain-data').textContent);
  const models = Array.from(section.querySelectorAll('.size-scores tbody .model-identity'), identity => ({ identity }));
  const links = new Map(rows.map(row => [row.id, row.href]));
  const controls = document.querySelector('#domain-rank-scales');
  const overall = section.querySelector('.overall-chart tbody');
  const rowTemplate = overall.rows[0].cloneNode(true);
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
    const ranking = models.map(({ identity }, i) => ({
      identity, passed: domains.reduce((n, d) => n + d.passes[i], 0)
    })).sort((a, b) => b.passed - a.passed);
    overall.replaceChildren(...ranking.map(({ identity, passed }) => {
      const row = rowTemplate.cloneNode(true);
      row.querySelector('.model-identity').replaceWith(identity.cloneNode(true));
      const rate = 100 * passed / total;
      row.querySelector('.rate-fill').style.width = rate + '%';
      row.querySelector('.rate-value').textContent = rate.toFixed(2) + '%';
      row.cells[2].textContent = passed;
      row.cells[3].textContent = total - passed;
      return row;
    }));
    const hardestFirst = [...domains].sort((a, b) => a.sum * b.total - b.sum * a.total);
    charts.renderDomainModelRanking(domains, models);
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
  render(controls.querySelector('input:checked').value);
  controls.hidden = false;
})();
