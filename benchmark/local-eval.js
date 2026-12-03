(() => {
  const en = document.documentElement.lang.startsWith('en');
  document.querySelectorAll('.eval-command').forEach(block => {
    const button = block.querySelector('button');
    const code = block.querySelector('code');
    if (!button || !code || !navigator.clipboard) return;
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = en ? 'Copied' : '已复制';
      } catch {
        const range = document.createRange(); range.selectNodeContents(code);
        const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
        button.textContent = en ? 'Select and copy' : '请手动复制';
      }
      setTimeout(() => {button.textContent = en ? 'Copy' : '复制';}, 2200);
    });
  });
})();