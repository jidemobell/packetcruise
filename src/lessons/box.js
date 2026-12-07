// Part II½ — Inside the box. The mechanism the earlier lessons skipped:
// where a decision physically happens, and what it costs.
export default [
  {
    id: "fabric",
    part: "box",
    title: "Inside the box: the switching fabric",
    subtitle: "A crossbar, contention, and why queues have to be virtual.",
    blocks: [
      { t: "from", prev: "a switch decides frame by frame", now: "what it decides <em>with</em>, inside the box" },
      { t: "lead", html: "&ldquo;Learn, forward, flood, filter&rdquo; describes <em>behaviour</em>. The machinery underneath is a <b>crossbar</b>: a grid with a wire from every input to every output, and a switch at each crossing." },
      { t: "p", html: "Count the wires. Each input port has <b>one</b> wire coming in. Each output port has <b>one</b> wire going out. So in any single time slot, each input can send <b>one</b> packet and each output can receive <b>one</b> packet — even though the grid offers N × N possible pairings. That is what <b>time-shared</b> means: the crossbar keeps re-choosing which pairs are connected, slot after slot, and the total delivered per slot is N, not N²." },
      { t: "p", html: "Now the part that causes every buffer ever built. Suppose input 1 and input 3 <em>both</em> hold a packet for output 2, in the same slot. Output 2 has one wire, so it can carry one of them. The other packet has already arrived — it cannot be un-arrived — so the switch has to <b>keep it somewhere</b> until a later slot when output 2 is free." },
      { t: "p", html: "That &ldquo;keep it somewhere&rdquo; is the buffer. Not a design choice, not generosity: <b>contention is arithmetic</b>, and the arithmetic forces storage." },
      { t: "fig", kind: "crossbar", caption: "Three packets, four outputs. Press <b>Next time slot</b>: watch the packet aimed at out 2 wait one slot, then go. That one-slot wait is what memory in a switch is <em>for</em>." },
      { t: "fig", kind: "fabric", caption: "Toggle <b>virtual output queues</b> and advance time. With one FIFO per input, a blocked head stalls everything behind it. With a queue per input/output pair, each packet only waits for its own output." },
      { t: "p", html: "The naive fix — one FIFO per input — suffers <b>head-of-line blocking</b>: a packet bound for a busy output blocks the packets behind it that are bound for free outputs. Throughput collapses to roughly 58% under uniform random traffic. The standard fix is <b>virtual output queues</b>: a separate queue for every input/output pair, so a packet is only ever stuck behind packets with the same destination." },
      { t: "p", html: "VOQ costs memory and bookkeeping — N² queues, so a 64-port switch needs 4096 of them. It is the reason real switch ASICs are dominated by queue managers and schedulers rather than by raw crossbar silicon." },
      { t: "key", label: "The mechanism behind the wall", html: "A switch is a <b>time-shared resource reacting to arrivals</b>. Contention forces buffering, buffering forces memory, and memory at 1.6 Tb/s forces the 20 GB number. Part V's entire argument descends from this one sentence." },
      { t: "note", label: "And that is the edge's move", html: "If contention is the origin of buffering, then <b>removing contention removes the buffer</b>. Scheduling upstream does exactly that: no two bursts ever want the same output in the same slot, because the schedule was computed before they were sent." },
    ],
  },
  {
    id: "queuing",
    part: "box",
    title: "Queuing: why buffers are not generosity",
    subtitle: "Utilisation is a cliff, not a slope.",
    blocks: [
      { t: "lead", html: "The intuitive move is to add buffer &ldquo;for safety&rdquo;. Queueing theory says the opposite: as utilisation approaches 100%, the buffer you need grows <b>without bound</b>." },
      { t: "fig", kind: "queuing", caption: "Drag the utilisation slider. The mean queue length for a simple M/D/1 queue is ρ² / 2(1−ρ) — small at 50%, catastrophic at 99%." },
      { t: "table", head: ["Utilisation ρ", "Mean queue (packets)", "vs ρ = 0.5"], rows: [
        ["0.50", "0.25", "1×"],
        ["0.70", "0.82", "3.3×"],
        ["0.90", "4.05", "16×"],
        ["0.99", "49.0", "196×"],
      ] },
      { t: "key", label: "The design rule", html: "Buffer depth is a function of the <b>load you choose to run at</b>, not of how much traffic exists. Design for 70% utilisation and buffers are modest. Design for 95% and no buffer is enough &mdash; you get either loss or latency, and both are failures." },
                  { t: "fig", kind: "netemDelay", caption: "What <code>tc qdisc add ... netem delay</code> does to the path. Drag the slider and watch the round trip double." },

      { t: "fig", kind: "topo", caption: "The path the queuing lab creates. <code>tc</code> inserts a delay <b>inside the VM's interface</b>, so every packet waits there — outbound and inbound both pay it.", spec: {
        nodes: [
          { id: "y", label: "you", sub: "ping", x: 84, y: 118, kind: "host" },
          { id: "q", label: "qdisc", sub: "netem 100 ms", x: 268, y: 118, kind: "sw" },
          { id: "w", label: "eth0", sub: "VM uplink", x: 440, y: 118, kind: "host" },
          { id: "f", label: "1.1.1.1", sub: "far end", x: 590, y: 118, kind: "cloud" },
        ],
        links: [["y", "q", "packet"], ["q", "w", "+100 ms"], ["w", "f", "internet"]],
        observe: "tc -s qdisc show dev eth0",
        legend: "queue inserted in the path",
      } },
{ t: "lab", title: "Build a queue and watch latency appear", need: "Linux VM",
        layer: "L2",
        setup: [
          { cmd: "brew install lima && limactl start default", note: "Required — <code>tc</code> is a Linux tool." },
          { cmd: "limactl shell default", note: "Run the lab inside the VM; leave with <code>exit</code>." },
        ],
        setupNote: "Do this one after the CAM lab — you already have the VM.",
        steps: [
          { cmd: "ping -c 3 1.1.1.1", note: "Baseline round-trip time. Note the average." },
          { cmd: "sudo tc qdisc add dev eth0 root netem delay 100ms", note: "Insert an artificial queue of 100 ms in front of the interface." },
          { cmd: "ping -c 3 1.1.1.1", note: "RTT jumps to roughly <b>200 ms</b> — 100 ms each way through the queue you just built." },
          { cmd: "tc -s qdisc show dev eth0", note: "Statistics: how many packets the queue held, and how many it dropped." },
          { cmd: "sudo tc qdisc del dev eth0 root", note: "<b>Clean up.</b> Leave it in place and your VM stays slow." },
        ],
        out: "rtt min/avg/max/mdev = 200.104/200.418/200.902/0.331 ms",
        warn: "That is queuing made physical. Now imagine the queue is fixed in size and the arrival rate approaches the service rate — the depth you need climbs without limit, which is exactly what the slider above shows." },
{ t: "note", label: "Which is the scheduled fabric's trick", html: "A queueing switch <b>reacts</b> to ρ. A scheduled fabric <b>sets</b> ρ by admitting only what fits the schedule. That is why its buffer collapses from 20 GB to 200 KB: it never operates near the cliff, so it never needs the depth." },
    ],
  },
];
