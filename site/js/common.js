export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
export const $ = (root, selector) => root.querySelector(selector);
export const $$ = (root, selector) => [...root.querySelectorAll(selector)];
export const fmt = (bytes) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1048576
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1048576).toFixed(2)} MB`;
export function download(data, name, type = "application/octet-stream") {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function copyText(text, button) {
  const done = () => {
    if (button) {
      const old = button.textContent;
      button.textContent = "Copied!";
      setTimeout(() => (button.textContent = old), 1400);
    }
  };
  if (navigator.clipboard?.writeText)
    navigator.clipboard
      .writeText(String(text))
      .then(done)
      .catch(() => fallback());
  else fallback();
  function fallback() {
    const t = document.createElement("textarea");
    t.value = String(text);
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.append(t);
    t.select();
    try {
      document.execCommand("copy");
      done();
    } catch (e) {}
    t.remove();
  }
}
export function copyButton(target, label = "Copy") {
  return `<button type="button" class="button small" data-copy="${esc(target)}">${label}</button>`;
}
export function setupCopy(root) {
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    const el = root.querySelector(`#${CSS.escape(b.dataset.copy)}`);
    if (el)
      copyText("value" in el ? el.value : (el.innerText ?? el.textContent), b);
  });
}
const loading = {};
export function loadScript(path, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  if (!loading[path])
    loading[path] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = path;
      s.onload = () =>
        window[globalName]
          ? resolve(window[globalName])
          : reject(new Error("The tool library could not be loaded."));
      s.onerror = () =>
        reject(new Error("The local tool library could not be loaded."));
      document.head.append(s);
    }).catch((e) => {
      delete loading[path];
      throw e;
    });
  return loading[path];
}
export function save(key, value, store = localStorage) {
  try {
    store.setItem(key, value);
  } catch (e) {}
}
export function get(key, fallback = "", store = localStorage) {
  try {
    return store.getItem(key) ?? fallback;
  } catch (e) {
    return fallback;
  }
}
export function seeded(seed) {
  let a = 2166136261;
  for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
export function textResult(id, title = "Output") {
  return `<div class="field"><div class="output-head"><label for="${id}">${title}</label>${copyButton(id)}</div><textarea id="${id}" class="mono" readonly></textarea></div>`;
}
export function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
