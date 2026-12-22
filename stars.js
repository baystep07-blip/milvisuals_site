const sky = document.querySelector('.stars');
for (let i = 0; i < 64; i++) {
  const star = document.createElement('i');
  const size = i % 8 ? 1.6 : 3;
  Object.assign(star.style, {
    left: Math.random() * 96 + '%',
    top: Math.random() * 96 + '%',
    width: size + 'px', height: size + 'px',
    animationDuration: 3 + Math.random() * 5 + 's',
    animationDelay: -8 * Math.random() + 's'
  });
  sky.append(star);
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
