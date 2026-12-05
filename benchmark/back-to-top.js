(() => {
  const button = document.querySelector('.back-to-top');
  const heading = document.querySelector('.modeling-intro h1');

  function updateVisibility() {
    button.hidden = window.scrollY < window.innerHeight * 0.75;
  }

  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', updateVisibility);
  window.addEventListener('pageshow', updateVisibility);
  updateVisibility();

  button.addEventListener('click', () => {
    heading.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  });
})();
