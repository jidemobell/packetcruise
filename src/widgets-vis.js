// Visual diagrams for Parts I–IV. Physics, lookups and translation made visible.
import { el } from "./dom.js";

const SVGNS = "http://www.w3.org/2000/svg";

function svg(w, h) {
  const s = document.createElementNS(SVGNS, "svg");
  s.setAttribute("viewBox", `0 0 ${w} ${h}`);
  s.setAttribute("width", "100%");
  s.style.display = "block";
  s.style.maxWidth = "100%";
  s.style.height = "auto";
  return s;
}

function mk(tag, attrs = {}) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

const frame = (W, H) =>
  mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#0a0e15", stroke: "#1a2434" });

const txt = (x, y, s, opts = {}) => {
  const t = mk("text", {
    x, y,
    fill: opts.fill || "#94a3b8",
    "font-size": opts.size || 10,
    "text-anchor": opts.anchor || "start",
    "letter-spacing": opts.ls || 0,
    "font-weight": opts.weight || 400,
  });
  t.textContent = s;
  return t;
};

/* ================================================================== */
/* 1. NRZ vs PAM4 — one symbol, how many bits?                        */
/* ================================================================== */
export function waveform() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bNrz = el("button", { class: "ctl on" }, "NRZ · 1 bit / symbol");
  const bPam = el("button", { class: "ctl" }, "PAM4 · 2 bits / symbol");
  const bNew = el("button", { class: "ctl" }, "New pattern");
  bar.append(bNrz, bPam, bNew);

  const host = el("div");
  let mode = "nrz";
  let bits = [1, 0, 1, 1, 0, 0, 1, 0];
  let syms = [3, 1, 2, 0, 1, 3, 0, 2];

  const GRAY = ["00", "01", "11", "10"]; // level 0..3

  function draw() {
    host.innerHTML = "";
    const W = 700, H = 268, x0 = 64, x1 = W - 26, yTop = 46, yBot = 188;
    const s = svg(W, H);
    s.append(frame(W, H));

    const n = 8;
    const sw = (x1 - x0) / n;
    const colour = mode === "nrz" ? "#3ce8a4" : "#6cc2ff";

    // levels: index 0 = lowest voltage
    const levels =
      mode === "nrz"
        ? [yBot, yTop]
        : [0, 1, 2, 3].map((i) => yBot - (i * (yBot - yTop)) / 3);

    // slot grid
    for (let i = 0; i <= n; i++) {
      s.append(mk("line", {
        x1: x0 + i * sw, y1: yTop - 8, x2: x0 + i * sw, y2: yBot + 10,
        stroke: "#1b2536", "stroke-width": 1,
      }));
    }

    // axes
    s.append(mk("line", { x1: x0 - 10, y1: yBot + 10, x2: x1 + 6, y2: yBot + 10, stroke: "#2b3a52" }));
    s.append(txt(x1, yBot + 46, "time →", { anchor: "end", fill: "#5d6b80", size: 9 }));
    s.append(mk("line", { x1: x0 - 10, y1: yTop - 12, x2: x0 - 10, y2: yBot + 10, stroke: "#2b3a52" }));
    const vlabel = txt(18, 118, "voltage", { fill: "#3d4a5e", size: 9 });
    vlabel.setAttribute("transform", "rotate(-90 18 118)");
    vlabel.setAttribute("text-anchor", "middle");
    s.append(vlabel);
    s.append(mk("path", { d: `M${x0 - 15},${yTop - 12} L${x0 - 10},${yTop - 19} L${x0 - 5},${yTop - 12}`, fill: "none", stroke: "#2b3a52", "stroke-width": 1.2 }));

    // level labels
    levels.forEach((y, i) => {
      s.append(mk("line", { x1: x0 - 16, y1: y, x2: x0 - 10, y2: y, stroke: "#2b3a52" }));
      const label = mode === "nrz" ? String(i) : GRAY[i];
      s.append(txt(x0 - 22, y + 3, label, { anchor: "end", fill: "#5d6b80", size: 9 }));
    });

    // waveform
    let d = "";
    const values = mode === "nrz" ? bits : syms;
    values.forEach((v, i) => {
      const xa = x0 + i * sw, xb = xa + sw, y = levels[v];
      if (i === 0) d += `M${xa},${y}`;
      else d += `L${xa},${y}`;
      d += `L${xb},${y}`;
    });
    s.append(mk("path", { d, fill: "none", stroke: colour, "stroke-width": 2.5, "stroke-linejoin": "round" }));

    // sample points + bit labels
    values.forEach((v, i) => {
      const cx = x0 + i * sw + sw / 2, y = levels[v];
      s.append(mk("circle", { cx, cy: y, r: 4, fill: "#0a0e15", stroke: colour, "stroke-width": 2 }));
      s.append(mk("line", { x1: cx, y1: y, x2: cx, y2: yBot + 10, stroke: colour, "stroke-dasharray": "2 4", opacity: 0.35 }));
      const label = mode === "nrz" ? String(v) : GRAY[v];
      s.append(txt(cx, yBot + 30, label, { anchor: "middle", fill: colour, size: mode === "nrz" ? 11 : 10 }));
    });

    // header
    s.append(txt(x0 - 54, 26, mode === "nrz" ? "NRZ · two levels" : "PAM4 · four levels", {
      fill: "#e7eef7", size: 12, ls: 1,
    }));
    const rate = mode === "nrz" ? "50 Gb/s" : "100 Gb/s";
    s.append(txt(x1, 26, `at 50 Gbaud → ${rate}`, { anchor: "end", fill: "#ffb648", size: 11 }));

    // footer maths
    s.append(txt(x0 - 54, 250, `8 symbols carry ${mode === "nrz" ? 8 : 16} bits — the same time on the wire, ${mode === "nrz" ? "half" : "twice"} the data.`, {
      fill: "#5d6b80", size: 10,
    }));

    host.append(s);
  }

  bNrz.addEventListener("click", () => {
    mode = "nrz";
    bNrz.classList.add("on");
    bPam.classList.remove("on");
    draw();
  });
  bPam.addEventListener("click", () => {
    mode = "pam4";
    bPam.classList.add("on");
    bNrz.classList.remove("on");
    draw();
  });
  bNew.addEventListener("click", () => {
    bits = Array.from({ length: 8 }, () => Math.round(Math.random()));
    syms = Array.from({ length: 8 }, () => Math.floor(Math.random() * 4));
    draw();
  });

  wrap.append(bar, host);
  draw();
  return wrap;
}

/* ================================================================== */
/* 2. Duplex: hub shares one path, switch gives two                    */
/* ================================================================== */
export function duplex() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bHub = el("button", { class: "ctl" }, "Hub · shared path");
  const bSw = el("button", { class: "ctl on" }, "Switch · separate paths");
  bar.append(bHub, bSw);

  const host = el("div");
  let mode = "switch";

  function draw() {
    host.innerHTML = "";
    const W = 700, H = 210;
    const s = svg(W, H);
    s.append(frame(W, H));

    const pairY = [86, 132];
    const hub = mode === "hub";

    // stations
    s.append(mk("rect", { x: 30, y: 70, width: 96, height: 78, rx: 8, fill: "#131b29", stroke: "#2b3a52" }));
    s.append(txt(78, 104, "STATION", { anchor: "middle", fill: "#9fb0c6", size: 10 }));
    s.append(txt(78, 120, "RJ45", { anchor: "middle", fill: "#5d6b80", size: 9 }));
    s.append(mk("rect", { x: 574, y: 70, width: 96, height: 78, rx: 8, fill: "#131b29", stroke: "#2b3a52" }));
    s.append(txt(622, 104, hub ? "HUB" : "SWITCH", { anchor: "middle", fill: "#9fb0c6", size: 10 }));
    s.append(txt(622, 120, "ports", { anchor: "middle", fill: "#5d6b80", size: 9 }));

    if (hub) {
      // one shared path, both directions
      s.append(mk("line", { x1: 126, y1: 109, x2: 574, y2: 109, stroke: "#ff7a8a", "stroke-width": 2 }));
      s.append(txt(350, 96, "one shared electrical path", { anchor: "middle", fill: "#ff7a8a", size: 10 }));
      s.append(txt(350, 132, "TX and RX contend — collision possible", { anchor: "middle", fill: "#ff7a8a", size: 10 }));
      s.append(mk("path", { d: "M300,44 L340,68 M340,44 L300,68", stroke: "#ff7a8a", "stroke-width": 2.5 }));
      s.append(txt(350, 40, "half duplex · one direction at a time", { anchor: "start", fill: "#ff7a8a", size: 10 }));
    } else {
      const lines = [
        { y: pairY[0], dir: "→", label: "TX · pairs 1–2", colour: "#3ce8a4" },
        { y: pairY[1], dir: "←", label: "RX · pairs 3–6", colour: "#6cc2ff" },
      ];
      lines.forEach((l) => {
        s.append(mk("line", { x1: 126, y1: l.y, x2: 574, y2: l.y, stroke: l.colour, "stroke-width": 2 }));
        const mid = l.dir === "→" ? 340 : 360;
        s.append(mk("path", {
          d: l.dir === "→" ? `M${mid},${l.y - 6} L${mid + 12},${l.y} L${mid},${l.y + 6}` : `M${mid},${l.y - 6} L${mid - 12},${l.y} L${mid},${l.y + 6}`,
          fill: "none", stroke: l.colour, "stroke-width": 2,
        }));
        s.append(txt(350, l.y - 11, l.label, { anchor: "middle", fill: l.colour, size: 9 }));
      });
      s.append(txt(350, 40, "full duplex · both directions simultaneously", { anchor: "middle", fill: "#3ce8a4", size: 10 }));
      s.append(txt(350, 184, "the switch terminates the shared path: one dedicated pair each way", { anchor: "middle", fill: "#5d6b80", size: 9.5 }));
    }

    host.append(s);
  }

  bHub.addEventListener("click", () => {
    mode = "hub";
    bHub.classList.add("on");
    bSw.classList.remove("on");
    draw();
  });
  bSw.addEventListener("click", () => {
    mode = "switch";
    bSw.classList.add("on");
    bHub.classList.remove("on");
    draw();
  });

  wrap.append(bar, host);
  draw();
  return wrap;
}

/* ================================================================== */
/* 3. CAM vs RAM lookup                                                */
/* ================================================================== */
const CAM_ROWS = [
  ["AA:AA:00:01", "1"],
  ["BB:BB:00:02", "2"],
  ["CC:CC:00:03", "3"],
  ["DD:DD:00:04", "4"],
  ["EE:EE:00:05", "5"],
  ["FF:FF:00:06", "6"],
];

export function camLookup() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const runBtn = el("button", { class: "ctl on" }, "Look up a MAC");
  const readout = el("div");
  readout.style.cssText = "font-family:var(--mono);font-size:11.5px;color:var(--text-dim);margin-top:12px;line-height:1.7;min-height:42px";
  bar.append(runBtn);

  const grid = el("div");
  grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:14px";

  function panel(title, sub, colour) {
    const box = el("div");
    const h = el("div");
    h.style.cssText = `font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:${colour};margin-bottom:3px`;
    h.textContent = title;
    const p = el("div");
    p.style.cssText = "font-size:11px;color:var(--text-faint);margin-bottom:8px;min-height:30px;line-height:1.4";
    p.textContent = sub;
    const rows = el("div");
    rows.style.cssText = "display:flex;flex-direction:column;gap:4px";
    box.append(h, p, rows);
    return { box, rows };
  }

  const ram = panel("RAM · address → data", "You know the index. One cell per cycle.", "#6cc2ff");
  const cam = panel("CAM · data → match", "Every entry compares at once, in silicon.", "#3ce8a4");

  // RAM: index rows (address in binary, data = MAC)
  CAM_ROWS.forEach(([mac], i) => {
    const r = el("div");
    r.className = "lookup-row";
    r.innerHTML = `<span class="lk-idx">${i.toString(2).padStart(3, "0")}</span><span class="lk-val">0x${i}</span><span class="lk-out">?</span>`;
    ram.rows.append(r);
  });

  CAM_ROWS.forEach(([mac, port]) => {
    const r = el("div");
    r.className = "lookup-row";
    r.innerHTML = `<span class="lk-idx">key</span><span class="lk-val">${mac}</span><span class="lk-out">→ ${port}</span>`;
    cam.rows.append(r);
  });

  async function run() {
    const target = Math.floor(Math.random() * CAM_ROWS.length);
    const mac = CAM_ROWS[target][0];
    readout.textContent = `looking up ${mac} …`;

    const ramRows = [...ram.rows.children];
    const camRows = [...cam.rows.children];
    [...ramRows, ...camRows].forEach((r) => r.classList.remove("on", "hit", "miss"));
    [...ramRows].forEach((r) => (r.querySelector(".lk-out").textContent = "?"));

    // RAM: sequential scan
    let cycles = 0;
    for (let i = 0; i < ramRows.length; i++) {
      ramRows[i].classList.add("on");
      ramRows[i].querySelector(".lk-out").textContent = i === target ? "match" : "≠";
      cycles++;
      await new Promise((r) => setTimeout(r, 130));
      if (i === target) break;
    }
    ramRows[target].classList.add("hit");

    // CAM: all in parallel, one cycle
    camRows.forEach((r) => r.classList.add("on"));
    camRows[target].classList.add("hit");
    await new Promise((r) => setTimeout(r, 120));
    camRows.forEach((r) => r.classList.remove("on"));

    readout.innerHTML =
      `RAM needed <b style="color:var(--sky)">${cycles} cycles</b> (it scanned until it found the key). ` +
      `CAM needed <b style="color:var(--sig)">1 cycle</b> — every entry compared in parallel. ` +
      `<br>That is why a 48-port switch can decide 2.38 billion times a second without a CPU.`;
  }

  runBtn.addEventListener("click", run);
  wrap.append(bar, grid, readout);
  grid.append(ram.box, cam.box);
  run();
  return wrap;
}

/* ================================================================== */
/* 4. VLAN tag insertion                                               */
/* ================================================================== */
export function vlanTag() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bAcc = el("button", { class: "ctl on" }, "Access port · untagged");
  const bTr = el("button", { class: "ctl" }, "Trunk port · tagged");
  bar.append(bAcc, bTr);
  const host = el("div");

  function draw(tagged) {
    host.innerHTML = "";
    const W = 700, H = tagged ? 230 : 190;
    const s = svg(W, H);
    s.append(frame(W, H));

    const segs = tagged
      ? [
          ["Preamble", 7, "#ff7a8a"],
          ["SFD", 1, "#ff9d7a"],
          ["Dst MAC", 6, "#6cc2ff"],
          ["Src MAC", 6, "#3ce8a4"],
          ["TPID", 2, "#b39dff"],
          ["PCP", 3, "#b39dff"],
          ["DEI", 1, "#c8b8ff"],
          ["VID", 12, "#8f7bff"],
          ["Type", 2, "#b39dff"],
          ["Payload", 46, "#94a3b8"],
          ["FCS", 4, "#ffb648"],
        ]
      : [
          ["Preamble", 7, "#ff7a8a"],
          ["SFD", 1, "#ff9d7a"],
          ["Dst MAC", 6, "#6cc2ff"],
          ["Src MAC", 6, "#3ce8a4"],
          ["Type", 2, "#b39dff"],
          ["Payload", 46, "#94a3b8"],
          ["FCS", 4, "#ffb648"],
        ];

    const total = segs.reduce((a, b) => a + b[1], 0);
    const x0 = 24, x1 = W - 24, usable = x1 - x0;
    let x = x0;

    segs.forEach(([name, bits, colour]) => {
      const w = Math.max(20, (bits / total) * usable);
      s.append(mk("rect", { x, y: 56, width: w - 2, height: 46, rx: 5, fill: colour + "22", stroke: colour + "88" }));
      s.append(txt(x + (w - 2) / 2, 76, name, { anchor: "middle", fill: colour, size: 9 }));
      s.append(txt(x + (w - 2) / 2, 92, bits + "B", { anchor: "middle", fill: "#5d6b80", size: 8 }));
      x += w;
    });

    if (tagged) {
      s.append(txt(x0, 26, "802.1Q tag inserted between source MAC and EtherType", { fill: "#e7eef7", size: 11 }));
      s.append(txt(x0, 132, "TPID 0x8100 marks the frame as tagged · PCP: 3-bit priority · DEI: 1 bit · VID: 12 bits = 4094 VLANs", {
        fill: "#5d6b80", size: 9.5,
      }));
      s.append(txt(x0, 154, "A trunk carries many VLANs on one link. The tag is the only thing telling them apart.", {
        fill: "#5d6b80", size: 9.5,
      }));
    } else {
      s.append(txt(x0, 26, "Untagged frame on an access port", { fill: "#e7eef7", size: 11 }));
      s.append(txt(x0, 130, "The port assigns the VLAN. The frame itself carries no hint of which one.", {
        fill: "#5d6b80", size: 9.5,
      }));
      s.append(txt(x0, 150, "Same frame leaving a trunk port would gain 4 bytes — and every downstream switch must understand them.", {
        fill: "#5d6b80", size: 9.5,
      }));
    }

    host.append(s);
  }

  bAcc.addEventListener("click", () => {
    bAcc.classList.add("on");
    bTr.classList.remove("on");
    draw(false);
  });
  bTr.addEventListener("click", () => {
    bTr.classList.add("on");
    bAcc.classList.remove("on");
    draw(true);
  });

  wrap.append(bar, host);
  draw(false);
  return wrap;
}

/* ================================================================== */
/* 5. Longest prefix match                                             */
/* ================================================================== */
const ROUTES = [
  { pfx: "0.0.0.0", len: 0, nh: "default · ISP" },
  { pfx: "10.0.0.0", len: 8, nh: "R1" },
  { pfx: "10.1.0.0", len: 16, nh: "R2" },
  { pfx: "10.1.2.0", len: 24, nh: "R3" },
  { pfx: "192.168.0.0", len: 16, nh: "R4" },
];
const DESTS = ["10.1.2.77", "10.1.9.4", "10.7.3.1", "192.168.5.9", "8.8.8.8"];

const ip2int = (ip) => ip.split(".").reduce((a, o) => ((a << 8) + Number(o)) >>> 0, 0);
const matches = (ip, pfx, len) => {
  if (len === 0) return true;
  const diff = (ip2int(ip) ^ ip2int(pfx)) >>> 0;
  return (diff >>> (32 - len)) === 0;
};

export function lpm() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const runBtn = el("button", { class: "ctl on" }, "Route a packet");
  bar.append(runBtn);

  const dest = el("div");
  dest.style.cssText = "font-family:var(--mono);font-size:12px;color:var(--text-dim);margin-bottom:10px";
  const table = el("div");
  const verdict = el("div", { class: "verdict" });
  verdict.style.marginTop = "12px";

  function draw(ip) {
    dest.innerHTML = `destination: <b style="color:var(--sky)">${ip || "203.0.113.10"}</b>`;
    const hits = ip ? ROUTES.filter((r) => matches(ip, r.pfx, r.len)) : [];
    const best = hits.reduce((a, r) => (!a || r.len > a.len ? r : a), null);

    table.innerHTML =
      `<table class="dt" style="margin-bottom:0"><thead><tr><th>prefix</th><th>len</th><th>next hop</th><th></th></tr></thead><tbody>` +
      ROUTES.map((r) => {
        const hit = hits.includes(r);
        const win = best === r;
        const bg = win ? "rgba(60,232,164,.12)" : hit ? "rgba(255,182,72,.08)" : "transparent";
        const tag = win ? '<span style="color:var(--sig)">← wins</span>' : hit ? '<span style="color:var(--amber)">matches</span>' : "";
        return `<tr style="background:${bg}"><td>${r.pfx}/${r.len}</td><td>${r.len}</td><td>${r.nh}</td><td>${tag}</td></tr>`;
      }).join("") +
      `</tbody></table>`;

    if (!ip) {
      verdict.className = "verdict warn";
      verdict.innerHTML = "Press <b>Route a packet</b>. Several prefixes will match — the router must pick one.";
    } else if (best) {
      verdict.className = "verdict pass";
      verdict.innerHTML = `<b>${hits.length} prefix(es) matched.</b> The winner is the <b>longest</b> one: ${best.pfx}/${best.len} → ${best.nh}. More specific always beats less specific, regardless of order in the table.`;
    }
  }

  runBtn.addEventListener("click", () => {
    const ip = DESTS[Math.floor(Math.random() * DESTS.length)];
    draw(ip);
  });

  wrap.append(bar, dest, table, verdict);
  draw(null);
  return wrap;
}

/* ================================================================== */
/* 6. DNS resolution path                                              */
/* ================================================================== */
export function dnsTree() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bCold = el("button", { class: "ctl on" }, "Cold lookup");
  const bHot = el("button", { class: "ctl" }, "Cached");
  bar.append(bCold, bHot);

  const list = el("div");
  list.style.cssText = "display:flex;flex-direction:column;gap:6px";

  const cold = [
    ["you", "ask for www.example.com", "0 ms", "#94a3b8"],
    ["recursive resolver", "cache miss — must walk the tree", "0 ms", "#6cc2ff"],
    ["root server", "“try the .com TLD”", "+12 ms", "#ffb648"],
    [".com TLD", "“try ns1.example.com”", "+18 ms", "#ffb648"],
    ["authoritative", "“A = 203.0.113.10, TTL 300”", "+24 ms", "#3ce8a4"],
    ["resolver → you", "answer, cached for 300 s", "+0 ms", "#3ce8a4"],
  ];
  const hot = [
    ["you", "ask for www.example.com", "0 ms", "#94a3b8"],
    ["recursive resolver", "cache HIT — answer already held", "+0.2 ms", "#3ce8a4"],
    ["resolver → you", "answer from cache, TTL still valid", "+0.2 ms", "#3ce8a4"],
  ];

  function draw(rows) {
    list.innerHTML = "";
    let total = 0;
    rows.forEach(([node, what, delta, colour], i) => {
      total += Number(String(delta).replace(/[^\d.]/g, "")) || 0;
      const r = el("div");
      r.style.cssText =
        "display:grid;grid-template-columns:170px 1fr 74px;gap:12px;align-items:center;" +
        "padding:9px 13px;border-radius:8px;border:1px solid var(--line-soft);background:var(--surface-3)";
      r.innerHTML =
        `<span style="font-family:var(--mono);font-size:11px;color:${colour}">${node}</span>` +
        `<span style="font-size:12.5px;color:var(--text-dim)">${what}</span>` +
        `<span style="font-family:var(--mono);font-size:11px;color:var(--text-faint);text-align:right">${delta}</span>`;
      list.append(r);
    });
    const sum = el("div");
    sum.style.cssText = "font-family:var(--mono);font-size:11.5px;color:var(--amber);margin-top:8px";
    sum.textContent = `total added latency before TCP even starts: ${total.toFixed(1)} ms`;
    list.append(sum);
  }

  bCold.addEventListener("click", () => {
    bCold.classList.add("on");
    bHot.classList.remove("on");
    draw(cold);
  });
  bHot.addEventListener("click", () => {
    bHot.classList.add("on");
    bCold.classList.remove("on");
    draw(hot);
  });

  wrap.append(bar, list);
  draw(cold);
  return wrap;
}

/* ================================================================== */
/* 7. NAT rewrite                                                      */
/* ================================================================== */
export function natRewrite() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bOut = el("button", { class: "ctl on" }, "Outbound request");
  const bIn = el("button", { class: "ctl" }, "Inbound reply");
  bar.append(bOut, bIn);
  const host = el("div");

  const field = (k, v, colour) =>
    `<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid var(--line-soft)">
       <span style="font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-faint)">${k}</span>
       <span style="font-family:var(--mono);font-size:12px;color:${colour}">${v}</span>
     </div>`;

  function draw(outbound) {
    const insideSrc = "192.168.1.10:52344";
    const publicAddr = "203.0.113.7:40001";
    const server = "93.184.216.34:80";

    host.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div style="padding:12px 14px;border-radius:9px;border:1px solid var(--line-soft);background:var(--surface-3)">
          <div style="font-family:var(--mono);font-size:10px;letter-spacing:.1em;color:var(--sky);margin-bottom:6px">INSIDE</div>
          ${field("src", outbound ? insideSrc : publicAddr, outbound ? "#3ce8a4" : "#ffb648")}
          ${field("dst", outbound ? server : insideSrc, "#94a3b8")}
        </div>
        <div style="padding:12px 14px;border-radius:9px;border:1px solid var(--line-soft);background:var(--surface-3)">
          <div style="font-family:var(--mono);font-size:10px;letter-spacing:.1em;color:var(--amber);margin-bottom:6px">OUTSIDE</div>
          ${field("src", outbound ? publicAddr : server, "#ffb648")}
          ${field("dst", outbound ? server : publicAddr, "#94a3b8")}
        </div>
      </div>
      <div style="font-family:var(--mono);font-size:11px;color:var(--text-faint);margin-top:12px">
        translation table: <span style="color:var(--sig)">${insideSrc}</span> ⇄ <span style="color:var(--amber)">${publicAddr}</span>
      </div>
      <div style="font-size:12.5px;color:var(--text-dim);margin-top:10px;line-height:1.55">
        ${
          outbound
            ? "NAT rewrites the <b>source</b> and records the mapping. Thousands of private hosts can share one public address, distinguished only by port."
            : "The reply arrives with no idea which host it is for. NAT <b>looks up the port</b> in the translation table and rewrites the destination back."
        }
      </div>`;

    host.querySelectorAll("div[style*='grid-template-columns'] > div").forEach(() => {});
  }

  bOut.addEventListener("click", () => {
    bOut.classList.add("on");
    bIn.classList.remove("on");
    draw(true);
  });
  bIn.addEventListener("click", () => {
    bIn.classList.add("on");
    bOut.classList.remove("on");
    draw(false);
  });

  wrap.append(bar, host);
  draw(true);
  return wrap;
}

/* ================================================================== */
/* 8. What a module actually does: voltage → light → voltage           */
/* ================================================================== */
export function lightpath() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bCu = el("button", { class: "ctl" }, "DAC · copper");
  const bFi = el("button", { class: "ctl on" }, "SFP · fibre");
  bar.append(bCu, bFi);
  const host = el("div");
  let mode = "fibre";

  function draw() {
    host.innerHTML = "";
    const W = 700, H = 262;
    const s = svg(W, H);
    s.append(frame(W, H));

    const CY = 104;
    const box = (x, y, w, h, label, sub, colour) => {
      s.append(mk("rect", { x, y, width: w, height: h, rx: 7, fill: "#131b29", stroke: colour }));
      s.append(txt(x + w / 2, y + h / 2 - 2, label, { anchor: "middle", fill: colour, size: 10 }));
      if (sub) s.append(txt(x + w / 2, y + h / 2 + 13, sub, { anchor: "middle", fill: "#5d6b80", size: 8 }));
    };

    box(22, CY - 34, 104, 68, "SWITCH", "ASIC · SerDes", "#6cc2ff");
    box(574, CY - 34, 104, 68, "FAR END", "ASIC · SerDes", "#6cc2ff");
    s.append(txt(74, CY + 46, "voltage · PAM4", { anchor: "middle", fill: "#3d4a5e", size: 9 }));
    s.append(txt(626, CY + 46, "voltage · PAM4", { anchor: "middle", fill: "#3d4a5e", size: 9 }));

    const arrow = (x1, x2, y, colour) => {
      s.append(mk("line", { x1, y1: y, x2, y2: y, stroke: colour, "stroke-width": 2 }));
      const d = x2 > x1 ? 1 : -1;
      s.append(mk("path", { d: `M${x2 - d * 8},${y - 5} L${x2},${y} L${x2 - d * 8},${y + 5}`, fill: "none", stroke: colour, "stroke-width": 2 }));
    };

    if (mode === "fibre") {
      box(158, CY - 26, 62, 52, "E/O", "laser", "#ffb648");
      box(478, CY - 26, 62, 52, "O/E", "photodiode", "#ffb648");
      arrow(126, 158, CY, "#3ce8a4");
      arrow(220, 478, CY, "#ffb648");
      arrow(540, 574, CY, "#3ce8a4");
      s.append(txt(300, CY - 14, "light · one strand", { fill: "#ffb648", size: 9 }));
      s.append(txt(300, CY + 20, "λ1  λ2  λ3  on the same fibre (WDM)", { fill: "#8a6a3a", size: 8.5 }));
      s.append(txt(350, 44, "the data is voltage; the module translates it to light and back", { anchor: "middle", fill: "#e7eef7", size: 11 }));
    } else {
      arrow(126, 574, CY, "#3ce8a4");
      s.append(txt(350, CY - 14, "copper pair — voltage all the way, no conversion", { anchor: "middle", fill: "#3ce8a4", size: 9 }));
      s.append(txt(350, 44, "DAC: a fixed cable with SFP-style ends, no optics inside", { anchor: "middle", fill: "#e7eef7", size: 11 }));
    }

    const stats =
      mode === "fibre"
        ? [["reach", "100 m – 10 km"], ["conversion", "10–20 pJ/bit"], ["propagation", "4.9 ns/m"]]
        : [["reach", "1–3 m"], ["conversion", "none"], ["propagation", "~5 ns/m"]];
    stats.forEach(([k, v], i) => {
      const x = 92 + i * 210;
      s.append(txt(x, 202, k, { fill: "#5d6b80", size: 9, ls: 1 }));
      s.append(txt(x, 222, v, { fill: i === 1 && mode === "fibre" ? "#ffb648" : "#3ce8a4", size: 12 }));
    });

    s.append(txt(92, 248, mode === "fibre" ? "fibre is farther, not faster — the win is loss, immunity and WDM" : "copper wins on cost and power until distance forces a conversion", {
      fill: "#5d6b80", size: 9.5,
    }));

    host.append(s);
  }

  bCu.addEventListener("click", () => {
    mode = "copper";
    bCu.classList.add("on");
    bFi.classList.remove("on");
    draw();
  });
  bFi.addEventListener("click", () => {
    mode = "fibre";
    bFi.classList.add("on");
    bCu.classList.remove("on");
    draw();
  });

  wrap.append(bar, host);
  draw();
  return wrap;
}

/* ================================================================== */
/* 9. The preamble on a log time scale                                 */
/* ================================================================== */
const PRE_ITEMS = [
  { t: 160e-12, label: "preamble @ 400G/lane", colour: "#ffb648", row: 0, lane: 400 },
  { t: 320e-12, label: "preamble @ 200G/lane", colour: "#ffb648", row: 1, lane: 200 },
  { t: 640e-12, label: "preamble @ 100G/lane", colour: "#ffb648", row: 2, lane: 100 },
  { t: 1e-9, label: "SOA gate switches", colour: "#ff7a8a", row: 0 },
  { t: 20e-9, label: "FEC block", colour: "#6cc2ff", row: 1 },
  { t: 40e-9, label: "burst settling (assumed)", colour: "#b39dff", row: 2 },
  { t: 100e-9, label: "one slot", colour: "#3ce8a4", row: 0 },
  { t: 1e-6, label: "MEMS switch", colour: "#ff7a8a", row: 1 },
];

export function preambleScale() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const readout = el("div", { class: "verdict warn" });
  let lane = 200;

  [100, 200, 400].forEach((r) => {
    const b = el("button", { class: "ctl" + (r === lane ? " on" : "") }, `${r}G / lane`);
    b.addEventListener("click", () => {
      lane = r;
      bar.querySelectorAll(".ctl").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      draw();
    });
    bar.append(b);
  });

  const host = el("div");

  function draw() {
    host.innerHTML = "";
    const W = 700, H = 300;
    const x0 = 54, x1 = W - 24, axisY = 214;
    const T0 = 1e-11, T1 = 1e-4;
    const X = (t) => x0 + (Math.log10(t / T0) / Math.log10(T1 / T0)) * (x1 - x0);
    const s = svg(W, H);
    s.append(frame(W, H));

    s.append(txt(x0, 30, "TIME SCALE (logarithmic) — why the schedule must come first", { fill: "#e7eef7", size: 11, ls: 0.6 }));

    const ticks = [
      [1e-11, "10 ps"], [1e-10, "100 ps"], [1e-9, "1 ns"], [1e-8, "10 ns"],
      [1e-7, "100 ns"], [1e-6, "1 µs"], [1e-5, "10 µs"], [1e-4, "100 µs"],
    ];
    ticks.forEach(([t, lab]) => {
      const x = X(t);
      s.append(mk("line", { x1: x, y1: axisY, x2: x, y2: axisY + 6, stroke: "#2b3a52" }));
      s.append(mk("line", { x1: x, y1: 56, x2: x, y2: axisY, stroke: "#141d2b" }));
      s.append(txt(x, axisY + 20, lab, { anchor: "middle", fill: "#5d6b80", size: 9 }));
    });

    const rowY = [70, 108, 146];
    PRE_ITEMS.forEach((it) => {
      const x = X(it.t);
      const dim = it.lane && it.lane !== lane;
      const op = dim ? 0.22 : 1;
      const y = rowY[it.row];
      s.append(mk("line", { x1: x, y1: y + 6, x2: x, y2: axisY, stroke: it.colour, opacity: op * 0.45, "stroke-width": 1 }));
      s.append(mk("circle", { cx: x, cy: y, r: 4, fill: it.colour, opacity: op }));
      const anchor = x > x1 - 150 ? "end" : "start";
      const dx = anchor === "end" ? -9 : 9;
      s.append(txt(x + dx, y + 3, it.label, { anchor, fill: it.colour, size: 9, opacity: op }));
    });

    const a = X(160e-12), b = X(1e-9);
    s.append(mk("rect", { x: a, y: 46, width: Math.max(2, b - a), height: axisY - 46, fill: "#ff7a8a", opacity: 0.06 }));

    host.append(s);

    const pre = lane === 400 ? 160 : lane === 200 ? 320 : 640;
    const ratio = Math.round(1000 / pre);
    readout.className = "verdict fail";
    readout.innerHTML =
      `At <b>${lane}G per lane</b> the preamble lasts <b>${pre} ps</b>. An SOA gate needs ~1 ns to switch. ` +
      `The preamble is <b>${ratio}× shorter</b> than the fastest switching element — so no data path can read it and then reconfigure. ` +
      `The path must already be set when the burst arrives. This is the physical reason <b>tell-and-go is forced</b>.`;
  }

  wrap.append(bar, host, readout);
  draw();
  return wrap;
}

/* ================================================================== */
/* 10. What each payload needs from the network                        */
/* ================================================================== */
export function qos() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const btn = el("button", { class: "ctl on" }, "Add load to the shared queue");
  const readout = el("div", { class: "verdict pass" });
  let loaded = false;

  btn.addEventListener("click", () => {
    loaded = !loaded;
    btn.classList.toggle("on", loaded);
    btn.textContent = loaded ? "Queue congested — remove load" : "Add load to the shared queue";
    draw();
  });

  const host = el("div");
  const T = 240;

  function draw() {
    host.innerHTML = "";
    const W = 700, H = 250, x0 = 96, x1 = W - 26;
    const X = (ms) => x0 + (ms / T) * (x1 - x0);
    const s = svg(W, H);
    s.append(frame(W, H));

    const lanes = [
      { y: 66, name: "VOICE", colour: "#3ce8a4", note: "deadline 150 ms" },
      { y: 116, name: "VIDEO", colour: "#6cc2ff", note: "deadline ~300 ms" },
      { y: 166, name: "BULK", colour: "#94a3b8", note: "no deadline" },
    ];

    for (let ms = 0; ms <= T; ms += 40) {
      s.append(mk("line", { x1: X(ms), y1: 48, x2: X(ms), y2: 190, stroke: "#141d2b" }));
      s.append(txt(X(ms), 208, ms + " ms", { anchor: "middle", fill: "#3d4a5e", size: 8 }));
    }

    lanes.forEach((l) => {
      s.append(txt(x0 - 12, l.y + 4, l.name, { anchor: "end", fill: l.colour, size: 9, ls: 1 }));
      s.append(txt(x0 - 12, l.y + 16, l.note, { anchor: "end", fill: "#3d4a5e", size: 7.5 }));
    });

    for (let ms = 10; ms < T - 10; ms += 20) {
      const late = loaded && ms === 50;
      const x = X(late ? ms + 165 : ms);
      s.append(mk("rect", { x, y: 54, width: 5, height: 22, rx: 2, fill: late ? "#ff7a8a" : "#3ce8a4" }));
      if (late) {
        s.append(mk("line", { x1: X(ms), y1: 60, x2: x, y2: 60, stroke: "#ff7a8a", "stroke-dasharray": "2 3", opacity: 0.6 }));
        s.append(txt(x + 8, 66, "late = lost", { fill: "#ff7a8a", size: 8.5 }));
      }
    }

    for (let ms = 10; ms < T - 10; ms += 33) {
      s.append(mk("rect", { x: X(ms), y: 108, width: 7, height: 18, rx: 2, fill: "#6cc2ff" }));
    }

    s.append(mk("rect", { x: X(4), y: 158, width: X(T) - X(4), height: 18, rx: 3, fill: "#94a3b8", opacity: loaded ? 0.55 : 0.85 }));
    if (loaded) s.append(txt(X(120), 152, "bulk expands to fill the buffer it is given", { fill: "#94a3b8", size: 8.5 }));

    s.append(txt(x0, 32, "three flows, one wire — and a very different definition of “too late”", { fill: "#e7eef7", size: 11 }));
    host.append(s);

    readout.className = "verdict " + (loaded ? "fail" : "pass");
    readout.innerHTML = loaded
      ? "<b>One voice packet missed its deadline.</b> A late voice packet is a <b>lost</b> packet — the codec has already moved on. Bulk data would simply have waited. Same wire, same buffer, opposite verdicts: this is why queues exist, and why buffer depth is a design choice with victims."
      : "Nominal. Voice is small and constant, video is bursty but tolerant, bulk will consume everything you give it. Give a shared queue too much memory and bulk fills it — voice then arrives late and is thrown away.";
  }

  wrap.append(bar, host, readout);
  draw();
  return wrap;
}

/* ================================================================== */
/* 11. Faster ports, fewer of them — why the estate widens             */
/* ================================================================== */
const RADIX = [
  ["400G", 128, 64],
  ["800G", 64, 32],
  ["1.6T", 32, 16],
];

export function radix() {
  const wrap = el("div");
  const note = el("div");
  note.style.cssText = "font-size:12.5px;color:var(--text-dim);margin-bottom:14px;line-height:1.55";
  note.innerHTML =
    "Same 51.2 Tb/s of silicon. Raise the port speed and the <b>port count falls</b> — so the same number of servers needs more switches, more optics and more tiers.";

  const rows = el("div");
  rows.style.cssText = "display:flex;flex-direction:column;gap:12px";

  RADIX.forEach(([name, ports, servers]) => {
    const asics = Math.ceil(512 / servers);
    const r = el("div");
    r.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:11px;margin-bottom:6px;gap:12px;flex-wrap:wrap">
        <span style="color:var(--text)">${name} ports</span>
        <span style="color:var(--amber)">${ports} ports · ${servers} servers at 2:1 · ${asics} ASICs for 512</span>
      </div>
      <div class="bar-track" style="height:22px">
        <div class="bar-fill" style="width:${(ports / 128) * 100}%;background:linear-gradient(90deg,#1d7a58,#3ce8a4)"></div>
      </div>`;
    rows.append(r);
  });

  const verdict = el("div", { class: "verdict warn" });
  verdict.style.marginTop = "16px";
  verdict.innerHTML =
    "Lane speed is a <b>reach and energy</b> win, not an estate win. Doubling the port rate halves the ports on the same die, so connecting the same endpoints needs <b>more boxes and more optics</b> — the estate widens, and the wire wall gets paid on every one of those links.";

  wrap.append(note, rows, verdict);
  return wrap;
}

/* ================================================================== */
/* 12. Collision domain vs broadcast domain                            */
/* ================================================================== */
function tweenTo(node, from, to, ms) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      node.setAttribute(
        "transform",
        `translate(${from[0] + (to[0] - from[0]) * e},${from[1] + (to[1] - from[1]) * e})`
      );
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

const DOM_HOSTS = [
  { x: 90, y: 52, name: "A" },
  { x: 350, y: 52, name: "B" },
  { x: 610, y: 52, name: "C" },
  { x: 90, y: 218, name: "D" },
  { x: 350, y: 218, name: "E" },
  { x: 610, y: 218, name: "F" },
];
const SW = { x: 250, y: 112, w: 200, h: 68 };

export function domains() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const host = el("div");
  const readout = el("div", { class: "verdict warn" });
  let mode = "collision";
  let running = false;

  const TABS = [
    ["collision", "Collision domains"],
    ["broadcast", "Broadcast domain"],
    ["vlan", "VLANs split it"],
  ];
  const btns = TABS.map(([id, label]) => {
    const b = el("button", { class: "ctl" + (id === mode ? " on" : "") }, label);
    b.addEventListener("click", () => {
      mode = id;
      btns.forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      draw();
      if (id === "broadcast" || id === "vlan") flood();
    });
    bar.append(b);
    return b;
  });

  const COLOURS = ["#3ce8a4", "#6cc2ff", "#ffb648", "#b39dff", "#ff7a8a", "#6ce3d8"];

  function draw() {
    host.innerHTML = "";
    const W = 700, H = 290;
    const s = svg(W, H);
    s.append(frame(W, H));
    const cx = SW.x + SW.w / 2, cy = SW.y + SW.h / 2;

    const vlanOf = (i) => (i < 3 ? 0 : 1);
    const VLAN_COLOUR = ["#6cc2ff", "#3ce8a4"];

    DOM_HOSTS.forEach((h, i) => {
      let stroke = "#243044";
      if (mode === "collision") stroke = COLOURS[i];
      if (mode === "vlan") stroke = VLAN_COLOUR[vlanOf(i)];

      const ex = h.x < cx ? SW.x : SW.x + SW.w;
      const ey = h.y < cy ? SW.y : SW.y + SW.h;
      s.append(mk("line", { x1: h.x, y1: h.y, x2: ex, y2: ey, stroke, "stroke-width": mode === "collision" ? 2.2 : 1.6, opacity: mode === "broadcast" ? 0.5 : 0.95 }));

      s.append(mk("circle", { cx: h.x, cy: h.y, r: 15, fill: "#182234", stroke: mode === "vlan" ? VLAN_COLOUR[vlanOf(i)] : "#2b3a52" }));
      s.append(txt(h.x, h.y + 4, h.name, { anchor: "middle", fill: "#9fb0c6", size: 11 }));
    });

    // switch body
    const swStroke = mode === "broadcast" ? "#ffb648" : mode === "vlan" ? "#6cc2ff" : "#3ce8a4";
    s.append(mk("rect", { x: SW.x, y: SW.y, width: SW.w, height: SW.h, rx: 8, fill: "#131b29", stroke: swStroke, "stroke-width": 1.5 }));
    s.append(txt(cx, cy + 4, "SWITCH", { anchor: "middle", fill: swStroke, size: 10, ls: 1.4 }));

    if (mode === "broadcast") {
      // one shaded domain covering everything
      s.append(mk("rect", { x: 30, y: 20, width: W - 60, height: H - 46, rx: 14, fill: "#ffb648", opacity: 0.05, stroke: "#ffb648", "stroke-dasharray": "5 5", "stroke-width": 1 }));
      s.append(txt(38, H - 12, "ONE broadcast domain — every port, always", { fill: "#ffb648", size: 9.5 }));
    } else if (mode === "vlan") {
      s.append(mk("rect", { x: 24, y: 20, width: W - 48, height: 82, rx: 12, fill: "#6cc2ff", opacity: 0.06, stroke: "#6cc2ff", "stroke-dasharray": "5 5" }));
      s.append(mk("rect", { x: 24, y: 190, width: W - 48, height: 82, rx: 12, fill: "#3ce8a4", opacity: 0.06, stroke: "#3ce8a4", "stroke-dasharray": "5 5" }));
      s.append(txt(32, 40, "VLAN 10", { fill: "#6cc2ff", size: 9.5 }));
      s.append(txt(32, 210, "VLAN 20", { fill: "#3ce8a4", size: 9.5 }));
      s.append(txt(W - 32, H - 12, "two broadcast domains on one switch", { anchor: "end", fill: "#5d6b80", size: 9.5 }));
    } else {
      s.append(txt(W - 24, H - 12, "six ports = six collision domains", { anchor: "end", fill: "#3ce8a4", size: 9.5 }));
    }

    host.append(s);
    paintVerdict();
  }

  function paintVerdict() {
    readout.className = "verdict " + (mode === "broadcast" ? "warn" : "pass");
    readout.innerHTML =
      mode === "collision"
        ? "The switch <b>solved collision</b>: each port is its own electrical domain, so N ports hold N simultaneous conversations. This is the win that made hubs obsolete."
        : mode === "broadcast"
        ? "It did <b>not</b> solve broadcast. A frame addressed to <code>FF:FF:FF:FF:FF:FF</code> is copied to <b>every port</b> — the whole switch is still one broadcast domain, and unknown unicast floods the same way."
        : "A <b>VLAN</b> splits that one domain into several. The same broadcast now reaches only its own group — one switch pretending to be two — that is what VLANs are for.";
  }

  async function flood() {
    if (running) return;
    running = true;
    const s = host.querySelector("svg");
    if (!s) { running = false; return; }
    const cx = SW.x + SW.w / 2, cy = SW.y + SW.h / 2;
    const targets = DOM_HOSTS.map((h, i) => ({ ...h, i })).filter((h) => (mode === "vlan" ? h.i < 3 : true));

    await new Promise((r) => setTimeout(r, 120));
    const dots = targets.map((h) => {
      const c = mk("circle", { cx: 0, cy: 0, r: 5, fill: mode === "vlan" ? "#6cc2ff" : "#ffb648" });
      s.append(c);
      return tweenTo(c, [cx, cy], [h.x, h.y], 620).then(() => c.remove());
    });
    await Promise.all(dots);
    running = false;
  }

  wrap.append(bar, host, readout);
  draw();
  return wrap;
}

export const VIS_WIDGETS = { waveform, duplex, camLookup, vlanTag, lpm, dnsTree, natRewrite, lightpath, preambleScale, qos, radix, domains };
