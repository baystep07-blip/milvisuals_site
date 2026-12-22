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
