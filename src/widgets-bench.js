import { el } from "./dom.js";

// Bench and mechanism widgets. Kept separate from widgets.js to stay self-contained.

/* ------------------------------------------------------------------ */
/* Inside the box: head-of-line blocking vs virtual output queues      */
/* ------------------------------------------------------------------ */
const DEST_COLOUR = ["#6cc2ff", "#3ce8a4", "#ffb648", "#b39dff"];

export function fabric() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const stepBtn = el("button", { class: "ctl on" }, "Advance one time step");
  const voqBtn = el("button", { class: "ctl" }, "Virtual output queues: OFF");
  const resetBtn = el("button", { class: "ctl" }, "Reset");
  const readout = el("div");
  readout.style.cssText =
    "font-family:var(--mono);font-size:11.5px;color:var(--text-dim);margin-top:12px;line-height:1.7";
  bar.append(stepBtn, voqBtn, resetBtn);

  const INIT = [
    [1, 0, 0],
    [1, 2, 2],
    [1, 3, 3],
    [1, 0, 2],
  ];
  let queues = INIT.map((q) => [...q]);
  let voq = false;
  let sentTotal = 0;

  const grid = el("div", { class: "sim" });

  function draw(lastSent) {
    grid.innerHTML = "";
    for (let i = 0; i < 4; i++) {
      const col = el("div", { class: "sim-col" });
      col.append(el("div", { class: "sim-head" }, "in " + i));
      for (let j = 0; j < 3; j++) {
        const d = queues[i][j];
        const c = el("div", { class: "sim-cell" });
        if (d == null) {
          c.classList.add("gone");
          c.style.background = "transparent";
          c.style.border = "1px dashed var(--line-soft)";
        } else {
          c.style.background = DEST_COLOUR[d];
          c.textContent = "d" + d;
          if (lastSent && lastSent.has(i + ":" + j)) c.style.outline = "2px solid #fff";
        }
        col.append(c);
      }
      grid.append(col);
    }
  }

  function step() {
    const sent = new Set();
    let count = 0;
    for (let out = 0; out < 4; out++) {
      for (let i = 0; i < 4; i++) {
        if (!queues[i].length) continue;
        let idx = -1;
        if (voq) idx = queues[i].indexOf(out);
        else if (queues[i][0] === out) idx = 0;
        if (idx >= 0) {
          queues[i].splice(idx, 1);
          sent.add(i + ":" + idx);
          count++;
          break;
        }
      }
    }
    sentTotal += count;
    draw(sent);
    readout.innerHTML =
      `packets forwarded this step: <b style="color:var(--sig)">${count}</b> &nbsp;·&nbsp; total: ${sentTotal}<br>` +
      (voq
        ? "Each input/output pair has its own queue, so a packet bound for a busy output no longer blocks one bound for a free output."
        : "One FIFO per input: the head must leave first, so a blocked head stalls everything behind it — <b>head-of-line blocking</b>.");
  }

  function reset() {
    queues = INIT.map((q) => [...q]);
    sentTotal = 0;
    draw(null);
    readout.textContent =
      "Press “Advance one time step”. All four heads are aimed at output 1. Toggle VOQ to see what changes.";
  }

  stepBtn.addEventListener("click", step);
  voqBtn.addEventListener("click", () => {
    voq = !voq;
    voqBtn.classList.toggle("on", voq);
    voqBtn.textContent = "Virtual output queues: " + (voq ? "ON" : "OFF");
    reset();
  });
  resetBtn.addEventListener("click", reset);

  wrap.append(bar, grid, readout);
  reset();
  return wrap;
}

/* ------------------------------------------------------------------ */
/* FEC modes                                                           */
/* ------------------------------------------------------------------ */
const FEC = [
  { name: "None (raw)", ovh: 0, lat: 0, ber: "1e-15 required", verdict: "Impossible at 200 G/lane" },
  { name: "RS(544,514) · KP4", ovh: 5.51, lat: 22, ber: "corrects to ~2.4e-4 in", verdict: "Standard for 100/200/400G" },
  { name: "RS + interleaving", ovh: 5.51, lat: 70, ber: "tolerates short bursts", verdict: "More latency, more resilience" },
];

export function fec() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const detail = el("div", { class: "seg-info" });
  detail.style.marginTop = "12px";

  FEC.forEach((f, i) => {
    const b = el("button", { class: "ctl" + (i === 0 ? " on" : "") }, f.name);
    b.addEventListener("click", () => {
      bar.querySelectorAll(".ctl").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      show(i);
    });
    bar.append(b);
  });

  function show(i) {
    const f = FEC[i];
    const lost = (1.6e12 * (f.ovh / 100)).toExponential(2);
    detail.innerHTML =
      `<b>${f.name}.</b> Overhead <b>${f.ovh}%</b> — ${f.ovh === 0 ? "no capacity lost, and no protection either" : lost + " bit/s of capacity at 1.6 Tb/s"} · ` +
      `block latency <b>${f.lat} ns</b> · pre-FEC tolerance: ${f.ber}. ` +
      `<span style="color:var(--amber)">${f.verdict}</span>`;
  }

  const table = el("div");
  table.innerHTML = `<table class="dt" style="margin-bottom:0">
    <thead><tr><th>Mode</th><th>Overhead</th><th>Latency</th><th>Pre-FEC BER tolerated</th></tr></thead>
    <tbody>${FEC.map(
      (f) => `<tr><td>${f.name}</td><td>${f.ovh}%</td><td>${f.lat} ns</td><td>${f.ber}</td></tr>`
    ).join("")}</tbody></table>`;

  wrap.append(bar, table, detail);
  show(0);
  return wrap;
}

/* ------------------------------------------------------------------ */
/* Queueing: Little's law at increasing utilisation                    */
/* ------------------------------------------------------------------ */
export function queuing() {
  const wrap = el("div");
  const row = el("div", { class: "slider-row" });
  const lab = el("label", {}, "utilisation ρ");
  const range = el("input", { type: "range", min: "10", max: "99", step: "1", value: "80" });
  const val = el("span", { class: "sv" }, "0.80");
  row.append(lab, range, val);

  const track = el("div", { class: "bar-track", style: "margin:6px 0 4px" });
  const fill = el("div", { class: "bar-fill" });
  track.append(fill);

  const kv = el("div", { class: "kv-grid" });
  const verdict = el("div", { class: "verdict warn" });

  function update() {
    const rho = Number(range.value) / 100;
    val.textContent = rho.toFixed(2);
    const lq = (rho * rho) / (2 * (1 - rho));
    kv.innerHTML = `
      <div class="kv"><div class="k">mean queue (M/D/1)</div><div class="v">${lq.toFixed(2)}<small> pkt</small></div></div>
      <div class="kv"><div class="k">depth vs ρ = 0.5</div><div class="v">${(lq / 0.25).toFixed(1)}<small>×</small></div></div>
      <div class="kv"><div class="k">buffer must hold</div><div class="v">${lq > 99 ? "∞" : lq.toFixed(1)}<small> × burst</small></div></div>`;
    fill.style.width = Math.min(100, (lq / 50) * 100) + "%";
    fill.style.background =
      lq > 10
        ? "linear-gradient(90deg,#8d3d47,#ff7a8a)"
        : lq > 1
        ? "linear-gradient(90deg,#8a6420,#ffb648)"
        : "linear-gradient(90deg,#1d7a58,#3ce8a4)";
    verdict.className = "verdict " + (lq > 10 ? "fail" : lq > 1 ? "warn" : "pass");
    verdict.innerHTML =
      lq > 10
        ? "At this load the queue is <b>unbounded in practice</b>. No fixed buffer survives ρ → 1: you get loss or latency, and both are failures."
        : lq > 1
        ? "Depth grows faster than load. Every extra 1% of utilisation costs more buffer than the last — this is the 20 GB number being born."
        : "Comfortable: small queue, predictable latency.";
  }

  range.addEventListener("input", update);
  wrap.append(row, track, kv, verdict);
  update();
  return wrap;
}

/* ------------------------------------------------------------------ */
/* The bench: close the budget                                         */
/* ------------------------------------------------------------------ */
export function budget() {
  const T = 1.6e12;
  const wrap = el("div");
  const controls = el("div");
  const kv = el("div", { class: "kv-grid" });
  const verdict = el("div", { class: "verdict" });

  const mkSlider = (label, min, max, step, value, fmt) => {
    const row = el("div", { class: "slider-row" });
    const l = el("label", {}, label);
    const r = el("input", { type: "range", min, max, step, value });
    const v = el("span", { class: "sv" }, fmt(Number(value)));
    r.addEventListener("input", () => {
      v.textContent = fmt(Number(r.value));
      update();
    });
    row.append(l, r, v);
    controls.append(row);
    return r;
  };

  const slot = mkSlider("slot size", 20, 500, 10, 100, (v) => v + " ns");
  const settle = mkSlider("receiver settling", 10, 400, 5, 40, (v) => v + " ns");
  const stages = mkSlider("delay-line stages", 2, 8, 1, 4, (v) => v);

  const fmtB = (x) =>
    x >= 1e9 ? (x / 1e9).toFixed(1) + " GB" : x >= 1e6 ? (x / 1e6).toFixed(1) + " MB" : (x / 1e3).toFixed(0) + " KB";

  function update() {
    const s = Number(slot.value);
    const st = Number(settle.value);
    const b = Number(stages.value);

    const burstB = (T * (s * 1e-9)) / 8;
    const eff = (s - st) / s;
    const depth = Math.pow(2, b) - 1;
    const delayNs = depth * s;
    const fibreM = delayNs * 0.2;
    const bufB = depth * burstB;
    const statB = (T * 0.1) / 8;
    const grants = 1e9 / s;

    kv.innerHTML = `
      <div class="kv"><div class="k">payload efficiency</div><div class="v">${(eff * 100).toFixed(0)}<small>%</small></div></div>
      <div class="kv"><div class="k">buffer depth</div><div class="v">${depth}<small> slots · ${fmtB(bufB)}</small></div></div>
      <div class="kv"><div class="k">max delay</div><div class="v">${delayNs.toFixed(0)}<small> ns · ${fibreM.toFixed(0)} m</small></div></div>
      <div class="kv"><div class="k">schedule rate</div><div class="v">${(grants / 1e6).toFixed(1)}<small> M grants/s</small></div></div>
      <div class="kv"><div class="k">vs statistical</div><div class="v">${(statB / bufB).toLocaleString(undefined, { maximumFractionDigits: 0 })}<small>× less buffer</small></div></div>
      <div class="kv"><div class="k">burst size</div><div class="v">${fmtB(burstB)}</div></div>`;

    if (s < st) {
      verdict.className = "verdict fail";
      verdict.innerHTML = `<b>FAIL.</b> Slot (${s} ns) is shorter than settling (${st} ns). The burst cannot be acquired before it is over — no buffer or scheduler fixes this. <b>This is the wall the design stands on.</b>`;
    } else if (eff < 0.5) {
      verdict.className = "verdict warn";
      verdict.innerHTML = `<b>MARGINAL.</b> Settling eats ${((1 - eff) * 100).toFixed(0)}% of every slot. You pay for the preamble twice: once settling, once in lost payload.`;
    } else {
      verdict.className = "verdict pass";
      verdict.innerHTML = `<b>CLOSES.</b> Efficiency ${(eff * 100).toFixed(0)}%, and the whole buffer is <b>${fmtB(
        bufB
      )} of glass</b> — ${(statB / bufB).toLocaleString(undefined, { maximumFractionDigits: 0 })}× less than a 100 ms statistical buffer.`;
    }
  }

  wrap.append(controls, kv, verdict);
  update();
  return wrap;
}

/* ------------------------------------------------------------------ */
/* A scheduler you can run                                             */
/* ------------------------------------------------------------------ */
export function scheduler() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const runBtn = el("button", { class: "ctl on" }, "Run arbitration");
  bar.append(runBtn);

  const readout = el("div", { class: "log" });
  readout.style.height = "auto";
  readout.style.marginTop = "12px";

  const grid = el("div");
  grid.style.cssText = "display:grid;grid-template-columns:repeat(5,1fr);gap:5px";

  let req = [];
  const newRequests = () => {
    req = Array.from({ length: 4 }, () =>
      Array.from({ length: 4 }, () => (Math.random() < 0.35 ? 1 : 0))
    );
    req[0][1] = 1;
    req[1][1] = 1;
  };

  function draw(matched, pass) {
    grid.innerHTML = "";
    grid.append(el("div"));
    for (let o = 0; o < 4; o++) {
      const h = el("div");
      h.style.cssText = "font-family:var(--mono);font-size:9.5px;color:var(--text-faint);text-align:center";
      h.textContent = "out " + o;
      grid.append(h);
    }
    for (let i = 0; i < 4; i++) {
      const l = el("div");
      l.style.cssText =
        "font-family:var(--mono);font-size:9.5px;color:var(--text-faint);display:grid;place-items:center";
      l.textContent = "in " + i;
      grid.append(l);
      for (let o = 0; o < 4; o++) {
        const c = el("div");
        c.style.cssText =
          "height:34px;border-radius:6px;display:grid;place-items:center;font-family:var(--mono);font-size:10px;border:1px solid var(--line-soft)";
        if (req[i][o]) {
          const isM = matched.has(i + ":" + o);
          c.style.background = isM ? "rgba(60,232,164,.18)" : "rgba(255,182,72,.12)";
          c.style.borderColor = isM ? "var(--sig)" : "rgba(255,182,72,.4)";
          c.style.color = isM ? "var(--sig)" : "var(--amber)";
          c.textContent = isM ? "grant" : "req";
        } else {
          c.style.color = "var(--text-faint)";
          c.textContent = "·";
        }
        grid.append(c);
      }
    }
  }

  function run() {
    newRequests();
    const matched = new Set();
    const usedOut = new Set();
    const usedIn = new Set();
    let passes = 0;
    while (passes < 3) {
      let added = 0;
      for (let o = 0; o < 4; o++) {
        if (usedOut.has(o)) continue;
        for (let i = 0; i < 4; i++) {
          if (usedIn.has(i)) continue;
          if (req[i][o]) {
            matched.add(i + ":" + o);
            usedOut.add(o);
            usedIn.add(i);
            added++;
            break;
          }
        }
      }
      passes++;
      if (!added) break;
    }
    draw(matched, passes);
    const totalReq = req.flat().filter(Boolean).length;
    readout.innerHTML =
      `<span style="color:var(--sig)">converged in ${passes} pass(es)</span> · ` +
      `${matched.size}/4 outputs granted · ` +
      `<span style="color:var(--amber)">${totalReq - matched.size} request(s) unmatched</span><br>` +
      `Unmatched requests are not lost — they are <b>re-offered in the next slot</b>. That is only possible because a slot is a schedulable object. ` +
      `Every grant must also be issued at <b>absolute arrival time</b> (now + Σ propagation), or the burst arrives before the path is set.`;
  }

  wrap.append(bar, grid, readout);
  newRequests();
  draw(new Set(), 0);
  readout.textContent = "Press Run arbitration to resolve this request matrix.";
  runBtn.addEventListener("click", run);
  return wrap;
}

/* ------------------------------------------------------------------ */
/* Kill tests                                                          */
/* ------------------------------------------------------------------ */
export function killtests() {
  const wrap = el("div");
  const row = el("div", { class: "slider-row" });
  const lab = el("label", {}, "offered load");
  const range = el("input", { type: "range", min: "40", max: "99", step: "1", value: "70" });
  const val = el("span", { class: "sv" }, "70%");
  row.append(lab, range, val);

  const killRow = el("div", { class: "ctl-row" });
  const killBtn = el("button", { class: "ctl" }, "Kill one laser");
  killRow.append(killBtn);

  const verdict = el("div", { class: "verdict" });
  let dead = false;
  const RESERVE = 8;

  function update() {
    const load = Number(range.value);
    val.textContent = load + "%";
    const slack = 100 - load;
    if (!dead) {
      verdict.className = "verdict pass";
      verdict.innerHTML = `Nominal. Slack is <b>${slack}%</b> — enough headroom to absorb a slot-level re-reservation of ${RESERVE} slots without dropping a burst.`;
    } else if (slack > RESERVE) {
      verdict.className = "verdict warn";
      verdict.innerHTML = `<b>Survives, barely.</b> A dead lane invalidates every reservation through it. Re-reserving ${RESERVE} slots fits inside ${slack}% slack — bursts are <b>delayed, not dropped</b>, and the jitter guarantee is broken for exactly those ${RESERVE} slots.`;
    } else {
      verdict.className = "verdict fail";
      verdict.innerHTML = `<b>Melts.</b> At ${load}% there is only ${slack}% slack, less than the ${RESERVE} slots needed to re-reserve around the failure. That is the true cost of determinism: a scheduled fabric has <b>no queue to hide behind</b>.`;
    }
  }

  range.addEventListener("input", update);
  killBtn.addEventListener("click", () => {
    dead = !dead;
    killBtn.classList.toggle("on", dead);
    killBtn.textContent = dead ? "Laser restored" : "Kill one laser";
    update();
  });

  const note = el("div");
  note.style.cssText = "font-size:12px;color:var(--text-faint);margin-top:10px";
  note.textContent =
    "Illustrative. The number that matters is how long re-convergence takes relative to your slack — and nobody has published it at 1.6 T.";

  wrap.append(row, killRow, verdict, note);
  update();
  return wrap;
}

/* ------------------------------------------------------------------ */
/* Prior art: blocker status board                                     */
/* ------------------------------------------------------------------ */
const PRIOR = [
  {
    b: "No optical random-access memory",
    then: "Bursts waited in fibre delay lines — bulky, lossy, coarse.",
    now: "Still true. You do not fight it; you shrink the need to ~10 slots.",
    status: "turned",
    label: "turned",
  },
  {
    b: "Line-rate header processing",
    then: "Needed optical label swapping at 100G+ per lambda.",
    now: "Avoided. Tell-and-go configures the path before the burst arrives.",
    status: "turned",
    label: "turned",
  },
  {
    b: "Burst-mode receiver settling",
    then: "Tens to hundreds of ns re-acquiring AGC and clock per burst.",
    now: "Unchanged — and unmeasured at 200 G/lane. Still the open risk.",
    status: "open",
    label: "open",
  },
  {
    b: "Cost versus electronic switching",
    then: "Merchant silicon doubled every generation and won on economics.",
    now: "Co-packaged optics changes the optics economics. Redo the comparison.",
    status: "changed",
    label: "changed",
  },
  {
    b: "Granularity",
    then: "Circuits too coarse, packets too fine; bursts were the compromise.",
    now: "100 ns slots = 20 KB bursts. Acceptable for AI all-to-all.",
    status: "turned",
    label: "turned",
  },
  {
    b: "Graceful degradation",
    then: "Statistical switches absorb failure in queues and backoff.",
    now: "No queue to hide behind. Needs slack plus fast re-reservation.",
    status: "open",
    label: "open",
  },
];

export function prior() {
  const wrap = el("div", { class: "prior-grid" });
  PRIOR.forEach((p) => {
    const c = el("div", { class: "prior-card " + p.status });
    c.innerHTML =
      `<div class="prior-b">${p.b}</div>` +
      `<div class="prior-row"><span class="prior-k">then</span><span>${p.then}</span></div>` +
      `<div class="prior-row"><span class="prior-k">now</span><span>${p.now}</span></div>` +
      `<span class="chip ${p.status}">${p.label}</span>`;
    wrap.append(c);
  });
  if (window.innerWidth < 780) wrap.style.gridTemplateColumns = "1fr";
  return wrap;
}

export const BENCH_WIDGETS = { fabric, fec, queuing, budget, scheduler, killtests, prior };
