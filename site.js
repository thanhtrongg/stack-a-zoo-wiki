// Tìm kiếm, mở menu trên điện thoại, lọc và xếp bảng. Không có JavaScript thì trang vẫn đọc được đủ.
(() => {
  const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)];
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

  // nhớ thứ tiếng người đọc tự chọn
  $$(".lang a").forEach((a) => {
    a.addEventListener("click", () => { try { localStorage.setItem("lang", a.lang); } catch {} });
  });

  const burger = $(".burger"), menu = $(".menu");
  burger?.addEventListener("click", () => burger.setAttribute("aria-expanded", String(menu.classList.toggle("open"))));

  // ô tìm kiếm: gõ không dấu cũng ra
  const box = $(".find input"), hits = $(".hits");
  let list, at = -1;
  const load = () => (list ??= fetch("search.json").then((r) => r.json()).then((rows) => rows.map((r) => ({ ...r, t: plain(r.title), k: plain(`${r.title} ${r.words}`) }))).catch(() => { list = undefined; return []; }));
  const show = async () => {
    const q = plain(box.value.trim());
    if (!q) { hits.hidden = true; return; }
    const rows = await load();
    if (plain(box.value.trim()) !== q) return;
    const found = rows.filter((r) => q.split(/\s+/).every((w) => r.k.includes(w))).sort((a, b) => b.t.startsWith(q) - a.t.startsWith(q) || b.t.includes(q) - a.t.includes(q)).slice(0, 9);
    at = -1;
    hits.replaceChildren(...found.map((r) => {
      const a = document.createElement("a"), img = document.createElement("img"), div = document.createElement("div"), b = document.createElement("b"), s = document.createElement("small");
      a.href = r.url; img.src = `../img/${r.icon}`; img.alt = ""; b.textContent = r.title; s.textContent = r.about; div.append(b, s); a.append(img, div);
      return a;
    }));
    if (!found.length) { const p = document.createElement("p"); p.textContent = box.dataset.none; hits.append(p); }
    hits.hidden = false;
  };
  box?.addEventListener("focus", () => { load(); show(); });
  box?.addEventListener("input", show);
  box?.addEventListener("keydown", (e) => {
    const rows = $$("a", hits);
    if (e.key === "Escape") { hits.hidden = true; return; }
    if (e.key === "Enter" && rows.length && !hits.hidden) { e.preventDefault(); rows[Math.max(at, 0)].click(); return; }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && rows.length) {
      e.preventDefault();
      at = (at + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
      rows.forEach((a, i) => a.classList.toggle("on", i === at));
      rows[at].scrollIntoView({ block: "nearest" });
    }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".find")) hits.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); box.focus(); } });

  // lọc theo khu, theo độ hiếm
  $$(".filter").forEach((bar) => {
    const rows = $$("[data-zone]", $(bar.dataset.for)), pick = {};
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const { key, value } = b.dataset;
      pick[key] = pick[key] === value ? undefined : value;
      $$("button", bar).forEach((x) => x.setAttribute("aria-pressed", String(pick[x.dataset.key] === x.dataset.value)));
      rows.forEach((r) => { r.hidden = Object.entries(pick).some(([k, v]) => v && r.dataset[k] !== v); });
    });
  });
  // bấm đầu cột để xếp lại
  $$("th button").forEach((b) => b.addEventListener("click", () => {
    const th = b.parentElement, i = [...th.parentElement.children].indexOf(th), body = th.closest("table").tBodies[0], up = th.getAttribute("aria-sort") !== "descending";
    $$("th", th.parentElement).forEach((x) => x.removeAttribute("aria-sort"));
    th.setAttribute("aria-sort", up ? "descending" : "ascending");
    const val = (r) => { const c = r.children[i]; return c.dataset.v ? Number(c.dataset.v) : c.textContent.trim(); };
    body.append(...[...body.rows].sort((a, b) => { const x = val(a), y = val(b), d = typeof x === "number" ? y - x : x.localeCompare(y); return up ? d : -d; }));
  }));
})();
