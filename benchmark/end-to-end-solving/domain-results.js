(() => {
  const section = document.querySelector('#solving-domains');
  if (!section) return;
  const select = section.querySelector('#solving-domain-size');
  const coverage = Array.from(section.querySelectorAll('.coverage-list > li'));
  const cards = Array.from(section.querySelectorAll('.domain-chart'));
  const countRows = section.querySelectorAll('.model-counts-table tbody tr');
  const matrix = section.querySelector('.domain-heatmap tbody');
  const domains = coverage.map(row => ({
    counts: JSON.parse(row.dataset.counts),
    label: row.querySelector('.coverage-name').textContent,
    link: row.querySelector('a').getAttribute('href')
  }));
  function rateLabel(passed, total) {
    return (Math.round(1000 * passed / total) / 10).toFixed(1) + '%';
  }

  function render() {
    const counts = domains.map(({ counts }) => select.value === 'all'
      ? counts.large.map((n, i) => n + counts.medium[i] + counts.small[i])
      : counts[select.value]);
    const largest = Math.max(...counts.map(row => row[0]));
    const sorted = [];
    coverage.forEach((item, i) => {
      const [total, covered] = counts[i];
      item.querySelector('.coverage-total').style.width = (100 * total / largest) + '%';
      item.querySelector('.coverage-pass').style.width = (100 * covered / total) + '%';
      item.querySelector('.coverage-count').textContent = covered + ' / ' + total;
      countRows[i].querySelectorAll('td').forEach((cell, m) => {
        const passed = counts[i][m + 2];
        cell.querySelector('.count-value').textContent = passed;
        cell.querySelector('.count-fill').style.width = (100 * passed / largest) + '%';
      });
    });
    cards.forEach((card, m) => {
      const ranks = domains.map((_, i) => i).sort((a, b) =>
        counts[b][m + 2] * counts[a][0] - counts[a][m + 2] * counts[b][0]);
      sorted.push(ranks);
      card.querySelectorAll('.domain-bars > li').forEach((item, i) => {
        const total = counts[i][0];
        const passed = counts[i][m + 2];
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
        const passed = counts[i][m + 2];
        const link = cell.querySelector('a');
        link.setAttribute('href', domains[i].link);
        link.title = passed + '/' + total;
        cell.querySelector('.heat-domain').textContent = domains[i].label;
        cell.querySelector('.heat-rate').textContent = rateLabel(passed, total);
        cell.dataset.level = Math.min(5, Math.floor(6 * passed / total));
      });
    });
  }
  select.onchange = render;
  select.closest('label').hidden = false;
  render();
})();
