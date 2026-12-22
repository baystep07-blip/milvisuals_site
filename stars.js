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


const snowLayer = document.querySelector('.winter-snow');
if (snowLayer) {
  const snowFragment = document.createDocumentFragment();
  for (let i = 0; i < (window.matchMedia('(max-width:760px)').matches ? 30 : 48); i++) {
    const flake = document.createElement('i');
    flake.style.setProperty('--snow-left', ((i * 37.13) % 100) + '%');
    flake.style.setProperty('--snow-size', (1.5 + i % 3) + 'px');
    flake.style.setProperty('--snow-time', (14 + i % 12) + 's');
    flake.style.setProperty('--snow-delay', (-i * 1.83) + 's');
    flake.style.setProperty('--snow-drift', (i % 2 ? 45 : -45) + 'px');
    flake.style.setProperty('--snow-opacity', String(.18 + (i % 4) * .09));
    snowFragment.append(flake);
  }
  snowLayer.append(snowFragment);
}

const musicPanel = document.querySelector('.audio-only-player');
if (musicPanel) {
  const tracks = [{"id":"6MtUSSf9h4s2lKkkkXdu5J","title":"ДИНАСТИЯ","artist":"VILLIAN, madk1d"},{"id":"7dTk8nSbpuzQZin017phnY","title":"КИС Ю","artist":"NEXTIME, Даник"},{"id":"2O9gTMtQz4mSnn0z58o5x5","title":"ЗНАК","artist":"Toxi$, Дора"}];
  const screen = musicPanel.querySelector('[data-music-screen]');
  const stop = musicPanel.querySelector('[data-music-stop]');
  const buttons = [...musicPanel.querySelectorAll('[data-music-index]')];
  function selectTrack(index) {
    const track = tracks[index];
    if (!track) return;
    const frame = document.createElement('iframe');
    frame.title = track.title + ' — ' + track.artist + ' · аудио';
    frame.src = 'https://open.spotify.com/embed/track/' + track.id + '?utm_source=generator&theme=0';
    frame.width = '100%';
    frame.height = '80';
    frame.setAttribute('frameborder', '0');
    frame.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture';
    screen.replaceChildren(frame);
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    stop.disabled = false;
    stop.textContent = 'Выключить';
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => selectTrack(index)));
  stop.addEventListener('click', () => {
    screen.replaceChildren();
    const message = document.createElement('span');
    message.className = 'audio-stopped';
    message.textContent = 'Музыка выключена. Выбери трек, чтобы включить.';
    screen.append(message);
    buttons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    stop.disabled = true;
  });
}
