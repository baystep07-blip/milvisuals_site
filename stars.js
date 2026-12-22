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
