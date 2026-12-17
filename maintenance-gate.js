(() => {
  const now = new Date();
  const reopened = now.getFullYear() > 2026 ||
    (now.getFullYear() === 2026 && (now.getMonth() > 11 ||
      (now.getMonth() === 11 && now.getDate() >= 15)));
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const isLanding = path === "/" || path.endsWith("/index.html");
  if (reopened && isLanding) {
    window.location.replace("/home.html");
  } else if (!reopened && !isLanding) {
    window.location.replace("/");
  }
})();
