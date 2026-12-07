// Part VII — Prior art. The section that keeps you from reinventing 2003.
export default [
  {
    id: "tried",
    part: "prior",
    title: "What has been tried, and why it stalled",
    subtitle: "There is a graveyard here, and your idea is standing in it.",
    blocks: [
      { t: "from", prev: "a bench that produces numbers", now: "who already walked this road" },
      { t: "lead", html: "Before claiming novelty, walk the graveyard. Optical packet switching is a <b>thirty-year research field</b>, and the idea of reserving a path before sending data has a name and a literature." },
      { t: "p", html: "<b>Optical packet switching (OPS)</b> was pursued hard from the 1990s: route packets entirely in the optical domain, avoiding electronics at every hop. European projects such as <b>IRIS</b> and <b>NEPHELE</b> built testbeds; several university groups built data-centre prototypes. None became products." },
      { t: "p", html: "<b>Optical burst switching (OBS)</b> then attacked the same problem at a coarser granularity: aggregate packets into bursts, send a small <b>control burst ahead</b> to reserve the path, and let the data follow. The reservation schemes were called <b>JET</b> (Just Enough Time) and <b>JIT</b> (Just In Time)." },
      { t: "key", label: "The uncomfortable part", html: "<b>Tell-and-go is not new.</b> OBS invented it around 2000: a control message reserves the path, the data rides behind it, and the fabric never parses the payload. If you claim to have invented that, a reviewer will stop reading." },
      { t: "fig", kind: "prior", caption: "Six blockers. Three were genuinely fatal, two have been changed by time, and <b>two are still open</b> — including the one that decides your design." },
      { t: "p", html: "Why did OBS die commercially, if the idea was sound? Because <b>electronic switching kept doubling</b>. Every generation of merchant silicon absorbed the problem OBS was invented to solve, at lower cost and with far better tooling. The research did not fail; the competition simply improved faster." },
      { t: "note", label: "The lesson that should shape your claim", html: "OPS and OBS were not wrong about the destination. They were early, and they were coarse. Your job is not to re-propose them — it is to state precisely <b>what changed</b> since." },
    ],
  },
  {
    id: "competes",
    part: "prior",
    title: "What competes today",
    subtitle: "Four live approaches, each attacking a different wall.",
    blocks: [
      { t: "lead", html: "The field did not stop in 2010 — it split. Four approaches are active today, and each one attacks a different wall from Part V. Knowing which wall each one leaves standing is the whole game." },
      { t: "table", head: ["Approach", "Attacks", "Leaves standing"], rows: [
        ["<b>Co-packaged optics</b> (CPO)", "The <b>wire wall</b> — optics moved next to the ASIC, cutting energy per bit", "Packet wall, memory wall. Bandwidth improves; buffering is untouched."],
        ["<b>Optical circuit switching</b> (e.g. Apollo-class)", "Elephant flows — whole wavelengths or fibres switched for seconds", "Granularity. Circuits are far too coarse for per-packet or per-burst scheduling."],
        ["<b>Deep-buffer cell fabrics</b>", "The <b>memory wall</b> — off-chip buffers, cells sprayed across stages", "Determinism. Deep buffers buy tolerance by adding load-dependent latency."],
        ["<b>Merchant switching silicon</b>", "Everything, incrementally, by doubling", "All three walls eventually. It is the baseline you must beat on one axis."],
      ] },
      { t: "p", html: "Note the pattern: CPO makes the pipe cheaper, OCS makes the pipe wider, deep buffers make the pipe more forgiving. None of them makes the pipe <b>predictable</b>. That is the empty seat." },
      { t: "key", label: "The gap in one sentence", html: "No shipping device attacks the memory wall by <b>removing the buffer</b> rather than enlarging it — and none offers <b>zero-jitter, packet-granular delivery at terabit port rates</b>. That is the only claim worth defending." },
      { t: "note", label: "Why &ldquo;faster&rdquo; is the wrong pitch", html: "Every competitor is faster than last year. Speed is not a differentiator; it is a treadmill. <b>Determinism</b> is a property none of them can add by doubling — it requires a different scheduling model." },
    ],
  },
  {
    id: "delta",
    part: "prior",
    title: "Where your novelty actually is",
    subtitle: "Narrower than you think — which is exactly why it is defensible.",
    blocks: [
      { t: "lead", html: "Five claims usually get made about this device. Only two survive a literature check, and the defensible one is a <b>combination plus an operating point</b>, not an invention." },
      { t: "table", head: ["Claim", "Verdict"], rows: [
        ["&ldquo;Reserve the path before sending — tell-and-go&rdquo;", "Prior art. OBS JET/JIT, ~2000. Cite it."],
        ["&ldquo;Use fibre as the buffer&rdquo;", "Prior art. Delay-line buffering is standard in OPS literature."],
        ["&ldquo;Zero packet buffer in the data path&rdquo;", "<b>Partially new</b> — the point is that it is now <em>sufficient</em>, because scheduling removed the statistical need."],
        ["&ldquo;Deterministic, zero-jitter delivery at 1.6 Tb/s ports&rdquo;", "<b>New operating point.</b> Nobody has demonstrated this combination."],
        ["&ldquo;A new switching mechanism&rdquo;", "No. And claiming it will cost you credibility."],
      ] },
      { t: "key", label: "The defensible claim", html: "Not <em>&ldquo;a bufferless optical switch&rdquo;</em> — that is 2003. Rather: <b>&ldquo;a bufferless scheduled fabric operating at 1.6 Tb/s port rates with µs-scale slots and deterministic latency&rdquo;</b>, which is only now possible because coherent optics, 200 G lanes, and edge-computed scheduling arrived together." },
      { t: "ol", items: [
        "<b>State the delta explicitly.</b> &ldquo;OBS used ms bursts and 10 G ports; this uses 100 ns slots and 1.6 T ports. The scheduling problem is therefore 100× harder and qualitatively different.&rdquo;",
        "<b>Concede the prior art.</b> Naming the lineage makes the remaining novelty credible instead of looking like ignorance.",
        "<b>Publish the number that decides it.</b> Burst-mode settling at 200 G/lane. Nobody has it. That measurement is your contribution even if the device fails.",
      ] },
      { t: "note", label: "How a reviewer kills this", html: "Not by disagreeing about optics — by saying <em>&ldquo;this is OBS with bigger numbers&rdquo;</em>. Your entire defence is a measurement that shows the bigger numbers change the problem, plus a schedule that demonstrably converges inside a slot at that rate." },
    ],
  },
];
