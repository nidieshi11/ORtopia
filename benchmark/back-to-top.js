(() => {
  const button = document.querySelector('.back-to-top');
  const intro = document.querySelector('.modeling-intro');
  const heading = intro.querySelector('h1');

  // Reveal the shortcut once the opening section has scrolled past.
  const observer = new IntersectionObserver(([entry]) => {
    button.hidden = entry.boundingClientRect.bottom >= 0;
  });
  observer.observe(intro);

  button.addEventListener('click', () => {
    heading.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' });
  });
})();
