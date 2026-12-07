# Packet Cruise

**From a hub to a terabit fabric — 32 lessons, each one the reason the next exists.**

An interactive study path for network engineering that starts with the voltage on a wire, ends
at a bufferless scheduled 1.6 Tb/s optical fabric, and finishes on a bench where you test
whether the idea survives the arithmetic. No framework, no dependencies, no build step.

---

## Run it

```bash
npm run dev          # or: node server.mjs
# → http://localhost:5173
```

Requires Node 18+. There is nothing to install.

> **Port warning:** use a port the browser will actually load. Chrome and Firefox block a list
> of "unsafe" ports — including **514** (rsh), 6000, 6665–6669 and others — with
> `ERR_UNSAFE_PORT`, and the page will appear to be broken when it is not. 5173 is safe.
> Override with `PORT=8080 node server.mjs` if you need to.

## Deploy it

Any static host works, because the app is plain HTML + ES modules.

```bash
vercel            # from this folder; no build command needed
```

`vercel.json` is already set up with `cleanUrls`. Routing is hash-based, so no rewrites are
required.

---

## The path

| Part | Lessons | What it establishes |
|---|---|---|
| **I — The Wire** | 1–5 | Signals, the hub and its collision point, connectors and media, line coding and FEC, the Ethernet frame |
| **II — The Switch** | 5–7 | Learn / forward / flood / filter, the CAM table, why the OSI model exists |
| **II½ — Inside the box** | 9–10 | The crossbar and head-of-line blocking, queueing theory |
| **III — Intent** | 11–13 | Unicast / multicast / broadcast, what payloads need, encapsulation |
| **IV — Scale** | 14–19 | VLANs, routers, routing protocols (RIP/OSPF/EIGRP/IS-IS), internet routing, DNS, NAT |
| **V — The Edge** | 19–24 | The three walls, the widening estate, the bufferless fabric, the preamble, open problems, how to explore |
| **VI — The Bench** | 25–28 | Close the budget, run a scheduler, kill tests, the scoreboard |

The connective tissue is causal. Each part carries a `because` clause, and the switch lesson
contains a `problem → device` chain where every device's *leaves* line is the specification for
the next one.

Part II½ exists because the course originally *hand-waved how a switch moves a packet internally*
— and without that mechanism, the "20 GB buffer" number in Part V looks arbitrary instead of
derived. Part VI exists because a claim you cannot compute is not a claim.

---

## Structure

```
project/
├── index.html            app shell
├── server.mjs            zero-dependency static server (dev)
├── vercel.json           static deploy config
└── src/
    ├── styles.css        design system + widget styles
    ├── main.js           hash router, sidebar, progress, block renderer
    ├── dom.js            shared 12-line element helper
    ├── widgets.js        interactive diagrams (registry + physics/switch widgets)
    ├── widgets-vis.js    Part I–IV visuals (waveform, duplex, CAM, VLAN, LPM, DNS, NAT)
    ├── widgets-labs.js   visuals for the labs (counters, hex layers, netem, AS path)
    ├── widgets-bench.js  bench widgets (fabric, FEC, queueing, budget, scheduler, kill tests, prior art)
    └── lessons/
        ├── index.js      parts + lesson registry (ordering lives here)
        ├── wire.js       Part I
        ├── switch.js     Part II
        ├── box.js        Part II½
        ├── intent.js     Part III
        ├── scale.js      Part IV
        ├── edge.js       Part V
        └── bench.js      Part VI
```

Progress is stored in `localStorage` under `packetcruise.progress.v1`. Checklist state is
separate, under `pc-checklist-v1`. Nothing leaves the browser.

---

## Adding a lesson

Append an object to the relevant file in `src/lessons/`. Order in the file is order in the course.

```js
{
  id: "my-lesson",          // unique, used in the URL (#/l/my-lesson)
  part: "bench",            // wire | switch | box | intent | scale | edge | bench
  title: "…",
  subtitle: "…",
  blocks: [ /* see below */ ],
}
```

### Block types

| `t` | Fields | Renders |
|---|---|---|
| `lead` | `html` | Large intro paragraph |
| `p` | `html` | Paragraph |
| `key` | `html`, `label?` | Highlighted key-idea box |
| `note` | `html`, `label?` | Dashed aside / misconception |
| `ul` / `ol` | `items: string[]` | List |
| `table` | `head: string[]`, `rows: string[][]` | Data table |
| `code` | `text` | Monospace block |
| `from` | `prev`, `now` | Hand-off bar showing what the previous lesson established and what this one does |
| `fig` | `kind`, `caption`, `spec?` | Interactive widget (`spec` drives `topo` diagrams) |
| `lab` | `title`, `need`, `setup[]`, `setupTitle?`, `setupNote?`, `steps[]`, `out?`, `warn?` | Terminal lab: prerequisites, copy-able commands, expected output, caveat |

### Widgets

Registered in `WIDGETS` (`src/widgets.js` merges `BENCH_WIDGETS` from `src/widgets-bench.js`):

`hubSwitch` · `waveform` · `duplex` · `media` · `lightpath` · `frame` · `vlanTag` · `camTable` · `camLookup` ·
`osi` · `problemChain` · `addressModes` · `encaps` · `lpm` · `dnsTree` · `natRewrite` · `preambleScale` · `qos` · `radix` · `domains` · `collisionCounters` · `hexLayers` · `netemDelay` · `asPath` · `captureFrame` · `readCapture` · `topo` · `phyChain` · `crossbar` · `igmpJoin` · `loopStorm` · `countToInfinity` ·
`walls` · `slots` · `checklist` · `fabric` · `fec` · `queuing` · `budget` · `scheduler` ·
`killtests` · `prior`

To add one, export a function that returns an `HTMLElement` and register it.

### Cross-references

Never hardcode a lesson number. Use the token form, which resolves at render time:

```js
"…as we saw in {{L:frame}}…"   →   "…as we saw in lesson 4…"
```

---

## Labs

Twelve lessons ship a **terminal lab**: a **Before you start** box listing what to install,
real commands with copy buttons, expected output, and a caveat. The full toolkit guide lives at
`#/setup` (also linked from the sidebar and from every lab header).

Labs are tiered so you can start with nothing installed, and the setup page ends with a
generated index of every lab and what it needs.

| Lab | Lesson | Needs |
|---|---|---|
| Port speed and duplex | 1 | nothing |
| Collisions on your link | 3 | nothing |
| Watch a real frame | 4 | sudo |
| Grow a forwarding table | 5 | nothing |
| **See a CAM table for real** | 6 | nothing → optional VM |
| Build a queue, watch latency appear | 10 | Linux VM |
| See the layers in hex | 13 | sudo |
| Tag a frame, split a domain | 14 | Linux VM |
| Watch TTL do its job | 15 | nothing |
| Which network carries your packets | 16 | nothing |
| Walk the DNS tree | 17 | nothing |
| Prove you are behind NAT | 18 | nothing |

| Tier | Tooling | What it shows |
|---|---|---|
| **0 — built in** | `arp`, `tcpdump -e`, `netstat -rn`, `route -n get`, `traceroute`, `dig +trace`, `ifconfig` | MAC headers on the wire, the forwarding/routing tables, TTL decrement, the DNS delegation walk, real duplex state |
| **1 — one brew install** | `tshark` | Field extraction: `tshark -e eth.src -e eth.dst -T fields` is the CAM input as CSV |
| **2 — free Linux VM** | `lima` + `ip netns` / `veth` / `bridge` | A real switch: `bridge fdb show` **is** a CAM table, `bridge vlan show` **is** VLAN isolation |

The macOS caveat: network namespaces are a Linux kernel feature, so tier 2 needs a VM. GNS3 is
free — what costs money is the proprietary IOS images, and you do not need them to demonstrate
any concept in this course.

---

## Design notes

- **Zero dependencies.** No build, no `node_modules`, no framework.
- **One live visual per lesson** — 42 of them, spread across all seven parts. Static diagrams where a diagram is enough;
  interaction where a concept only lands by moving it.
- **Every number is stated and computable.** 2.38 Gpps, 9.5 %, 152 Gb/s, 200 m of fibre per
  microsecond, ρ²/2(1−ρ). The bench exists so a reader can reproduce the arithmetic instead of
  trusting it.
