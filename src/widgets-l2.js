// Layer-2 behaviour diagrams: multicast pruning, broadcast storms, STP.
import { el } from "./dom.js";

const SVGNS = "http://www.w3.org/2000/svg";
const svg = (w, h) => {
  const s = document.createElementNS(SVGNS, "svg");
  s.setAttribute("viewBox", `0 0 ${w} ${h}`);
  s.setAttribute("width", "100%");
  s.style.display = "block";
  s.style.height = "auto";
  return s;
};
const mk = (t, a = {}) => {
  const n = document.createElementNS(SVGNS, t);
  for (const [k, v] of Object.entries(a)) n.setAttribute(k, v);
  return n;
};
const txt = (x, y, s, o = {}) => {
  const t = mk("text", {
    x, y,
    fill: o.fill || "#94a3b8",
    "font-size": o.size || 10,
    "text-anchor": o.anchor || "start",
  });
  t.textContent = s;
  return t;
};
const frameBox = (W, H) => mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#0a0e15", stroke: "#1a2434" });

function tweenTo(node, from, to, ms) {
  node.setAttribute("transform", `translate(${from[0]},${from[1]})`);
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      node.setAttribute("transform", `translate(${from[0] + (to[0] - from[0]) * e},${from[1] + (to[1] - from[1]) * e})`);
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/* ================================================================== */
/* 1. IGMP snooping: who actually asked for the group?                 */
/* ================================================================== */
export function igmpJoin() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bOff = el("button", { class: "ctl on" }, "Snooping OFF (floods)");
  const bOn = el("button", { class: "ctl" }, "Snooping ON (prunes)");
  bar.append(bOff, bOn);
  const host = el("div");
  const readout = el("div", { class: "verdict warn" });
  let snoop = false;

  function draw() {
    host.innerHTML = "";
    const W = 660, H = 260;
    const s = svg(W, H);
    s.append(frameBox(W, H));

    const sw = { x: 330, y: 120 };
    s.append(mk("rect", { x: sw.x - 66, y: sw.y - 26, width: 132, height: 52, rx: 8, fill: "#1a1720", stroke: "#ffb648" }));
    s.append(txt(sw.x, sw.y + 4, "SWITCH", { anchor: "middle", fill: "#ffb648", size: 10 }));

    const nodes = [
      { x: 96, y: 60, label: "sender", sub: "streaming to 239.1.1.1", colour: "#3ce8a4", joined: false },
      { x: 96, y: 196, label: "host B", sub: "sent IGMP join", colour: "#6cc2ff", joined: true },
      { x: 570, y: 128, label: "host C", sub: "did not join", colour: "#94a3b8", joined: false },
    ];

    nodes.forEach((n) => {
      const ex = n.x < sw.x ? sw.x - 66 : sw.x + 66;
      s.append(mk("line", { x1: n.x, y1: n.y, x2: ex, y2: sw.y, stroke: "#2b3a52", "stroke-width": 1.6 }));
      s.append(mk("rect", { x: n.x - 60, y: n.y - 22, width: 120, height: 44, rx: 7, fill: "#131b29", stroke: n.colour }));
      s.append(txt(n.x, n.y - 2, n.label, { anchor: "middle", fill: n.colour, size: 10 }));
      s.append(txt(n.x, n.y + 13, n.sub, { anchor: "middle", fill: "#5d6b80", size: 7.5 }));
    });

    // delivery arrows
    const arrow = (from, to, colour, dashed) => {
      s.append(mk("line", { x1: from[0], y1: from[1], x2: to[0], y2: to[1], stroke: colour, "stroke-width": 2, "stroke-dasharray": dashed ? "5 4" : "0" }));
    };
    arrow([156, 60], [264, 110], "#3ce8a4", false);
    arrow([264, 130], [156, 196], snoop ? "#3ce8a4" : "#3ce8a4", false);
    if (!snoop) arrow([396, 120], [510, 128], "#ff7a8a", false);

    s.append(txt(W / 2, 226, snoop ? "only the joined port receives" : "every port receives the copy", {
      anchor: "middle", fill: snoop ? "#3ce8a4" : "#ff7a8a", size: 9.5,
    }));
    host.append(s);

    readout.className = "verdict " + (snoop ? "pass" : "warn");
    readout.innerHTML = snoop
      ? "<b>IGMP snooping on.</b> The switch read host B's join and recorded which port wants that group. The multicast copy now goes <b>only</b> to B. Host C is spared the traffic it never asked for."
      : "<b>IGMP snooping off.</b> A multicast frame has a group destination, which the switch cannot learn from a source address — so it <b>floods</b> to every port. Host C receives a stream it does not want.";
  }

  bOff.addEventListener("click", () => { snoop = false; bOff.classList.add("on"); bOn.classList.remove("on"); draw(); });
  bOn.addEventListener("click", () => { snoop = true; bOn.classList.add("on"); bOff.classList.remove("on"); draw(); });

  wrap.append(bar, host, readout);
  draw();
  return wrap;
}

/* ================================================================== */
/* 2. Broadcast storm and what Spanning Tree does about it             */
/* ================================================================== */
export function loopStorm() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bNo = el("button", { class: "ctl on" }, "No STP");
  const bStp = el("button", { class: "ctl" }, "STP on");
  bar.append(bNo, bStp);

  const host = el("div");
  const readout = el("div", { class: "verdict fail" });
  const counter = el("div");
  counter.style.cssText = "font-family:var(--mono);font-size:11px;color:var(--amber);margin-top:10px";
  let stp = false;
  let running = false;
  let copies = 0;

  const A = [180, 92], B = [470, 92], C = [325, 236];

  function draw() {
    host.innerHTML = "";
    const W = 660, H = 300;
    const s = svg(W, H);
    s.append(frameBox(W, H));

    const link = (p, q, blocked) => {
      s.append(mk("line", {
        x1: p[0], y1: p[1], x2: q[0], y2: q[1],
        stroke: blocked ? "#ff7a8a" : "#2b3a52", "stroke-width": blocked ? 2 : 1.8,
        "stroke-dasharray": blocked ? "6 5" : "0",
      }));
      if (blocked) {
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        s.append(mk("path", { d: `M${mx - 7},${my - 7} L${mx + 7},${my + 7} M${mx + 7},${my - 7} L${mx - 7},${my + 7}`, stroke: "#ff7a8a", "stroke-width": 2 }));
        s.append(txt(mx, my - 12, "blocked", { anchor: "middle", fill: "#ff7a8a", size: 8 }));
      }
    };

    link(A, B, false);
    link(B, C, false);
    link(C, A, stp);

    [[A, "SWITCH A"], [B, "SWITCH B"], [C, "SWITCH C"]].forEach(([p, label]) => {
      s.append(mk("rect", { x: p[0] - 56, y: p[1] - 22, width: 112, height: 44, rx: 7, fill: "#1a1720", stroke: "#ffb648" }));
      s.append(txt(p[0], p[1] + 4, label, { anchor: "middle", fill: "#ffb648", size: 9.5 }));
    });

    // the host that starts it
    s.append(mk("line", { x1: 60, y1: 92, x2: 124, y2: 92, stroke: "#2b3a52", "stroke-width": 1.6 }));
    s.append(mk("rect", { x: 8, y: 70, width: 108, height: 44, rx: 7, fill: "#131b29", stroke: "#6cc2ff" }));
    s.append(txt(62, 90, "host", { anchor: "middle", fill: "#6cc2ff", size: 10 }));
    s.append(txt(62, 104, "one broadcast", { anchor: "middle", fill: "#5d6b80", size: 7.5 }));

    s.append(txt(W / 2, H - 14, stp ? "one link blocked — the loop is broken, traffic settles" : "every switch forwards every copy — forever", {
      anchor: "middle", fill: stp ? "#3ce8a4" : "#ff7a8a", size: 9.5,
    }));
    host.append(s);
  }

  async function run() {
    if (running) return;
    running = true;
    const s = host.querySelector("svg");
    if (!s) { running = false; return; }
    const dot = mk("circle", { cx: 0, cy: 0, r: 5, fill: "#ffb648" });
    s.append(dot);
    const path = stp ? [A, B, C] : [A, B, C, A];
    for (let lap = 0; lap < (stp ? 2 : 6); lap++) {
      for (let i = 0; i < path.length; i++) {
        const to = path[i];
        const from = lap === 0 && i === 0 ? [62, 92] : path[(i - 1 + path.length) % path.length];
        await tweenTo(dot, from, to, 420);
        copies++;
        counter.textContent = stp
          ? `copies seen: ${copies} — the blocked port drops the loop`
          : `copies seen: ${copies} — and climbing`;
      }
    }
    dot.remove();
    running = false;
  }

  bNo.addEventListener("click", () => { stp = false; bNo.classList.add("on"); bStp.classList.remove("on"); copies = 0; draw(); readout.className = "verdict fail"; readout.innerHTML = "<b>No Spanning Tree.</b> Ethernet frames carry <b>no hop count</b> — there is no TTL at layer 2. So a frame that enters a loop circulates forever, and every pass is duplicated onto every branch. Two switches cabled twice is enough to saturate every link."; run(); });
  bStp.addEventListener("click", () => { stp = true; bStp.classList.add("on"); bNo.classList.remove("on"); copies = 0; draw(); readout.className = "verdict pass"; readout.innerHTML = "<b>STP on.</b> The switches elect a <b>root bridge</b>, compute the shortest path to it, and deliberately <b>block</b> one redundant port. The topology becomes a tree: every segment is reachable, and exactly one path to the root. If a link fails, a blocked port is promoted and the tree reforms."; run(); });

  wrap.append(bar, host, readout, counter);
  draw();
  readout.innerHTML = "<b>No Spanning Tree.</b> Ethernet frames carry <b>no hop count</b> — there is no TTL at layer 2. So a frame that enters a loop circulates forever, and every pass is duplicated onto every branch. Two switches cabled twice is enough to saturate every link.";
  run();
  return wrap;
}


/* ================================================================== */
/* 3. Count-to-infinity: why distance-vector needs split horizon       */
/* ================================================================== */
const CTI_LOOP = [
  ["3", "2", "1", "converged — A reaches the network in 3 hops via B"],
  ["3", "4", "∞", "C's link fails. B hears A say “I can reach it in 3” and believes it — but A's route goes <em>through B</em>"],
  ["5", "4", "∞", "A hears B say 4, and adds a hop"],
  ["5", "6", "∞", "B hears A say 5, and adds a hop"],
  ["7", "6", "∞", "still climbing…"],
  ["∞", "∞", "∞", "RIP gives up at 16. That ceiling <em>is</em> “infinity”"],
];

const CTI_SPLIT = [
  ["3", "2", "1", "converged"],
  ["∞", "∞", "∞", "C's link fails. B refuses to advertise A's own route back to A — so A never learns a false path, and both give up immediately"],
];

export function countToInfinity() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const next = el("button", { class: "ctl on" }, "Next update →");
  const reset = el("button", { class: "ctl" }, "Reset");
  const mode = el("button", { class: "ctl on" }, "Split horizon: ON");
  bar.append(next, reset, mode);

  const table = el("div");
  const readout = el("div", { class: "verdict pass" });
  let useSplit = true;
  let round = 0;

  function data() { return useSplit ? CTI_SPLIT : CTI_LOOP; }

  function draw() {
    const rows = data().slice(0, round + 1);
    table.innerHTML =
      `<table class="dt" style="margin-bottom:12px"><thead><tr><th>#</th><th>router A</th><th>router B</th><th>router C</th><th>what happened</th></tr></thead><tbody>` +
      rows
        .map((r, i) => {
          const last = i === rows.length - 1;
          const bad = r[0] === "∞" && !useSplit;
          return `<tr style="${last ? "background:rgba(255,182,72,.06)" : ""}">` +
            `<td>${i}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td>` +
            `<td style="${bad ? "color:var(--rose)" : ""}">${r[3]}</td></tr>`;
        })
        .join("") +
      `</tbody></table>`;

    const done = round >= data().length - 1;
    if (useSplit) {
      readout.className = "verdict pass";
      readout.innerHTML = "<b>Split horizon</b> (and its stronger form, <b>poison reverse</b>): never advertise a route back out of the interface you learned it from. The loop cannot form. This is why modern distance-vector protocols work at all — and EIGRP adds a full diffusing computation on top.";
    } else {
      readout.className = "verdict fail";
      readout.innerHTML = done
        ? "<b>Count to infinity.</b> Three routers, one dead link, and the network spends 16 rounds telling itself a lie. RIP's hard ceiling of 15 hops exists <b>because</b> of this failure, not because long networks are bad."
        : "<b>No split horizon.</b> Watch the numbers climb: each router is trusting the other's stale claim, and every round makes the answer worse.";
    }
    next.textContent = done ? "Done" : "Next update →";
    next.style.opacity = done ? ".5" : "1";
  }

  next.addEventListener("click", () => {
    if (round < data().length - 1) round++;
    draw();
  });
  reset.addEventListener("click", () => { round = 0; draw(); });
  mode.addEventListener("click", () => {
    useSplit = !useSplit;
    mode.classList.toggle("on", useSplit);
    mode.textContent = "Split horizon: " + (useSplit ? "ON" : "OFF");
    round = 0;
    draw();
  });

  draw();
  wrap.append(bar, table, readout);
  return wrap;
}

export const L2_WIDGETS = { igmpJoin, loopStorm, countToInfinity };
