/* Shared bilingual evidence panel on the individual dataset pages. */
(() => {
  const en = document.documentElement.lang.startsWith('en');
  const msg = (zh, english) => en ? english : zh;
  const revision = new URL(document.currentScript.src).search;
  let records;
  function load() {
    if (!records) records = fetch('data/lean/checks.json' + revision)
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
      const row = data.problems[id];
      if (!row) throw new Error('Missing record');
      const [finding, bounds] = row[en ? 'en' : 'zh'];
      const title = append(section, 'h2', msg('Lean 有效重构检查', 'Lean reformulation check'));
      append(title, 'span', msg('已核验', 'Verified') + ' · Lean ' + data.leanVersion);
      append(section, 'p', finding);
      const details = document.createElement('details');
      section.append(details);
      append(details, 'summary', msg('证明范围与复核', 'Proof scope and verification'));
      append(details, 'p', bounds);
      if (row.location) append(details, 'p', msg('原式位置', 'Source location') + ' · ' + row.location);
      if (row.displayLine) append(details, 'p',
        msg('本页展示版 TeX 行号', 'Line in the displayed TeX edition') + ' · ' + row.displayLine[en ? 'en' : 'zh']);
      append(details, 'code', row.theorem);
      const nav = document.createElement('div');
      nav.className = 'doc-actions';
      section.append(nav);
      const proof = append(nav, 'a', msg('下载 Lean 证明', 'Download Lean proof'));
      proof.className = 'tool';
      proof.href = 'data/lean/' + id + '.lean';
      proof.download = id + '.lean';
      append(details, 'p', msg('使用 Lean ', 'With Lean ') + data.leanVersion + msg(' 运行', ', run'));
      append(details, 'code', 'lean ' + id + '.lean');
      const rerun = append(details, 'p', '');
      const script = append(rerun, 'a', msg('全库复核脚本', 'Dataset verification script'));
      script.href = 'data/lean/check.py';
      script.download = 'check.py';
      const formula = append(nav, 'a', msg('下载核对所用的原式', 'Download source model'));
      formula.className = 'tool';
      const originalDataset = en ? '../../dataset/' : '';
      formula.href = originalDataset + (row.canonical ? 'data/lean/'+id+'.tex' : 'assets/'+id+'/mathematical_model.tex');
      formula.download = id + '.tex';
      if (location.hash.endsWith('/lean')) {
        details.open = true;
        requestAnimationFrame(() => { if (section.isConnected) section.scrollIntoView({block:'start'}); });
      }
      if (row.origin) {
        const source = append(nav, 'a', msg('上游证据', 'Upstream evidence'));
        source.className = 'tool';
        source.href = row.origin;
        source.rel = 'noopener';
        source.target = '_blank';
      }
    } catch (_) {
      if (section.isConnected) section.textContent = msg('Lean 检查记录暂时无法读取。', 'The Lean check record could not be loaded.');
    }
  }
  window.ORTOPIA_LEAN = {mount};
})();
