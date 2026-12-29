(() => {
  const storageKey = "milvisuals-language";
  const root = new URL("/connect/language-map.json?v=8", document.currentScript.src);
  const labels = {en: "English", ru: "Русский", kk: "Қазақша"};
  const codes = {en: "EN", ru: "RU", kk: "KZ"};
  let translations = null;
  let current = "en";
  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  const cyrillic = /[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
  function getText(node) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    return originalText.get(node);
  }
  function translatedTemplate(value, lang) {
    for (const [source, english] of Object.entries(translations.en)) {
      if (!source.includes("${")) continue;
      const parts = source.split(/\$\{[^}]+\}/g);
      const pattern = new RegExp("^" + parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\s\\S]*?)") + "$");
      const match = value.match(pattern);
      if (!match) continue;
      const target = lang === "en" ? english : (translations[lang][english] || english);
      let index = 1;
      return target.replace(/\$\{[^}]+\}/g, () => match[index++] || "");
    }
    return value;
  }
  function localize(value, lang) {
    if (!translations) return value;
    if (cyrillic.test(value)) {
      const en = translations.en[value] || translatedTemplate(value, "en");
      return lang === "en" ? en : (lang === "ru" ? value : (translations.kk[en] || translatedTemplate(value, "kk")));
    }
    if (lang === "en") return value;
    return translations[lang][value] || value;
  }
  function apply(lang) {
    current = lang;
    document.documentElement.lang = lang;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement || /^(SCRIPT|STYLE|SVG|NOSCRIPT)$/.test(node.parentElement.tagName)) continue;
      node.nodeValue = localize(getText(node), lang);
    }
    const attrs = ["aria-label", "aria-description", "title", "alt", "placeholder", "content", "value"];
    document.querySelectorAll("*").forEach(el => {
      if (/^(SCRIPT|STYLE)$/.test(el.tagName)) return;
      let saved = originalAttributes.get(el);
      if (!saved) { saved = {}; originalAttributes.set(el, saved); }
      for (const attr of attrs) {
        if (!el.hasAttribute(attr)) continue;
        if (!(attr in saved)) saved[attr] = el.getAttribute(attr);
        el.setAttribute(attr, localize(saved[attr], lang));
      }
    });
    const title = document.querySelector("title");
    if (title && !title.dataset.base) title.dataset.base = title.textContent;
    if (title) title.textContent = localize(title.dataset.base, lang);
    document.querySelectorAll("[data-language-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.languageChoice === lang));
    });
    localStorage.setItem(storageKey, lang);
  }
  function mountPicker() {
    if (document.querySelector(".language-picker")) return;
    const picker = document.createElement("nav");
    picker.className = "language-picker wrap";
    picker.setAttribute("aria-label", "Language");
    picker.innerHTML = `<span class="language-label">Language</span><div class="language-options">${Object.entries(codes).map(([lang, code]) => `<button type="button" data-language-choice="${lang}" aria-pressed="${lang === current}">${code}<span>${labels[lang]}</span></button>`).join("")}</div>`;
    const credit = document.querySelector(".site-credit");
    if (credit) credit.after(picker);
    else if (document.querySelector(".legal")) document.querySelector(".legal").before(picker);
    else document.body.append(picker);
    picker.addEventListener("click", event => {
      const button = event.target.closest("[data-language-choice]");
      if (button) apply(button.dataset.languageChoice);
    });
  }
  mountPicker();
  fetch(root).then(response => response.json()).then(data => {
    translations = data;
    const saved = localStorage.getItem(storageKey);
    apply(["en", "ru", "kk"].includes(saved) ? saved : "ru");
    const observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE && node.parentElement && !/^(SCRIPT|STYLE|SVG)$/.test(node.parentElement.tagName)) {
            originalText.set(node, node.nodeValue);
            node.nodeValue = localize(node.nodeValue, current);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              const child = walker.currentNode;
              if (!/^(SCRIPT|STYLE|SVG)$/.test(child.parentElement.tagName)) {
                originalText.set(child, child.nodeValue);
                child.nodeValue = localize(child.nodeValue, current);
              }
            }
          }
        }
      }
    });
    observer.observe(document.body, {childList: true, subtree: true});
  }).catch(() => {});
})();


