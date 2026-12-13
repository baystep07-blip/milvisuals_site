(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(pointer: fine)');
  const cards = document.querySelectorAll('.home .catalog a, .home .highlights > div, .home .cta a');
  const reset = card => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--spot-x', '50%');
    card.style.setProperty('--spot-y', '50%');
  };
  for (const card of cards) {
    card.addEventListener('pointermove', event => {
      if (reduce.matches || !finePointer.matches) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty('--rx', `${((.5 - y) * 9).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${((x - .5) * 12).toFixed(2)}deg`);
      card.style.setProperty('--spot-x', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--spot-y', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => reset(card));
    card.addEventListener('blur', () => reset(card));
  }
  const hero = document.querySelector('.home .cover');
  if (hero) {
    hero.addEventListener('pointermove', event => {
      if (reduce.matches || !finePointer.matches) return;
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty('--hero-x', `${((event.clientX - rect.left) / rect.width * 100).toFixed(1)}%`);
      hero.style.setProperty('--hero-y', `${((event.clientY - rect.top) / rect.height * 100).toFixed(1)}%`);
    });
  }
})();
