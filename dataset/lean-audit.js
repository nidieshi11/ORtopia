/* Public verification summary. Only render the finding, scope and source-model location. */
(() => {
  const en = document.documentElement.lang.startsWith('en');
  const msg = (zh, english) => en ? english : zh;
  const revision = new URL(document.currentScript.src).search;
  let records;
  function load() {
    if (!records) records = fetch('data/verification-summary.json' + revision)
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .catch(error => { records = undefined; throw error; });
    return records;
  }
  function append(parent, tag, content) {
    const element = document.createElement(tag);
    element.textContent = content;
    parent.append(element);
    return element;
  }
  async function mount(id, section) {
    try {
      const data = await load();
      if (!section.isConnected) return;
      const row = data[id];
      if (!row) throw new Error('Missing record');
      const {finding, scope} = row;
      const title = append(section, 'h2', msg('Lean 核验结果', 'Lean verification result'));
      append(title, 'span', msg('已核验', 'Verified'));
      append(section, 'p', finding);
      const details = document.createElement('details');
      section.append(details);
      append(details, 'summary', msg('核验范围', 'Scope of verification'));
      append(details, 'p', scope);
      if (row.location) append(details, 'p', msg('原式位置', 'Source location') + ' · ' + row.location);
      if (row.displayLine) append(details, 'p',
        msg('本页展示版 TeX 行号', 'Line in the displayed TeX edition') + ' · ' + row.displayLine);
      if (location.hash.endsWith('/lean')) {
        details.open = true;
        requestAnimationFrame(() => { if (section.isConnected) section.scrollIntoView({block:'start'}); });
      }
    } catch (_) {
      if (section.isConnected) section.textContent = msg('Lean 检查记录暂时无法读取。', 'The Lean check record could not be loaded.');
    }
  }
  window.ORTOPIA_LEAN = {mount};
})();
