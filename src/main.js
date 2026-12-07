import { parts, lessons, byId, firstOfPart } from "./lessons/index.js";
import { SETUP_DOC } from "./setup.js";
import { WIDGETS } from "./widgets.js";

const app = document.getElementById("app");
const KEY = "packetcruise.progress.v1";

let done = new Set();
try {
  done = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
} catch {
  done = new Set();
}
const saveDone = () => localStorage.setItem(KEY, JSON.stringify([...done]));

/* ---------------- shell ---------------- */
const topbar = document.createElement("header");
topbar.className = "topbar";
topbar.innerHTML = `
  <button class="nav-toggle" id="navToggle" aria-label="Open contents">☰</button>
  <a class="brand" href="#/">
    <span class="brand-mark"></span>
    <span class="brand-name">PACKET <b>CRUISE</b></span>
  </a>
  <button class="search-trigger" id="searchBtn" aria-label="Search lessons">
    <span>Search</span><kbd>⌘K</kbd>
  </button>
  <div class="top-progress">
    <span id="tp-label">0 / ${lessons.length}</span>
    <div class="tp-bar"><div class="tp-fill" id="tp-fill"></div></div>
  </div>`;

const shell = document.createElement("div");
shell.className = "shell";

const sidebar = document.createElement("aside");
sidebar.className = "sidebar";

const main = document.createElement("main");
shell.append(sidebar, main);
app.append(topbar, shell);

const closeNav = () => document.body.classList.remove("nav-open");
document.getElementById("searchBtn").addEventListener("click", openSearch);
document.getElementById("navToggle").addEventListener("click", (e) => {
  e.stopPropagation();
  document.body.classList.toggle("nav-open");
});
sidebar.addEventListener("click", (e) => {
  if (e.target.closest(".sb-link")) closeNav();
});
document.addEventListener("click", (e) => {
  if (!document.body.classList.contains("nav-open")) return;
  if (e.target.closest(".sidebar") || e.target.closest("#navToggle")) return;
  closeNav();
});
document.addEventListener("keydown", (e) => {
  if (searchOpen) return;
  if (e.key === "Escape") closeNav();
  const lesson = byId[(location.hash.match(/^#\/l\/([\w-]+)$/) || [])[1]];
  if (!lesson) return;
  if (e.key === "ArrowRight") {
    const next = lessons[lesson.index + 1];
    if (next) { done.add(lesson.id); saveDone(); location.hash = `#/l/${next.id}`; }
  }
  if (e.key === "ArrowLeft") {
    const prev = lessons[lesson.index - 1];
    if (prev) location.hash = `#/l/${prev.id}`;
  }
});

function renderSidebar(activeId) {
  sidebar.innerHTML = "";
  const setupLink = document.createElement("a");
  setupLink.className = "sb-link sb-setup";
  setupLink.href = "#/setup";
  setupLink.innerHTML = `<span class="sb-num">⌘</span><span>Lab setup guide</span>`;
  sidebar.append(setupLink);
  for (const part of parts) {
    const block = document.createElement("div");
    block.className = "sb-part";
    block.innerHTML = `<div class="sb-part-head"><span>${part.num}</span>${part.title}</div>`;
    for (const lesson of lessons.filter((l) => l.part === part.id)) {
      const a = document.createElement("a");
      a.className = "sb-link";
      a.href = `#/l/${lesson.id}`;
      if (lesson.id === activeId) a.classList.add("active");
      if (done.has(lesson.id)) a.classList.add("done");
      a.innerHTML = `<span class="sb-num">${String(lesson.n).padStart(2, "0")}</span><span>${lesson.title}</span><span class="sb-badge">✓</span>`;
      block.append(a);
    }
    sidebar.append(block);
  }
}

function renderProgress() {
  const pct = Math.round((done.size / lessons.length) * 100);
  const label = document.getElementById("tp-label");
  const fill = document.getElementById("tp-fill");
  if (label) label.textContent = `${done.size} / ${lessons.length}`;
  if (fill) fill.style.width = pct + "%";
}


/* ---------------- search palette ---------------- */
const stripHtml = (v) =>
  String(v ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SEARCH_INDEX = lessons.map((l) => {
  const chunks = [l.title, l.subtitle];
  l.blocks.forEach((b) => {
    chunks.push(b.html, b.caption, b.text, b.title, b.label, b.note);
    (b.items || []).forEach((i) => chunks.push(i));
    (b.head || []).forEach((h) => chunks.push(h));
    (b.rows || []).forEach((r) => r.forEach((c) => chunks.push(c)));
    (b.steps || []).forEach((st) => chunks.push(st.cmd, st.note));
    (b.setup || []).forEach((st) => chunks.push(st.cmd, st.note));
  });
  return { lesson: l, text: chunks.map(stripHtml).filter(Boolean).join(" ") };
});

let searchOpen = false;
let searchHits = [];
let searchSel = 0;

const overlay = document.createElement("div");
overlay.className = "search-overlay";
overlay.innerHTML = `
  <div class="search-box" role="dialog" aria-modal="true" aria-label="Search lessons">
    <input class="search-input" type="search" placeholder="Search lessons, concepts, commands…" autocomplete="off" spellcheck="false" />
    <div class="search-results"></div>
    <div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
  </div>`;
app.append(overlay);

const searchInput = overlay.querySelector(".search-input");
const searchResults = overlay.querySelector(".search-results");

function runSearch(q) {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  return SEARCH_INDEX.map(({ lesson, text }) => {
    const low = text.toLowerCase();
    if (!tokens.every((t) => low.includes(t))) return null;
    let score = 0;
    tokens.forEach((t) => {
      if (lesson.title.toLowerCase().includes(t)) score += 12;
      if (lesson.subtitle.toLowerCase().includes(t)) score += 4;
      score += 1;
    });
    const at = low.indexOf(tokens[0]);
    const snippet = text.slice(Math.max(0, at - 40), at + 90).trim();
    return { lesson, score, snippet };
  })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

function paintSearch() {
  if (!searchHits.length) {
    searchResults.innerHTML = `<div class="search-empty">No match. Try “preamble”, “CAM”, “queueing”, “tshark”.</div>`;
    return;
  }
  searchResults.innerHTML = searchHits
    .map(
      (h, i) =>
        `<a class="search-item${i === searchSel ? " sel" : ""}" href="#/l/${h.lesson.id}">
           <span class="si-n">${String(h.lesson.n).padStart(2, "0")}</span>
           <span class="si-body">
             <span class="si-title">${h.lesson.title}</span>
             <span class="si-snip">${h.snippet.replace(/</g, "&lt;")}</span>
           </span>
           <span class="si-part">${h.lesson.partMeta.num}</span>
         </a>`
    )
    .join("");
  searchResults.querySelectorAll(".search-item").forEach((el, i) => {
    el.addEventListener("mouseenter", () => {
      searchSel = i;
      searchResults.querySelectorAll(".search-item").forEach((x) => x.classList.remove("sel"));
      el.classList.add("sel");
    });
    el.addEventListener("click", closeSearch);
  });
}

function openSearch() {
  searchOpen = true;
  overlay.classList.add("open");
  searchInput.value = "";
  searchHits = [];
  searchSel = 0;
  paintSearch();
  setTimeout(() => searchInput.focus(), 30);
}

function closeSearch() {
  searchOpen = false;
  overlay.classList.remove("open");
}

searchInput.addEventListener("input", () => {
  searchHits = runSearch(searchInput.value);
  searchSel = 0;
  paintSearch();
});

overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeSearch();
});

document.addEventListener("keydown", (e) => {
  const meta = e.metaKey || e.ctrlKey;
  if (meta && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchOpen ? closeSearch() : openSearch();
    return;
  }
  if (!searchOpen) return;
  if (e.key === "Escape") { closeSearch(); return; }
  if (e.key === "ArrowDown") {
    e.preventDefault();
    searchSel = Math.min(searchSel + 1, Math.max(0, searchHits.length - 1));
    paintSearch();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    searchSel = Math.max(0, searchSel - 1);
    paintSearch();
  } else if (e.key === "Enter") {
    const hit = searchHits[searchSel];
    if (hit) { location.hash = `#/l/${hit.lesson.id}`; closeSearch(); }
  }
});

/* ---------------- home ---------------- */
function renderHome() {
  main.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";

  const hero = document.createElement("div");
  hero.className = "hero";
  hero.innerHTML = `
    <div class="eyebrow">From a hub to a terabit fabric</div>
    <h1>Everything a switch does,<br>and the wall it <em>cannot</em> cross.</h1>
    <p>Thirty-one steps from the voltage on a wire to a bufferless optical fabric.
       Each section exists because the one before it failed at something.
       The last ten are the edge — and the bench where you test it.</p>`;

  const spine = document.createElement("div");
  spine.className = "spine";

  parts.forEach((part, i) => {
    const item = document.createElement("div");
    item.className = "spine-item";
    const lesson = byId[firstOfPart[part.id]];
    const count = lessons.filter((l) => l.part === part.id).length;
    item.innerHTML = `
      <div class="spine-dot"></div>
      <a class="spine-card ${part.id === "edge" ? "edge" : ""}" href="#/l/${lesson.id}">
        <div class="spine-kicker">Part ${part.num} · ${count} lessons</div>
        <h3>${part.title}</h3>
        <p>${part.blurb}</p>
      </a>
      ${i < parts.length - 1 ? `<div class="spine-because">because ${parts[i + 1].because}</div>` : ""}`;
    spine.append(item);
  });

  const cta = document.createElement("div");
  cta.style.cssText = "margin-top:32px;display:flex;gap:12px;flex-wrap:wrap";
  cta.innerHTML = `
    <a class="nav-btn" style="flex:0 0 auto;padding:14px 24px" href="#/l/${lessons[0].id}">
      <span class="nb-dir">Start</span><span>${lessons[0].title} →</span>
    </a>
    <a class="nav-btn" style="flex:0 0 auto;padding:14px 24px" href="#/l/${byId.walls.id}">
      <span class="nb-dir">Jump to the edge</span><span>The three walls →</span>
    </a>`;

  wrap.append(hero, spine, cta);
  main.append(wrap);
  document.title = "Packet Cruise — from a hub to a terabit fabric";
}

/* ---------------- lesson ---------------- */
const resolve = (html) =>
  String(html ?? "").replace(/\{\{L:([\w-]+)\}\}/g, (_, id) =>
    byId[id] ? "lesson " + byId[id].n : "lesson ?"
  );

function blockNode(b) {
  switch (b.t) {
    case "lead": {
      const d = document.createElement("div");
      d.className = "prose";
      d.innerHTML = `<p class="lead">${resolve(b.html)}</p>`;
      return d;
    }
    case "p": {
      const d = document.createElement("div");
      d.className = "prose";
      d.innerHTML = `<p>${resolve(b.html)}</p>`;
      return d;
    }
    case "key": {
      const d = document.createElement("div");
      d.className = "keybox";
      d.innerHTML = `<span class="kb-label">${b.label || "Key idea"}</span><p>${resolve(b.html)}</p>`;
      return d;
    }
    case "note": {
      const d = document.createElement("div");
      d.className = "notebox";
      d.innerHTML = `<span class="nb-label">${b.label || "Note"}</span><p>${resolve(b.html)}</p>`;
      return d;
    }
    case "ul":
    case "ol": {
      const d = document.createElement("div");
      d.className = "prose";
      d.innerHTML = `<${b.t}>${b.items.map((i) => `<li>${resolve(i)}</li>`).join("")}</${b.t}>`;
      return d;
    }
    case "table": {
      const d = document.createElement("div");
      d.innerHTML = `<table class="dt"><thead><tr>${b.head
        .map((h) => `<th>${resolve(h)}</th>`)
        .join("")}</tr></thead><tbody>${b.rows
        .map((r) => `<tr>${r.map((c) => `<td>${resolve(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`;
      return d;
    }
    case "code": {
      const pre = document.createElement("pre");
      pre.className = "block-code";
      pre.textContent = b.text;
      return pre;
    }
    case "lab": {
      const box = document.createElement("div");
      box.className = "lab";
      if (!document.getElementById("lesson-lab")) box.id = "lesson-lab";
      const LC = { "L1": "#ffb648", "L1–L2": "#d9c26a", "L2": "#6cc2ff", "L2–L4": "#8fb8e8", "L3": "#3ce8a4", "L4": "#3ce8a4", "L7": "#b39dff", "design": "#ff7a8a" };
      const layerBadge = b.layer
        ? `<span class="lab-layer" style="color:${LC[b.layer] || "#94a3b8"};border-color:${(LC[b.layer] || "#94a3b8")}66">${b.layer}</span>`
        : "";

      const head = document.createElement("div");
      head.className = "lab-head";
      head.innerHTML =
        `<span class="lab-tag">LAB</span>` + layerBadge +
        `<span class="lab-title">${b.title}</span>` +
        (b.need ? `<span class="lab-need">${b.need}</span>` : "") +
        `<a class="lab-setup-link" href="#/setup">setup guide →</a>`;
      box.append(head);

      const cmdRow = (st) => {
        const row = document.createElement("div");
        row.className = "lab-cmd-row";
        const code = document.createElement("code");
        code.className = "lab-cmd";
        code.textContent = st.cmd;
        const btn = document.createElement("button");
        btn.className = "copy-btn";
        btn.textContent = "copy";
        btn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(st.cmd);
            btn.textContent = "copied";
          } catch {
            btn.textContent = "select";
          }
          setTimeout(() => (btn.textContent = "copy"), 1300);
        });
        row.append(code, btn);
        return row;
      };

      if (b.setup && b.setup.length) {
        const sec = document.createElement("div");
        sec.className = "lab-setup";
        const h = document.createElement("div");
        h.className = "lab-setup-head";
        h.textContent = b.setupTitle || "Before you start";
        sec.append(h);
        b.setup.forEach((st) => {
          const line = document.createElement("div");
          line.className = "lab-setup-item";
          line.append(cmdRow(st));
          if (st.note) {
            const n = document.createElement("div");
            n.className = "lab-note";
            n.innerHTML = resolve(st.note);
            line.append(n);
          }
          sec.append(line);
        });
        if (b.setupNote) {
          const sn = document.createElement("div");
          sn.className = "lab-setup-note";
          sn.innerHTML = resolve(b.setupNote);
          sec.append(sn);
        }
        box.append(sec);
      }

      const ol = document.createElement("ol");
      ol.className = "lab-steps";
      b.steps.forEach((st) => {
        const li = document.createElement("li");
        li.append(cmdRow(st));
        if (st.note) {
          const n = document.createElement("div");
          n.className = "lab-note";
          n.innerHTML = resolve(st.note);
          li.append(n);
        }
        ol.append(li);
      });
      box.append(ol);

      if (b.out) {
        const pre = document.createElement("pre");
        pre.className = "lab-out";
        pre.textContent = b.out;
        box.append(pre);
      }
      if (b.warn) {
        const w = document.createElement("div");
        w.className = "lab-warn";
        w.innerHTML = "<b>Note.</b> " + resolve(b.warn);
        box.append(w);
      }
      return box;
    }
    case "labindex": {
      const box = document.createElement("div");
      const LC = { "L1": "#ffb648", "L1–L2": "#d9c26a", "L2": "#6cc2ff", "L2–L4": "#8fb8e8", "L3": "#3ce8a4", "L7": "#b39dff", "design": "#ff7a8a" };
      const rows = lessons.flatMap((l) =>
        l.blocks.filter((b) => b.t === "lab").map((lab) => ({ l, lab, layer: lab.layer || "—" }))
      );
      const layers = ["all", ...new Set(rows.map((r) => r.layer))];

      const bar = document.createElement("div");
      bar.className = "ctl-row";
      const table = document.createElement("div");

      const paint = (active) => {
        table.innerHTML =
          `<table class="dt"><thead><tr><th>Lesson</th><th>Lab</th><th>Layer</th><th>Needs</th></tr></thead><tbody>` +
          rows
            .filter((r) => active === "all" || r.layer === active)
            .map((r) => {
              const c = LC[r.layer] || "#94a3b8";
              return `<tr><td><a href="#/l/${r.l.id}">${r.l.n}. ${r.l.title}</a></td><td>${r.lab.title}</td>` +
                `<td><span style="color:${c};font-family:var(--mono);font-size:10px">${r.layer}</span></td>` +
                `<td>${r.lab.need || ""}</td></tr>`;
            })
            .join("") +
          `</tbody></table>`;
      };

      layers.forEach((ly) => {
        const b = document.createElement("button");
        b.className = "ctl" + (ly === "all" ? " on" : "");
        b.textContent = ly === "all" ? `All ${rows.length}` : `${ly} (${rows.filter((r) => r.layer === ly).length})`;
        b.addEventListener("click", () => {
          bar.querySelectorAll(".ctl").forEach((x) => x.classList.remove("on"));
          b.classList.add("on");
          paint(ly);
        });
        bar.append(b);
      });

      paint("all");
      box.append(bar, table);
      return box;
    }
    case "from": {
      const d = document.createElement("div");
      d.className = "flow-bar";
      d.innerHTML =
        `<div class="flow-cell"><span class="flow-k">previously</span><span class="flow-v">${resolve(b.prev)}</span></div>` +
        `<div class="flow-arrow">→</div>` +
        `<div class="flow-cell"><span class="flow-k">now</span><span class="flow-v now">${resolve(b.now)}</span></div>`;
      return d;
    }
    case "fig": {
      const fig = document.createElement("figure");
      const body = document.createElement("div");
      body.className = "fig-body";
      const w = WIDGETS[b.kind];
      body.append(w ? w(b) : document.createTextNode("missing widget: " + b.kind));
      const cap = document.createElement("figcaption");
      cap.innerHTML = resolve(b.caption || "");
      fig.append(body, cap);
      return fig;
    }
    default:
      return document.createTextNode("");
  }
}

function renderBlocks(container, blocks) {
  for (const b of blocks) container.append(blockNode(b));
}

function renderDoc({ crumb, title, subtitle, blocks }) {
  main.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  const head = document.createElement("div");
  head.className = "lesson-head";
  head.innerHTML = `<div class="crumb">${crumb}</div><h1>${title}</h1><p class="lesson-sub">${resolve(subtitle)}</p>`;
  wrap.append(head);
  renderBlocks(wrap, blocks);
  main.append(wrap);
  document.title = `${title} · Packet Cruise`;
  window.scrollTo(0, 0);
}

function renderLesson(lesson) {
  main.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "wrap";

  const head = document.createElement("div");
  head.className = "lesson-head";
  head.innerHTML = `
    <div class="crumb">
      <span>Part ${lesson.partMeta.num}</span><span>·</span>
      <span>${lesson.partMeta.title}</span><span>·</span>
      <b>Lesson ${lesson.n} of ${lesson.total}</b>
    </div>
    <h1>${lesson.title}</h1>
    <p class="lesson-sub">${resolve(lesson.subtitle)}</p>`;

  wrap.append(head);

  const labBlock = lesson.blocks.find((b) => b.t === "lab");
  if (labBlock) {
    const chip = document.createElement("button");
    chip.className = "lab-chip";
    chip.innerHTML =
      `<span class="lab-chip-tag">LAB</span>` +
      (labBlock.layer ? `<span class="lab-chip-layer">${labBlock.layer}</span>` : "") +
      `<span class="lab-chip-title">${labBlock.title}</span>` +
      `<span class="lab-chip-go">what you'll do →</span>`;
    chip.addEventListener("click", () => {
      const t = document.getElementById("lesson-lab");
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    wrap.append(chip);
  }

  renderBlocks(wrap, lesson.blocks);

  const doneBtn = document.createElement("button");
  doneBtn.className = "done-btn";
  doneBtn.setAttribute("data-done", done.has(lesson.id) ? "1" : "0");
  doneBtn.textContent = done.has(lesson.id) ? "✓ Marked complete" : "Mark this lesson complete";
  doneBtn.addEventListener("click", () => {
    if (done.has(lesson.id)) done.delete(lesson.id);
    else done.add(lesson.id);
    saveDone();
    doneBtn.setAttribute("data-done", done.has(lesson.id) ? "1" : "0");
    doneBtn.textContent = done.has(lesson.id) ? "✓ Marked complete" : "Mark this lesson complete";
    renderSidebar(lesson.id);
    renderProgress();
  });
  wrap.append(doneBtn);

  const nav = document.createElement("div");
  nav.className = "lesson-nav";
  const prev = lessons[lesson.index - 1];
  const next = lessons[lesson.index + 1];

  const prevEl = document.createElement(prev ? "a" : "div");
  prevEl.className = "nav-btn prev" + (prev ? "" : " disabled");
  if (prev) prevEl.href = `#/l/${prev.id}`;
  prevEl.innerHTML = `<span class="nb-dir">← Previous</span><span>${prev ? prev.title : "Start of course"}</span>`;

  const nextEl = document.createElement(next ? "a" : "div");
  nextEl.className = "nav-btn next" + (next ? "" : " disabled");
  if (next) nextEl.href = `#/l/${next.id}`;
  nextEl.innerHTML = `<span class="nb-dir">Next →</span><span>${next ? next.title : "End of course"}</span>`;
  if (next) {
    nextEl.addEventListener("click", () => {
      done.add(lesson.id);
      saveDone();
      renderProgress();
      renderSidebar(next.id);
    });
  }

  nav.append(prevEl, nextEl);
  wrap.append(nav);

  main.append(wrap);
  document.title = `${lesson.title} · Packet Cruise`;
}

/* ---------------- router ---------------- */
function route() {
  const hash = location.hash.replace(/^#/, "") || "/";
  if (hash === "/setup") {
    renderDoc(SETUP_DOC);
    renderSidebar(null);
    renderProgress();
    closeNav();
    window.scrollTo(0, 0);
    return;
  }
  const m = hash.match(/^\/l\/([\w-]+)$/);
  if (m && byId[m[1]]) {
    const lesson = byId[m[1]];
    renderLesson(lesson);
    renderSidebar(lesson.id);
  } else {
    renderHome();
    renderSidebar(null);
  }
  renderProgress();
  closeNav();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
