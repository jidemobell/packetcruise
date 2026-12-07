// Visuals for the labs that had none: counters, hex layers, netem, AS path.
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
const frame = (W, H) => mk("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "#0a0e15", stroke: "#1a2434" });

/* ================================================================== */
/* 1. netstat -I counters: collisions on a switch vs a hub             */
/* ================================================================== */
export function collisionCounters() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const bSw = el("button", { class: "ctl on" }, "Switch · full duplex");
  const bHub = el("button", { class: "ctl" }, "Hub · half duplex");
  bar.append(bSw, bHub);

  let mode = "switch";
  let ipk = 1200000, opk = 900000, coll = 0, ierr = 0;
  let timer = null;

  const table = el("div");
  table.style.cssText = "font-family:var(--mono);font-size:12px";

  function render() {
    const rows = [
      ["Ipkts", ipk, "#6cc2ff"],
      ["Opkts", opk, "#3ce8a4"],
      ["Coll", coll, coll > 0 ? "#ff7a8a" : "#3ce8a4"],
      ["Ierrs", ierr, "#ffb648"],
    ];
    table.innerHTML =
      `<div style="display:grid;grid-template-columns:80px 1fr;gap:6px">` +
      rows
        .map(
          ([k, v, c]) =>
            `<span style="color:var(--text-faint)">${k}</span><span style="color:${c};font-variant-numeric:tabular-nums">${v.toLocaleString()}</span>`
        )
        .join("") +
      `</div>`;
  }

  function tick() {
    ipk += Math.floor(Math.random() * 900) + 200;
    opk += Math.floor(Math.random() * 700) + 150;
    if (mode === "hub" && Math.random() < 0.45) {
      coll += Math.floor(Math.random() * 3) + 1;
      ierr += 1;
    }
    render();
  }

  bSw.addEventListener("click", () => {
    mode = "switch";
    bSw.classList.add("on");
    bHub.classList.remove("on");
  });
  bHub.addEventListener("click", () => {
    mode = "hub";
    bHub.classList.add("on");
    bSw.classList.remove("on");
  });

  const note = el("div");
  note.className = "verdict pass";
  note.style.marginTop = "14px";
  note.innerHTML =
    "On a switched full-duplex link, <b>Coll stays at zero forever</b> — there is no shared path to contend on. Toggle to a hub and it starts climbing, which is the whole reason hubs disappeared.";

  render();
  timer = setInterval(tick, 700);
  wrap.append(bar, table, note);
  return wrap;
}

/* ================================================================== */
/* 2. Hex dump with layer bands                                        */
/* ================================================================== */
const HEX_FRAME = [
  { bytes: [0x3c, 0x37, 0x86, 0xaa, 0xbb, 0xcc], layer: "eth" },
  { bytes: [0x8c, 0x85, 0x90, 0x11, 0x22, 0x33], layer: "eth" },
  { bytes: [0x08, 0x00], layer: "eth" },
  { bytes: [0x45, 0x00, 0x00, 0x54, 0x1a, 0x2b, 0x40, 0x00, 0x40, 0x01], layer: "ip" },
  { bytes: [0x8f, 0x3c, 0xc0, 0xa8, 0x01, 0x0a], layer: "ip" },
  { bytes: [0x01, 0x01, 0x01, 0x01], layer: "ip" },
  { bytes: [0x08, 0x00, 0x4a, 0x5c, 0x00, 0x01, 0x00, 0x01], layer: "icmp" },
];
const LAYERS = {
  eth: { name: "Ethernet II · 14 B", colour: "#6cc2ff", desc: "dst MAC, src MAC, ethertype — rebuilt at every router" },
  ip: { name: "IPv4 · 20 B", colour: "#3ce8a4", desc: "src/dst address, TTL, protocol — survives every hop" },
  icmp: { name: "ICMP · 8 B", colour: "#ffb648", desc: "the payload the application layer actually asked for" },
};

export function hexLayers() {
  const wrap = el("div");

  const flat = [];
  HEX_FRAME.forEach((g) => g.bytes.forEach((b) => flat.push({ b, layer: g.layer })));

  const legend = el("div", { class: "ctl-row" });
  const grid = el("div");
  grid.style.cssText = "font-family:var(--mono);font-size:11px;line-height:1.9;margin-top:10px";
  const info = el("div", { class: "seg-info" });
  info.style.marginTop = "12px";

  let active = null;

  function render() {
    grid.innerHTML = "";
    for (let row = 0; row < Math.ceil(flat.length / 8); row++) {
      const line = el("div");
      line.style.cssText = "display:flex;gap:6px;align-items:center;flex-wrap:wrap";
      const off = el("span");
      off.textContent = "0x" + (row * 8).toString(16).padStart(4, "0");
      off.style.cssText = "color:#3d4a5e;min-width:52px";
      line.append(off);
      for (let c = 0; c < 8; c++) {
        const item = flat[row * 8 + c];
        const s = el("span");
        if (!item) { s.textContent = "  "; line.append(s); continue; }
        s.textContent = item.b.toString(16).padStart(2, "0");
        const dim = active && item.layer !== active;
        s.style.cssText = `padding:1px 4px;border-radius:3px;color:${LAYERS[item.layer].colour};opacity:${dim ? 0.25 : 1};background:${
          active && item.layer === active ? LAYERS[item.layer].colour + "22" : "transparent"
        }`;
        line.append(s);
      }
      grid.append(line);
    }
  }

  Object.entries(LAYERS).forEach(([id, L]) => {
    const b = el("button", { class: "ctl" }, L.name.split(" · ")[0]);
    b.style.borderColor = L.colour + "66";
    b.addEventListener("click", () => {
      active = active === id ? null : id;
      legend.querySelectorAll(".ctl").forEach((x) => x.classList.remove("on"));
      if (active) b.classList.add("on");
      info.innerHTML = active
        ? `<b style="color:${L.colour}">${L.name}.</b> ${L.desc}`
        : "Click a layer to highlight its bytes. Read the dump the way tcpdump does: offset, hex, then the layers stacked inside.";
      render();
    });
    legend.append(b);
  });

  info.textContent = "Click a layer to highlight its bytes. Read the dump the way tcpdump does: offset, hex, then the layers stacked inside.";
  render();
  wrap.append(legend, grid, info);
  return wrap;
}

/* ================================================================== */
/* 3. netem: what the queuing lab actually inserts                     */
/* ================================================================== */
export function netemDelay() {
  const wrap = el("div");
  const row = el("div", { class: "slider-row" });
  const lab = el("label", {}, "qdisc delay");
  const range = el("input", { type: "range", min: "0", max: "200", step: "10", value: "100" });
  const val = el("span", { class: "sv" }, "100 ms");
  row.append(lab, range, val);

  const host = el("div");
  const readout = el("div", { class: "verdict warn" });
  readout.style.marginTop = "12px";

  function draw() {
    const d = Number(range.value);
    val.textContent = d + " ms";
    host.innerHTML = "";
    const W = 700, H = 200;
    const s = svg(W, H);
    s.append(frame(W, H));

    const boxY = 74, boxH = 52;
    const nodes = [
      { x: 24, label: "you", sub: "ping" },
      { x: 210, label: "qdisc", sub: "netem" },
      { x: 400, label: "wire", sub: "eth0" },
      { x: 586, label: "1.1.1.1", sub: "far end" },
    ];
    nodes.forEach((n) => {
      s.append(mk("rect", { x: n.x, y: boxY, width: 90, height: boxH, rx: 7, fill: "#131b29", stroke: n.label === "qdisc" ? "#ffb648" : "#2b3a52" }));
      s.append(txt(n.x + 45, boxY + 22, n.label, { anchor: "middle", fill: n.label === "qdisc" ? "#ffb648" : "#9fb0c6", size: 10 }));
      s.append(txt(n.x + 45, boxY + 38, n.sub, { anchor: "middle", fill: "#5d6b80", size: 8.5 }));
    });

    const arrow = (x1, x2, colour) => {
      const y = boxY + boxH / 2;
      s.append(mk("line", { x1, y1: y, x2, y2: y, stroke: colour, "stroke-width": 2 }));
      s.append(mk("path", { d: `M${x2 - 8},${y - 5} L${x2},${y} L${x2 - 8},${y + 5}`, fill: "none", stroke: colour, "stroke-width": 2 }));
    };
    arrow(114, 210, "#3ce8a4");
    arrow(300, 400, d > 0 ? "#ffb648" : "#3ce8a4");
    arrow(490, 586, "#6cc2ff");

    if (d > 0) {
      s.append(txt(350, 62, `+${d} ms here`, { anchor: "middle", fill: "#ffb648", size: 9 }));
      s.append(txt(350, 148, `each packet waits ${d} ms in the queue`, { anchor: "middle", fill: "#8a6a3a", size: 9 }));
    }

    const rtt = d * 2 + 0.4;
    s.append(txt(24, 172, `round trip = 2 × ${d} ms + ~0.4 ms wire = ${rtt.toFixed(1)} ms`, { fill: "#e7eef7", size: 11 }));
    host.append(s);

    readout.className = "verdict " + (d === 0 ? "pass" : "warn");
    readout.innerHTML =
      d === 0
        ? "No qdisc. RTT is just propagation and switching — sub-millisecond on a local link."
        : `You just built a queue. <b>ping</b> now reports ~${rtt.toFixed(0)} ms, and <code>tc -s qdisc show</code> will tell you how many packets it held. This is <b>queueing delay</b>, the same quantity that grows without bound as utilisation approaches 1.`;
  }

  range.addEventListener("input", draw);
  wrap.append(row, host, readout);
  draw();
  return wrap;
}

/* ================================================================== */
/* 4. traceroute → AS path                                             */
/* ================================================================== */
const HOPS = [
  { ip: "192.168.178.1", as: "—", name: "your router", ms: 1, colour: "#94a3b8" },
  { ip: "62.155.241.133", as: "AS3320", name: "Deutsche Telekom", ms: 8, colour: "#6cc2ff" },
  { ip: "80.150.168.190", as: "AS3320", name: "Deutsche Telekom", ms: 9, colour: "#6cc2ff" },
  { ip: "162.158.84.1", as: "AS13335", name: "Cloudflare", ms: 12, colour: "#ffb648" },
  { ip: "1.1.1.1", as: "AS13335", name: "Cloudflare", ms: 12, colour: "#3ce8a4" },
];

export function asPath() {
  const wrap = el("div");
  const host = el("div");
  const info = el("div", { class: "seg-info" });
  info.style.marginTop = "12px";
  info.textContent = "Each hop is a router. Each group of hops is usually one autonomous system — the unit BGP routes between.";

  const list = el("div");
  list.style.cssText = "display:flex;flex-direction:column;gap:5px";

  HOPS.forEach((h, i) => {
    const r = el("div");
    r.style.cssText =
      "display:grid;grid-template-columns:44px 1fr 92px 74px;gap:10px;align-items:center;" +
      "padding:8px 12px;border-radius:7px;border:1px solid var(--line-soft);background:var(--surface-3);cursor:pointer;transition:.15s";
    r.innerHTML =
      `<span style="font-family:var(--mono);font-size:10px;color:var(--text-faint)">${i + 1}</span>` +
      `<span style="font-family:var(--mono);font-size:11.5px;color:${h.colour}">${h.ip}</span>` +
      `<span style="font-family:var(--mono);font-size:10.5px;color:var(--amber)">${h.as}</span>` +
      `<span style="font-family:var(--mono);font-size:10.5px;color:var(--text-faint);text-align:right">${h.ms} ms</span>`;
    r.addEventListener("click", () => {
      list.querySelectorAll("div").forEach((x) => (x.style.borderColor = "var(--line-soft)"));
      r.style.borderColor = h.colour;
      info.innerHTML = `<b style="color:${h.colour}">${h.ip}</b> — ${h.name}. ${
        h.as === "—" ? "Your own network, before the ISP." : `Owned by <b>${h.as}</b>. Every AS boundary is a policy decision, not a distance.`
      }`;
    });
    list.append(r);
  });

  host.append(list);
  wrap.append(host, info);
  return wrap;
}


/* ================================================================== */
/* 5. A captured frame, expanded into its fields                       */
/* ================================================================== */
const CAP_LINE =
  "12:00:00.000001 02:00:00:00:00:0a > 02:00:00:00:00:01, ethertype IPv4 (0x0800), length 90: " +
  "192.0.2.10.49152 > 198.51.100.20.443: Flags [P.], seq 1001:1025, ack 2001, win 2048, " +
  "options [nop,nop,TS val 100000 ecr 99999], length 24";

const CAP_REGIONS = [
  {
    id: "eth", name: "Ethernet II", bytes: 14, colour: "#6cc2ff",
    blurb: "Read by the switch. Rebuilt at every router.",
    fields: [
      { off: 0, len: 6, name: "destination MAC", value: "02:00:00:00:00:01", note: "the gateway — the next hop, not the server" },
      { off: 6, len: 6, name: "source MAC", value: "02:00:00:00:00:0a", note: "this is what a switch writes into its CAM table" },
      { off: 12, len: 2, name: "ethertype", value: "0x0800", note: "IPv4 follows" },
    ],
  },
  {
    id: "ip", name: "IPv4", bytes: 20, colour: "#3ce8a4",
    blurb: "Read by routers. Survives every hop unchanged except TTL.",
    fields: [
      { off: 14, len: 1, name: "version / IHL", value: "0x45", note: "IPv4, header = 5 × 4 = 20 bytes" },
      { off: 15, len: 1, name: "DSCP / ECN", value: "0x00", note: "no priority marking" },
      { off: 16, len: 2, name: "total length", value: "76", note: "20 + 32 + 24 — excludes the 14-byte Ethernet header" },
      { off: 18, len: 2, name: "identification", value: "0x1a2b", note: "used for fragment reassembly" },
      { off: 20, len: 2, name: "flags / fragment", value: "0x4000", note: "DF set — do not fragment" },
      { off: 22, len: 1, name: "TTL", value: "64", note: "decremented by every router; 0 = dropped" },
      { off: 23, len: 1, name: "protocol", value: "6", note: "6 = TCP" },
      { off: 24, len: 2, name: "header checksum", value: "0x8f3c", note: "covers the IP header only" },
      { off: 26, len: 4, name: "source address", value: "192.0.2.10", note: "TEST-NET-1, reserved for documentation" },
      { off: 30, len: 4, name: "destination address", value: "198.51.100.20", note: "TEST-NET-2 — the far host, end to end" },
    ],
  },
  {
    id: "tcp", name: "TCP", bytes: 32, colour: "#ffb648",
    blurb: "Read only by the two endpoints. Invisible to every device between.",
    fields: [
      { off: 34, len: 2, name: "source port", value: "49152", note: "ephemeral, chosen by the client" },
      { off: 36, len: 2, name: "destination port", value: "443", note: "HTTPS" },
      { off: 38, len: 4, name: "sequence", value: "1001", note: "first byte of payload in this segment" },
      { off: 42, len: 4, name: "acknowledgement", value: "2001", note: "next byte expected from the peer" },
      { off: 46, len: 2, name: "data offset / flags", value: "0x8018", note: "header 8 × 4 = 32 bytes; PSH + ACK" },
      { off: 48, len: 2, name: "window", value: "2048", note: "raw value — the scale factor was negotiated in the handshake" },
      { off: 50, len: 2, name: "checksum", value: "0x…", note: "covers header, payload and a pseudo-header" },
      { off: 52, len: 2, name: "urgent pointer", value: "0", note: "unused when URG is clear" },
      { off: 54, len: 12, name: "options", value: "NOP, NOP, TS val/ecr", note: "timestamps for RTT measurement and duplicate rejection" },
    ],
  },
  {
    id: "payload", name: "payload", bytes: 24, colour: "#94a3b8",
    blurb: "Opaque to the network — and here, encrypted.",
    fields: [
      { off: 66, len: 24, name: "application data", value: "24 bytes", note: "port 443, so this is TLS. The frame is visible; the contents are not." },
    ],
  },
];

export function captureFrame() {
  const wrap = el("div");

  const line = el("div");
  line.className = "cap-line";
  line.textContent = CAP_LINE;

  const bar = el("div");
  bar.className = "cap-bar";
  const detail = el("div");
  detail.className = "cap-detail";

  const total = CAP_REGIONS.reduce((a, r) => a + r.bytes, 0);

  const show = (region) => {
    const rows = region.fields
      .map(
        (f) =>
          `<tr><td>${f.off}</td><td>${f.len}</td><td style="color:var(--text)">${f.name}</td>` +
          `<td style="color:${region.colour}">${f.value}</td><td>${f.note}</td></tr>`
      )
      .join("");
    detail.innerHTML =
      `<div class="cap-detail-head" style="color:${region.colour}">${region.name} · ${region.bytes} bytes</div>` +
      `<div class="cap-blurb">${region.blurb}</div>` +
      `<table class="dt" style="margin-bottom:0"><thead><tr><th>off</th><th>len</th><th>field</th><th>value</th><th>what it means</th></tr></thead><tbody>${rows}</tbody></table>`;
  };

  CAP_REGIONS.forEach((r) => {
    const seg = el("button");
    seg.className = "cap-seg";
    seg.style.width = (r.bytes / total) * 100 + "%";
    seg.style.borderColor = r.colour + "88";
    seg.style.background = r.colour + "18";
    seg.innerHTML = `<span style="color:${r.colour}">${r.name}</span><span class="cap-seg-b">${r.bytes} B</span>`;
    seg.addEventListener("click", () => {
      bar.querySelectorAll(".cap-seg").forEach((x) => x.classList.remove("on"));
      seg.classList.add("on");
      show(r);
    });
    bar.append(seg);
  });

  // byte ruler
  const ruler = el("div");
  ruler.className = "cap-ruler";
  for (let i = 0; i < total; i += 10) {
    const t = el("span");
    t.textContent = i;
    t.style.left = (i / total) * 100 + "%";
    ruler.append(t);
  }

  wrap.append(line, bar, ruler, detail);
  bar.firstChild.classList.add("on");
  show(CAP_REGIONS[0]);
  return wrap;
}


/* ================================================================== */
/* 6. Read the capture line, token by token                            */
/* ================================================================== */
const READ_TOKENS = [
  { t: "12:00:00.000001", n: 1, kind: "meta", note: "Capture timestamp. Added by tcpdump — it is <b>not on the wire</b>." },
  { t: "02:00:00:00:00:0a", n: 2, kind: "eth", note: "Source MAC. tcpdump prints it <b>first</b>, although the frame carries destination first.", bytes: "6–11" },
  { t: ">", sep: true, note: "Separator meaning “from … to …”. Applies to both MACs and later to the IP pair." },
  { t: "02:00:00:00:00:01", n: 3, kind: "eth", note: "Destination MAC — the <b>next hop</b> (your router), not the far server.", bytes: "0–5" },
  { t: ",", sep: true },
  { t: "ethertype IPv4 (0x0800)", n: 4, kind: "eth", note: "What is inside the frame. 0x0800 = IPv4; 0x86DD would be IPv6; 0x8100 a VLAN tag.", bytes: "12–13" },
  { t: ",", sep: true },
  { t: "length 90", n: 5, kind: "meta", note: "Whole frame on the wire, header included. Note the IP header will say 76 — the 14-byte Ethernet wrapper is not counted there.", bytes: "0–89" },
  { t: ":", sep: true },
  { t: "192.0.2.10", n: 6, kind: "ip", note: "Source IP — end to end, and unchanged by every router on the path.", bytes: "26–29" },
  { t: ".49152", n: 7, kind: "tcp", note: "Source port. The dot separates IP from port. 49152+ means ephemeral — picked by the client.", bytes: "34–35" },
  { t: ">", sep: true },
  { t: "198.51.100.20", n: 8, kind: "ip", note: "Destination IP — the far host. Test range 198.51.100.0/24 is reserved for documentation.", bytes: "30–33" },
  { t: ".443", n: 9, kind: "tcp", note: "Destination port. 443 = HTTPS, so the payload will be TLS and unreadable.", bytes: "36–37" },
  { t: ":", sep: true },
  { t: "Flags [P.]", n: 10, kind: "tcp", note: "TCP flags. <b>P</b> = PSH (deliver now), <b>.</b> = ACK. You may also see S (SYN), F (FIN), R (RST).", bytes: "46" },
  { t: ",", sep: true },
  { t: "seq 1001:1025", n: 11, kind: "tcp", note: "Sequence range. The difference — 24 — is exactly the payload length at the end of the line.", bytes: "38–41" },
  { t: ",", sep: true },
  { t: "ack 2001", n: 12, kind: "tcp", note: "Next byte this side expects from the peer.", bytes: "42–45" },
  { t: ",", sep: true },
  { t: "win 2048", n: 13, kind: "tcp", note: "Receive window, raw. The scale factor was negotiated in the handshake, which this capture never saw.", bytes: "48–49" },
  { t: ",", sep: true },
  { t: "options [nop,nop,TS val 100000 ecr 99999]", n: 14, kind: "tcp", note: "TCP options: two NOPs for alignment, then timestamps (RFC 7323) for RTT measurement. This is why the TCP header is 32 bytes, not 20.", bytes: "54–65" },
  { t: ",", sep: true },
  { t: "length 24", n: 15, kind: "tcp", note: "Payload bytes in this segment. Opaque to the network, and encrypted here.", bytes: "66–89" },
];

const KIND_COLOUR = { meta: "#5d6b80", eth: "#6cc2ff", ip: "#3ce8a4", tcp: "#ffb648" };

export function readCapture() {
  const wrap = el("div");

  const line = el("div");
  line.className = "cap-read";

  const legend = el("div");

  const rows = READ_TOKENS.filter((tok) => tok.n);

  const paintLegend = (active) => {
    legend.innerHTML =
      `<table class="dt" style="margin-bottom:0"><thead><tr><th>#</th><th>token</th><th>bytes</th><th>how to read it</th></tr></thead><tbody>` +
      rows
        .map((r) => {
          const c = KIND_COLOUR[r.kind] || "#94a3b8";
          const on = active === r.n;
          return `<tr style="${on ? "background:rgba(255,255,255,.04)" : ""}">` +
            `<td style="color:${c}">${r.n}</td>` +
            `<td style="color:${c};font-family:var(--mono);font-size:11px;white-space:nowrap">${r.t}</td>` +
            `<td style="font-family:var(--mono);font-size:10px;color:var(--text-faint)">${r.bytes || "—"}</td>` +
            `<td>${r.note}</td></tr>`;
        })
        .join("") +
      `</tbody></table>`;
  };

  READ_TOKENS.forEach((tok, i) => {
    if (tok.sep) return;
    const group = el("span");
    group.className = "cap-group";
    const b = el("span");
    b.className = "cap-tok";
    const c = KIND_COLOUR[tok.kind] || "#94a3b8";
    b.style.color = c;
    b.style.borderColor = c + "55";
    b.innerHTML = `${tok.t}<sup style="color:${c}">${tok.n}</sup>`;
    b.addEventListener("mouseenter", () => paintLegend(tok.n));
    b.addEventListener("click", () => {
      line.querySelectorAll(".cap-tok").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      paintLegend(tok.n);
    });
    group.append(b);
    const next = READ_TOKENS[i + 1];
    if (next && next.sep) {
      const sep = el("span");
      sep.className = "cap-tok-sep";
      sep.textContent = next.t;
      group.append(sep);
    }
    line.append(group);
  });

  paintLegend(null);
  wrap.append(line, legend);
  return wrap;
}


/* ================================================================== */
/* 7. Declarative topology diagram (spec comes from the fig block)     */
/* ================================================================== */
const TOPO_KIND = {
  ns:     { fill: "#131b29", stroke: "#6cc2ff", text: "#9fc4ea" },
  host:   { fill: "#131b29", stroke: "#3ce8a4", text: "#a8e8cf" },
  sw:     { fill: "#1a1720", stroke: "#ffb648", text: "#f0cf9a" },
  router: { fill: "#131b29", stroke: "#b39dff", text: "#cfc2f5" },
  cloud:  { fill: "#12161d", stroke: "#5d6b80", text: "#9aa8ba" },
};

export function topo(block) {
  const spec = (block && block.spec) || { nodes: [], links: [] };
  const wrap = el("div");
  const W = 660, H = 236;
  const s = svg(W, H);
  s.append(frame(W, H));

  const byId = Object.fromEntries(spec.nodes.map((n) => [n.id, n]));
  const NW = 104, NH = 46;

  (spec.links || []).forEach((l) => {
    const a = byId[l[0]], b = byId[l[1]], label = l[2];
    if (!a || !b) return;
    s.append(mk("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#2b3a52", "stroke-width": 1.8 }));
    if (label) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      s.append(mk("rect", { x: mx - label.length * 3 - 6, y: my - 9, width: label.length * 6 + 12, height: 16, rx: 4, fill: "#0a0e15" }));
      s.append(txt(mx, my + 3, label, { anchor: "middle", fill: "#5d6b80", size: 8.5 }));
    }
  });

  spec.nodes.forEach((n) => {
    const k = TOPO_KIND[n.kind] || TOPO_KIND.ns;
    const dashed = n.kind === "ns" || n.kind === "cloud";
    const r = mk("rect", {
      x: n.x - NW / 2, y: n.y - NH / 2, width: NW, height: NH, rx: 8,
      fill: k.fill, stroke: k.stroke, "stroke-width": 1.4,
    });
    if (dashed) r.setAttribute("stroke-dasharray", "5 4");
    s.append(r);
    s.append(txt(n.x, n.y - 2, n.label, { anchor: "middle", fill: k.text, size: 10.5 }));
    if (n.sub) s.append(txt(n.x, n.y + 14, n.sub, { anchor: "middle", fill: "#5d6b80", size: 8 }));
  });

  if (spec.observe) {
    s.append(txt(20, H - 14, "watch: " + spec.observe, { fill: "#ffb648", size: 9.5 }));
  }
  if (spec.legend) {
    s.append(txt(W - 20, H - 14, spec.legend, { anchor: "end", fill: "#3d4a5e", size: 9 }));
  }

  wrap.append(s);
  return wrap;
}


/* ================================================================== */
/* 8. PHY chain: what each encoding stage costs                        */
/* ================================================================== */
export function phyChain() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const b66 = el("button", { class: "ctl on" }, "64b/66b framing");
  const bFec = el("button", { class: "ctl on" }, "FEC · RS(544,514)");
  bar.append(b66, bFec);

  let use66 = true, useFec = true;
  const L = 200; // Gb/s on the wire, per lane

  const rail = el("div", { class: "phy-rail" });
  const kv = el("div", { class: "kv-grid" });
  const verdict = el("div", { class: "verdict pass" });

  function draw() {
    rail.innerHTML = "";
    const stages = [{ name: "MAC frame", sub: "what the switch hands down", colour: "#3ce8a4" }];
    if (use66) stages.push({ name: "64b/66b", sub: "+3.125%", colour: "#6cc2ff", cost: "2-bit sync header every 64 bits" });
    stages.push({ name: "scramble", sub: "+0%", colour: "#8a9bb5", cost: "LFSR whitening — no bits added" });
    if (useFec) stages.push({ name: "RS(544,514)", sub: "+5.51%", colour: "#ffb648", cost: "30 parity symbols per codeword" });
    stages.push({ name: "PAM4", sub: "÷2", colour: "#b39dff", cost: "2 bits per symbol → 100 Gbaud" });
    stages.push({ name: "light", sub: "fibre", colour: "#5d6b80" });

    stages.forEach((st, i) => {
      const box = el("div");
      box.className = "phy-stage";
      box.style.borderColor = st.colour + "66";
      box.innerHTML = `<span style="color:${st.colour};font-size:10.5px">${st.name}</span>` +
        `<span class="phy-sub">${st.sub}</span>`;
      if (st.cost) box.title = st.cost;
      rail.append(box);
      if (i < stages.length - 1) {
        const arrow = el("span");
        arrow.className = "phy-arrow";
        arrow.textContent = "→";
        rail.append(arrow);
      }
    });

    const overhead = (use66 ? 66 / 64 : 1) * (useFec ? 544 / 514 : 1);
    const goodput = L / overhead;
    const pct = (1 / overhead) * 100;
    const baud = L / 2;

    kv.innerHTML = `
      <div class="kv"><div class="k">line rate</div><div class="v">${L}<small> Gb/s</small></div></div>
      <div class="kv"><div class="k">payload goodput</div><div class="v">${goodput.toFixed(1)}<small> Gb/s</small></div></div>
      <div class="kv"><div class="k">efficiency</div><div class="v">${pct.toFixed(1)}<small>%</small></div></div>
      <div class="kv"><div class="k">symbol rate</div><div class="v">${baud}<small> Gbaud</small></div></div>
      <div class="kv"><div class="k">overhead</div><div class="v">${((overhead - 1) * 100).toFixed(2)}<small>%</small></div></div>
      <div class="kv"><div class="k">BER after</div><div class="v">${useFec ? "~1e-15" : "~1e-5"}</div></div>`;

    if (!useFec) {
      verdict.className = "verdict fail";
      verdict.innerHTML =
        "<b>Not viable.</b> At 200 Gb/s with PAM4 the raw bit error rate is around 10<sup>−5</sup>. You need 10<sup>−15</sup>. Dropping bad frames cannot close a gap of ten orders of magnitude — you would lose one frame in a hundred thousand, forever. FEC is not an optimisation here; it is the only reason the link exists.";
    } else if (!use66) {
      verdict.className = "verdict warn";
      verdict.innerHTML =
        "<b>Works, but fragile.</b> Without 64b/66b the receiver has no aligned block boundary and no cheap way to detect a lost lock. The 3.125% buys framing, not just overhead.";
    } else {
      verdict.className = "verdict pass";
      verdict.innerHTML =
        `<b>Nominal.</b> ${pct.toFixed(1)}% of the wire carries your payload; the rest is framing and parity. <b>Line rate is not payload rate</b> — when a datasheet says 1.6 Tb/s, that is ${L} Gb/s × 8 lanes <em>before</em> this ${((overhead - 1) * 100).toFixed(1)}% is removed.`;
    }
  }

  b66.addEventListener("click", () => {
    use66 = !use66;
    b66.classList.toggle("on", use66);
    draw();
  });
  bFec.addEventListener("click", () => {
    useFec = !useFec;
    bFec.classList.toggle("on", useFec);
    draw();
  });

  wrap.append(bar, rail, kv, verdict);
  draw();
  return wrap;
}


/* ================================================================== */
/* 9. Crossbar contention: N wires, N x N pairs                        */
/* ================================================================== */
const XB_PKTS = [
  { id: "p1", in: 1, out: 2 },
  { id: "p2", in: 2, out: 3 },
  { id: "p3", in: 3, out: 2 },
];

export function crossbar() {
  const wrap = el("div");
  const bar = el("div", { class: "ctl-row" });
  const next = el("button", { class: "ctl on" }, "Next time slot →");
  const reset = el("button", { class: "ctl" }, "Reset");
  bar.append(next, reset);

  const grid = el("div", { class: "xb" });
  const readout = el("div", { class: "verdict warn" });
  let slot = 0;
  const delivered = new Set();

  const servedIn = (s) => (s === 0 ? ["p1", "p2"] : ["p3"]);

  function draw() {
    grid.innerHTML = "";
    const served = servedIn(slot);
    served.forEach((id) => delivered.add(id));

    grid.append(el("div"));
    for (let o = 0; o < 4; o++) grid.append(el("div", { class: "xb-h" }, "out " + o));

    for (let i = 0; i < 4; i++) {
      grid.append(el("div", { class: "xb-h" }, "in " + i));
      for (let o = 0; o < 4; o++) {
        const cell = el("div", { class: "xb-cell" });
        const pkt = XB_PKTS.find((p) => p.in === i && p.out === o);
        if (pkt && delivered.has(pkt.id)) {
          cell.classList.add("s");
          cell.textContent = "sent";
        } else if (pkt) {
          cell.classList.add("q");
          cell.textContent = "waiting";
        } else {
          cell.textContent = "·";
        }
        grid.append(cell);
      }
    }

    if (slot === 0) {
      readout.className = "verdict warn";
      readout.innerHTML =
        "<b>Slot 0.</b> Two packets can be delivered — <b>in 1 → out 2</b> and <b>in 2 → out 3</b>. " +
        "The third packet wants <b>out 2</b> as well, and out 2 has one wire. It has already arrived, so it cannot simply vanish: the switch <b>holds it</b> until out 2 is free. That holding is a buffer.";
    } else {
      readout.className = "verdict pass";
      readout.innerHTML =
        "<b>Slot 1.</b> Out 2 is free again, so the waiting packet finally goes. Nothing was lost — it was <b>delayed by 1 slot</b>. Every queue in a switch is this situation, repeated at line rate millions of times a second.";
    }
  }

  next.addEventListener("click", () => {
    if (slot === 0) {
      slot = 1;
    } else {
      slot = 0;
      delivered.clear();
    }
    draw();
  });
  reset.addEventListener("click", () => {
    slot = 0;
    delivered.clear();
    draw();
  });

  wrap.append(bar, grid, readout);
  draw();
  return wrap;
}

export const LAB_WIDGETS = { collisionCounters, hexLayers, netemDelay, asPath, captureFrame, readCapture, topo, phyChain, crossbar };
