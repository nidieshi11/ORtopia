(() => {
  const link = document.getElementById('contact-link');
  const dialog = document.getElementById('contact-dialog');
  const close = dialog.querySelector('.contact-close');
  const wechat = dialog.querySelector('.wechat');
  const qrButton = dialog.querySelector('.contact-qr');
  const qr = document.getElementById('group-qr');
  const chinese = new URLSearchParams(location.search).get('lang') === 'zh';

  document.addEventListener('DOMContentLoaded', () => {
    const appearance = document.querySelector('main > .appearance-button');
    if (appearance) link.parentElement.append(appearance);
  });

  if (chinese) {
    link.lang = dialog.lang = 'zh-CN';
    link.textContent = '联系我们';
    dialog.querySelector('h2').textContent = '联系方式';
    dialog.querySelector('h3').textContent = '微信交流群';
    dialog.querySelector('.rednote span:last-child').textContent = '小红书';
    wechat.querySelector('span:last-child').textContent = '微信';
    qr.alt = '用微信扫码加入 BIGSCITY 交流群';
    close.setAttribute('aria-label', '关闭');
  }

  function setZoom(enlarged) {
    dialog.classList.toggle('enlarged', enlarged);
    const enlargeLabel = chinese ? '放大微信群二维码' : 'Enlarge WeChat group QR code';
    const restoreLabel = chinese ? '缩小微信群二维码' : 'Reduce WeChat group QR code';
    qrButton.title = enlarged ? restoreLabel : enlargeLabel;
    wechat.title = enlargeLabel;
    qrButton.setAttribute('aria-pressed', String(enlarged));
    wechat.setAttribute('aria-pressed', String(enlarged));
  }

  setZoom(false);
  link.addEventListener('click', event => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    // Display the bundled QR immediately and pick up code changes from the lab.
    const current = new Image();
    current.onload = () => { qr.src = current.src; };
    current.src = 'https://bigscity.ai/art/discussion-group-qr.png';
  });

  wechat.addEventListener('click', () => {
    setZoom(true);
    qrButton.focus();
  });
  qrButton.addEventListener('click', () => setZoom(!dialog.classList.contains('enlarged')));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => setZoom(false));
})();
