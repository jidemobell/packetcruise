// Part VI — The Bench. Stop reading, start computing.
export default [
  {
    id: "budget",
    part: "bench",
    title: "Close the budget",
    subtitle: "Three sliders decide whether the device exists.",
    blocks: [
      { t: "from", prev: "three walls, all hit at once", now: "the arithmetic that says whether they can be beaten" },
      { t: "lead", html: "Every claim in Part V reduces to a handful of numbers. Here they are, live. Move the sliders until the verdict turns red &mdash; that is your design envelope." },
      { t: "fig", kind: "budget", caption: "Settling time must fit <b>inside</b> the slot. Once it does, everything else &mdash; depth, fibre length, scheduler rate &mdash; follows arithmetically." },
      { t: "p", html: "There are exactly two failure modes. Either <b>the receiver cannot settle inside a slot</b>, in which case the burst is over before it is acquired and no amount of engineering downstream helps; or <b>settling eats so much of the slot</b> that you are paying for the preamble twice &mdash; once in settling, once in lost payload." },
      { t: "p", html: "Notice what does <em>not</em> appear in the budget: buffer size. Once the schedule is known, depth is derived from the range of delays you want to offer, not from traffic statistics. That is the whole point." },
            { t: "lab", title: "Compute the budget yourself", need: "python3 · already installed", layer: "design",
        setup: [
          { cmd: "python3 --version", note: "macOS ships one, and you have conda's. Either is fine." },
        ],
        setupNote: "Nothing to install. This is the entire argument as arithmetic.",
        steps: [
          { cmd: `python3 - <<'PY'
T = 1.6e12        # port rate, bit/s
slot = 100e-9     # slot size, seconds
settle = 40e-9    # receiver settling
stages = 4        # binary delay-line stages

depth = 2**stages - 1
burst = T * slot / 8
buf = depth * burst
print("slot burst        :", round(burst/1e3, 1), "KB")
print("buffer depth      :", depth, "slots")
print("buffer in glass   :", round(buf/1e3, 1), "KB")
print("max delay         :", round(depth*slot*1e9), "ns")
print("fibre needed      :", round(depth*slot*2e8), "m")
print("payload efficiency:", round((slot-settle)/slot*100), "%")
print("vs 100 ms buffer  :", round(buf/(T*0.1/8)*100, 4), "%")
PY`, note: "Paste the whole block. Every number in this lesson comes out of it." },
          { cmd: `python3 - <<'PY'
for ns in (40, 50, 60, 80, 100, 200):
    slot = ns * 1e-9
    settle = 40e-9
    eff = (slot - settle) / slot
    print(str(ns).rjust(4), "ns slot ->", str(round(eff*100)).rjust(3) + "%", "#" * round(eff * 30))
PY`, note: "Sweep the slot size. At <b>40 ns the slot equals settling</b> and payload hits zero — a cliff, not a slope." },
        ],
        out: "slot burst        : 20.0 KB\nbuffer depth      : 15 slots\nbuffer in glass   : 300.0 KB\nmax delay         : 1500 ns\nfibre needed      : 300 m\npayload efficiency: 60 %\nvs 100 ms buffer  : 0.0015 %",
        warn: "Change one number at a time. The moment <code>settle &gt; slot</code> the design is dead, and no buffer, scheduler or optic rescues it." },
{ t: "key", label: "The feasibility condition", html: "<b>settling &lt; slot</b>, and then <b>efficiency = (slot − settling) / slot</b>. Everything else in this course is commentary on those two expressions." },
      { t: "note", label: "What to measure first", html: "Settling time. Not bandwidth, not jitter, not buffer &mdash; settling. It is the single number that can kill the design, and it is measurable on one link and one receiver." },
    ],
  },
  {
    id: "scheduler",
    part: "bench",
    title: "A scheduler you can run",
    subtitle: "Request, grant, and the propagation offset nobody mentions.",
    blocks: [
      { t: "lead", html: "A scheduled fabric lives or dies on arbitration. This is a real (if tiny) input-queued crossbar with virtual output queues, resolving contention by <b>maximal matching</b>." },
      { t: "fig", kind: "scheduler", caption: "Press <b>Run arbitration</b>. Green cells are granted this slot, amber are unmatched. Nothing reaches the data path until this step is done." },
      { t: "p", html: "Greedy matching is fast but imperfect: for adversarial traffic it can leave up to half the crossbar idle even when requests exist. Practical fabrics use iterative schemes such as iSLIP, which converge to full throughput for uniform traffic in a few passes. The passes you see in the readout are exactly that idea." },
      { t: "key", label: "Why a slot is a schedulable object", html: "An unmatched request is <b>not lost</b> &mdash; it is re-offered next slot. In a queueing switch that same packet waits in memory, occupying buffer and adding latency. Determinism converts <b>storage</b> into <b>time</b>." },
      { t: "note", label: "The offset everyone forgets", html: "Grants must be issued at <b>absolute arrival time</b>: now + Σ propagation delay over the path, not &ldquo;in&rdquo; one slot. Get that wrong and the burst arrives before its path is configured &mdash; which is the single most likely way to build this device incorrectly." },
    ],
  },
  {
    id: "killtests",
    part: "bench",
    title: "What kills it",
    subtitle: "A deterministic network has no queue to hide behind.",
    blocks: [
      { t: "lead", html: "Statistical switches degrade gracefully: as load rises, queues grow, TCP backs off, and the network bends rather than breaks. A scheduled fabric has no such cushion. Its failure mode is a <b>broken promise</b>." },
      { t: "fig", kind: "killtests", caption: "Raise the load, then kill a laser. The question is whether the <b>slack</b> is larger than the slot-level re-reservation needed to route around the failure." },
      { t: "p", html: "Two tests matter more than any benchmark. First, a <b>load sweep</b>: at what utilisation does the schedule stop being able to place every burst? Second, <b>failure injection</b>: a dead laser invalidates every reservation that passed through it, so recovery is not a reroute of a queue &mdash; it is a re-reservation of a set of slots." },
      { t: "key", label: "The trade determinism makes", html: "You trade <b>buffer depth</b> for <b>slack</b>. That is a good trade when the workload needs bounded latency (AI all-to-all), and a bad one when the workload is bursty and tolerant (bulk transfer). This is the honest limit of the whole idea." },
      { t: "note", label: "The unanswered question", html: "How fast can a 1.6 Tb/s fabric re-converge a schedule around a failed lane? That number does not appear to be published. Until it is, this section is a design study, not a specification." },
    ],
  },
  {
    id: "scoreboard",
    part: "bench",
    title: "The scoreboard",
    subtitle: "Publish the table, not the diagram.",
    blocks: [
      { t: "lead", html: "A device idea earns attention by losing honestly on some axes and winning decisively on one. Here is the comparison you would have to defend." },
      { t: "table", head: ["", "51.2 T merchant switch", "Bufferless scheduled fabric"], rows: [
        ["Capacity per ASIC", "51.2 Tb/s (shipping)", "target 1.6 Tb/s per port; aggregate TBD"],
        ["Ports", "128 × 400G", "8–16 × 1.6T"],
        ["Packet rate at 64 B", "~76 Gpps", "same wire rate, but no per-packet memory access"],
        ["Buffer", "64–128 MB shared on chip", "~200 KB per port, in glass"],
        ["Energy per bit", "~10–20 pJ incl. optics", "same optics, minus SRAM access energy"],
        ["Latency", "µs-scale, load-dependent tail", "<b>deterministic</b>; jitter = 0 by construction"],
        ["Failure mode", "degrades gracefully (queues, backoff)", "breaks a promise; needs slack for re-reservation"],
        ["Maturity", "volume product", "bench experiment"],
      ] },
      { t: "p", html: "Read the table as a research agenda, not a product brief. The wins are real: zero jitter, buffer in glass instead of silicon, and a packet rate that is decoupled from memory bandwidth. The losses are equally real: no graceful degradation, unproven re-convergence, and a hard dependency on burst-mode receiver settling that nobody has published at 1.6 T." },
      { t: "key", label: "How to argue it", html: "Pick the axis you win on &mdash; <b>deterministic latency at terabit port rates</b> &mdash; and concede the rest explicitly. A proposal that claims everything is not credible; one that is 10× better on a single axis and worse elsewhere is." },
      { t: "p", html: "You now have the full path: a bit is a shape, a hub cannot decide, a switch decides per frame, a router decides between domains, and no device so far has escaped the three walls. The last thing left is to measure the one number that says whether the escape is real." },
    ],
  },
];
