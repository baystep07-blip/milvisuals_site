const sky = document.querySelector('.stars');
if (sky) {
  const fragment = document.createDocumentFragment();
  const count = window.matchMedia('(max-width: 760px)').matches ? 72 : 144;
  let seed = 262;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    const star = document.createElement('i');
    const bright = i % 17 === 0;
    const size = bright ? 2.5 : .7 + random() * 1.1;
    star.className = bright ? 'bright' : '';
    Object.assign(star.style, {
      left: random() * 100 + '%', top: random() * 100 + '%',
      width: size + 'px', height: size + 'px',
      animationDelay: -random() * 12 + 's'
    });
    star.style.setProperty('--star-opacity', String(.3 + random() * .6));
    star.style.setProperty('--star-duration', 6 + random() * 7 + 's');
    fragment.append(star);
  }
  sky.replaceChildren(fragment);
}

const scenes = [...document.querySelectorAll('.sky-choice button')];
function selectScene(scene) {
  if (!scenes.some(button => button.dataset.sky === scene)) return;
  document.body.dataset.scene = scene;
  for (const button of scenes) {
    button.setAttribute('aria-pressed', String(button.dataset.sky === scene));
  }
}
for (const button of scenes) {
  button.addEventListener('click', () => {
    selectScene(button.dataset.sky);
    try { localStorage.setItem('mil-sky', button.dataset.sky); } catch {}
  });
}
try { selectScene(localStorage.getItem('mil-sky')); } catch {}

const holidaySong = document.querySelector('.holiday-song');
if (holidaySong) {
  const verses = [...holidaySong.querySelectorAll('[data-song-verse]')];
  const pauseButton = holidaySong.querySelector('[data-song-pause]');
  const nextButton = holidaySong.querySelector('[data-song-next]');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let currentVerse = 0;
  let userPaused = motionPreference.matches;
  let timer;
  const renderPause = () => {
    holidaySong.classList.toggle('is-paused', userPaused);
    pauseButton.setAttribute('aria-pressed', String(userPaused));
    pauseButton.setAttribute('aria-label', userPaused ? 'Продолжить смену строк' : 'Приостановить смену строк');
    pauseButton.textContent = userPaused ? 'Продолжить' : 'Пауза';
  };
  const showNext = () => {
    currentVerse = (currentVerse + 1) % verses.length;
    verses.forEach((verse, index) => {
      verse.classList.toggle('is-active', index === currentVerse);
      verse.setAttribute('aria-hidden', String(index !== currentVerse));
    });
    holidaySong.querySelector('[data-song-page]').textContent = '0' + (currentVerse + 1) + ' / 02';
  };
  const schedule = () => {
    clearInterval(timer);
    if (!userPaused && !document.hidden) timer = setInterval(showNext, 10000);
  };
  pauseButton.addEventListener('click', () => { userPaused = !userPaused; renderPause(); schedule(); });
  nextButton.addEventListener('click', () => { showNext(); schedule(); });
  document.addEventListener('visibilitychange', schedule);
  motionPreference.addEventListener('change', event => {
    if (event.matches) { userPaused = true; renderPause(); schedule(); }
  });
  renderPause();
  schedule();
}
