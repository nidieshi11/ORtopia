(() => {
  const section = document.querySelector('#solving-domains');
  if (!section) return;
  const select = section.querySelector('#solving-domain-size');
  const cards = Array.from(section.querySelectorAll('.domain-chart'));
  const matrix = section.querySelector('.domain-heatmap tbody');
  const domains = Array.from(cards[0].querySelectorAll('.domain-bars > li'), row => ({
    counts: JSON.parse(row.dataset.counts),
    label: row.querySelector('.bar-name').textContent,
    link: row.querySelector('a').getAttribute('href')
  }));
  function rateLabel(passed, total) {
    return (Math.round(1000 * passed / total) / 10).toFixed(1) + '%';
  }

  function render() {
    const counts = domains.map(({ counts }) => select.value === 'all'
      ? counts.large.map((n, i) => n + counts.medium[i] + counts.small[i])
      : counts[select.value]);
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
