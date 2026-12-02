(() => {
  const rows = Array.from(document.querySelectorAll('.case-results tbody tr'));
  const input = document.getElementById('problem-search');
  if (!rows.length || !input) return;
  const english = document.documentElement.lang.startsWith('en');
  const prev = document.getElementById('prev');
  const next = document.getElementById('next');
  const range = document.getElementById('result-range');
  const searchable = rows.map(row => row.querySelector('th').textContent.normalize('NFKC').toLowerCase());
  const pageSize = 15;
  let page = 0;

  function showPage() {
    const term = input.value.trim().normalize('NFKC').toLowerCase();
    let matched = 0;
    const first = page * pageSize;
    rows.forEach((row, index) => {
      const match = searchable[index].includes(term);
      row.hidden = !(match && matched >= first && matched < first + pageSize);
      if (match) matched++;
    });
    const last = Math.min(first + pageSize, matched);
    range.textContent = matched
      ? (english ? `${first + 1}–${last} of ${matched} problems` : `第 ${first + 1}–${last} 题，共 ${matched} 题`)
      : (english ? 'No matching problems.' : '没有匹配的题目。');
    prev.disabled = page === 0;
    next.disabled = last >= matched;
  }
  input.addEventListener('input', () => { page = 0; showPage(); });
  prev.addEventListener('click', () => { page--; showPage(); });
  next.addEventListener('click', () => { page++; showPage(); });
  showPage();
  document.querySelector('.filter-tools').hidden = false;
  document.querySelector('.page-controls').hidden = false;
})();
