(() => {
  "use strict";
  const overlay = document.getElementById("site-loader");
  if (!overlay) return;
  if (!document.documentElement.classList.contains("is-booting")) return;
  overlay.hidden = false;
  const started = performance.now();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const locked = [...document.body.children].filter(el =>
    el !== overlay && !["SCRIPT", "STYLE"].includes(el.tagName) && !el.inert);
  locked.forEach(el => { el.inert = true; el.setAttribute("data-boot-inert", ""); });
  const label = overlay.querySelector("[data-loader-label]");
  const number = overlay.querySelector("[data-loader-percent]");
  const fill = overlay.querySelector(".loader-fill");
  const bar = overlay.querySelector('[role="progressbar"]');
  let closed = false;
  let timeout;
  const release = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timeout);
    clearTimeout(window.milBootFailsafe);
    document.documentElement.classList.remove("is-booting");
    locked.forEach(el => { el.inert = false; el.removeAttribute("data-boot-inert"); });
    overlay.classList.add("is-leaving");
    window.setTimeout(() => overlay.remove(), reduceMotion ? 0 : 700);
  };
  const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  const imageReady = src => new Promise(resolve => {
    const image = new Image();
    image.onload = () => image.decode ? image.decode().catch(() => {}).then(resolve) : resolve();
    image.onerror = resolve;
    image.src = src;
  });
  let scene = "space";
  try { const saved = localStorage.getItem("mil-sky"); if (["space", "orbit", "dusk"].includes(saved)) scene = saved; } catch {}
  const backgrounds = {space: "/assets/cosmic-sky.png", orbit: "/assets/orbit.webp", dusk: "/assets/dusk-sky.png"};
  const pageReady = new Promise(resolve => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, {once: true});
  });
  const tasks = [
    imageReady("/assets/mark.svg"),
    document.fonts ? document.fonts.load("500 16px Onest") : Promise.resolve(),
    document.fonts ? document.fonts.load("550 20px Unbounded") : Promise.resolve(),
    imageReady(backgrounds[scene]),
    imageReady("/assets/santa-velvet.png"),
    pageReady
  ];
  let completed = 0;
  const report = () => {
    if (closed) return;
    completed++;
    const percent = Math.round(completed / tasks.length * 100);
    label.textContent = completed < 3 ? "Подготовка" : "Загрузка сайта";
    number.textContent = percent + "%";
    fill.style.width = percent + "%";
    bar.setAttribute("aria-valuenow", String(percent));
  };
  // A failed or very slow asset must never lock visitors out of the public site.
  timeout = window.setTimeout(release, 6500);
  Promise.all(tasks.map(task => Promise.resolve(task).catch(() => {}).then(report)))
    .then(async () => {
      if (closed) return;
      label.textContent = "Готово";
      await wait(Math.max(0, (reduceMotion ? 0 : 1000) - (performance.now() - started)));
      if (!reduceMotion) await wait(220);
      release();
    }).catch(release);
  window.addEventListener("pageshow", event => { if (event.persisted) release(); });
})();