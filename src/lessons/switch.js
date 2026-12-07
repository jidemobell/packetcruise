// Part II — The Switch. What one decision per frame buys you, and what it costs.
export default [
  {
    id: "switch",
    part: "switch",
    title: "What a switch actually does",
    subtitle: "Learn, forward, flood, filter. Four verbs, and the collision domain disappears.",
    blocks: [
      { t: "from", prev: "a frame carrying a source and destination MAC", now: "the device that reads them" },
      { t: "lead", html: "A switch does one thing extremely well: it <b>remembers which door each device came through</b>, and then opens only that door." },
      { t: "table", head: ["Action", "When", "What happens"], rows: [
        ["<b>Learn</b>", "Every frame", "Read the source MAC, record <code>MAC → port</code> in the table with a fresh age timer."],
        ["<b>Forward</b>", "Destination known", "Send the frame out exactly one port. This is the win."],
        ["<b>Flood</b>", "Destination unknown or broadcast", "Copy out every other port, hoping someone answers. Also how the table learns new devices."],
        ["<b>Filter</b>", "Destination is on the ingress port", "Drop it. The frame is already where it needs to be."],
      ] },
      { t: "p", html: "Because the switch terminates the shared wire into <b>one private point-to-point link per port</b>, each port becomes its own collision domain. With separate transmit and receive pairs, the link is <b>full duplex</b>: a station can send and receive at the same time, and collisions stop existing." },
      { t: "key", label: "The real gain", html: "N ports × full rate, concurrently. A 48-port 1 Gb/s switch can move 48 Gb/s of aggregate traffic, not 1 Gb/s of shared traffic. That is what &ldquo;standard capacity&rdquo; actually means." },
      { t: "p", html: "<b>Store-and-forward</b> waits for the whole frame, checks the FCS, then forwards &mdash; safe, and required if ports differ in speed. <b>Cut-through</b> starts forwarding after the destination MAC arrives &mdash; lower latency, but it can propagate a corrupt frame. High-speed fabrics increasingly choose cut-through, because latency, not integrity, becomes the scarce resource." },
      { t: "note", label: "What a switch does not fix", html: "A switch shrinks the <b>collision domain</b>. It does not shrink the <b>broadcast domain</b> &mdash; a broadcast frame still floods every port. That unfixed problem becomes VLANs ({{L:vlan}})." },
            { t: "fig", kind: "domains", caption: "Three modes. Collision was solved by the switch; broadcast was <b>not</b> — and VLANs are the answer to the domain that remains." },
      { t: "lab", title: "Grow a forwarding table", need: "built-in · macOS",
        layer: "L2",
        setup: [
          { cmd: "arp -a | head -3", note: "Built in — this is the table the lab is about to grow." },
        ],
        setupNote: "Nothing to install.",
        steps: [
          { cmd: "arp -a | wc -l", note: "How many IP-to-MAC pairs your host knows right now." },
          { cmd: "ping -c 2 $(route -n get default | awk '/gateway/{print $2}')", note: "Talk to the default gateway, so it has to be resolved." },
          { cmd: "arp -a", note: "A new entry appeared. ARP learns IP to MAC; a switch learns MAC to port. Same idea, one layer down." },
        ],
        warn: "The switch's own CAM table lives on the switch, not on your Mac. For that you need the Linux VM lab in {{L:cam}}." },
{ t: "p", html: "This is the pattern for the rest of the course. Every device exists because the previous one <b>solved one problem and left another behind</b>. Once you can name the leftover problem, the next device stops being something to memorise and becomes something you could have invented." },
      { t: "fig", kind: "problemChain", caption: "Each step removes one specific problem and hands the next one forward. <b>Read the &lsquo;leaves&rsquo; line</b> — that is the specification for the next device." },
    ],
  },
  {
    id: "cam",
    part: "switch",
    title: "The CAM table: memory that answers instead of searching",
    subtitle: "Exact-match in one clock, why it ages, and why flooding is an attack surface.",
    blocks: [
      { t: "lead", html: "The address book inside a switch is not a list you scan. It is <b>content-addressable memory</b>: you present a MAC, and the hardware returns a port in a single cycle." },
      { t: "fig", kind: "camTable", caption: "Send frames from the stations and watch the table build. The switch learns from sources, forwards to known destinations, and floods to unknown ones." },
            { t: "fig", kind: "camLookup", caption: "RAM scans; CAM compares everything at once. That difference is the entire reason a switch forwards without a CPU." },
{ t: "p", html: "A normal RAM lookup is <em>address → data</em>. CAM inverts it: <em>data → address</em>, because every entry is compared against the key in parallel in silicon. That is why a 48-port switch can decide at 2.38 Gpps without a CPU, and why CAM is expensive per bit &mdash; parallel comparators cost area and power." },
                  { t: "fig", kind: "topo", caption: "What the lab builds. The <b>bridge is pure layer 2</b> — it is the switch. The IP addresses exist only so there is traffic to switch; they are not what the table records.", spec: {
        nodes: [
          { id: "a", label: "ns a", sub: "10.0.0.1", x: 100, y: 118, kind: "ns" },
          { id: "br", label: "br0", sub: "Linux bridge", x: 330, y: 118, kind: "sw" },
          { id: "b", label: "ns b", sub: "10.0.0.2", x: 560, y: 118, kind: "ns" },
        ],
        links: [["a", "br", "veth-a"], ["br", "b", "veth-b"]],
        observe: "bridge fdb show br br0",
        legend: "dashed = network namespace",
      } },
{ t: "lab", title: "See a CAM table for real", need: "built-in, plus a free Linux VM",
        layer: "L2",
        setup: [
          { cmd: "arp -a", note: "Step 1 works right now, with nothing installed." },
          { cmd: "brew install --cask wireshark", note: "<b>Optional</b> — gives you <code>tshark</code> for field output. If <code>tshark</code> is still not found: <code>sudo ln -sf /Applications/Wireshark.app/Contents/MacOS/tshark /usr/local/bin/tshark</code>" },
          { cmd: "limactl shell default", note: "You already have Lima from the setup guide. Everything below runs <b>inside the VM</b> — a Linux bridge is a kernel feature, not something macOS can create." },
        ],
        setupNote: "Steps 1–2 need nothing. Steps 3 onward need the VM. Full detail in the setup guide.",
        steps: [
          { cmd: "arp -a", note: "The neighbour table — the closest thing macOS has, and the same shape as a MAC table." },
          { cmd: "sudo tcpdump -i en0 -e -nn -c 5", note: "Those source MACs are <b>the input</b> a switch learns from. Nothing else is needed." },
          { cmd: "sudo tshark -i en0 -e eth.src -e eth.dst -T fields -c 5", note: "<code>tshark</code> gives you <b>fields instead of prose</b> — paste straight into a table and watch a forwarding table form. Install: <code>brew install --cask wireshark</code>, then if <code>tshark</code> is not found, <code>sudo ln -sf /Applications/Wireshark.app/Contents/MacOS/tshark /usr/local/bin/tshark</code>." },
          { cmd: "brew install lima && limactl start default", note: "A free Linux VM. Real bridges live here — no GNS3, no IOS images." },
          { cmd: "sudo ip link add br0 type bridge && sudo ip link set br0 up", note: "Create a bridge. A Linux bridge <em>is</em> a switch." },
          { cmd: "sudo ip netns add a && sudo ip link add veth-a type veth peer name eth0 netns a && sudo ip link set veth-a master br0 up && sudo ip netns exec a ip link set eth0 up && sudo ip netns exec a ip addr add 10.0.0.1/24 dev eth0", note: "Host A in its own namespace, cabled into the bridge." },
          { cmd: "sudo ip netns add b && sudo ip link add veth-b type veth peer name eth0 netns b && sudo ip link set veth-b master br0 up && sudo ip netns exec b ip link set eth0 up && sudo ip netns exec b ip addr add 10.0.0.2/24 dev eth0", note: "Host B, same way." },
          { cmd: "sudo ip netns exec a ping -c 2 10.0.0.2", note: "One frame each way is enough to learn both addresses. The <b>IP addresses exist only to generate traffic</b> — the bridge forwards on MAC addresses alone. That is why this lab is tagged L2 even though it configures IPs." },
          { cmd: "bridge fdb show br br0 | grep -v permanent", note: "That is the CAM table: <b>MAC to port, learned from source addresses</b>. Exactly what the widget above is doing." },
        ],
        out: "00:11:22:33:44:55 dev veth-a master br0\n66:77:88:99:aa:bb dev veth-b master br0",
        warn: "macOS cannot create network namespaces — that is a Linux kernel feature. Lima and UTM are free; GNS3 is only expensive because of the proprietary IOS images." },
      { t: "p", html: "If you come from Cisco IOS, almost every command you know has a one-line Linux equivalent. The names change; the model does not." },
      { t: "table", head: ["Cisco IOS", "Linux", "What it shows"], rows: [
        ["<code>show mac address-table</code>", "<code>bridge fdb show br br0 | grep -v permanent</code>", "The forwarding database — the CAM table"],
        ["<code>show vlan brief</code>", "<code>bridge vlan show</code>", "Which ports are in which VLAN"],
        ["<code>show interfaces status</code>", "<code>ip -br link</code> · <code>bridge link show</code>", "Port state, speed, master bridge"],
        ["<code>switchport access vlan 10</code>", "<code>bridge vlan add dev veth-a vid 10 pvid untagged</code>", "Assign an untagged port VLAN"],
        ["<code>switchport trunk allowed vlan 10,20</code>", "<code>bridge vlan add dev veth-a vid 10</code> (repeat per VLAN)", "Tagged VLANs on a trunk"],
        ["<code>no shutdown</code> / <code>shutdown</code>", "<code>ip link set veth-a up</code> / <code>down</code>", "Administrative state"],
        ["<code>show spanning-tree</code>", "<code>bridge -d link show</code>", "STP state per port"],
        ["<code>show ip route</code>", "<code>ip route</code>", "Routing table"],
        ["<code>show ip arp</code>", "<code>ip neigh</code>", "Neighbour / ARP table"],
      ] },
      { t: "note", label: "Why the raw output looks wrong", html: "Run <code>bridge fdb show</code> without the filter and you get dozens of lines marked <code>permanent</code>. Those are <b>not</b> learned entries: they are multicast groups the bridge itself joined (<code>33:33:…</code> IPv6, <code>01:00:5e:…</code> IPv4, <code>01:80:c2:…</code> STP/LLDP) plus its own MAC. Learned entries are the ones with no <code>permanent</code> flag — two lines in the whole table, one per host." },
      { t: "code", text: `# the noise
33:33:00:00:00:01 dev eth0      self permanent     <- multicast group, never learned
01:00:5e:00:00:01 dev br0       self permanent     <- multicast group
3a:79:b6:8e:78:e4 dev br0       master br0 permanent <- the bridge's own MAC

# the signal (what you actually came for)
fa:07:6e:4c:7f:e7 dev veth-a    master br0         <- learned: ns a is behind veth-a
6a:22:18:58:e1:f1 dev veth-b    master br0         <- learned: ns b is behind veth-b` },
      { t: "p", html: "Declarative equivalents, in the YAML style — and note which layer each one governs, because they are <b>not</b> interchangeable:" },
      { t: "table", head: ["YAML file", "Governs", "Used for"], rows: [
        ["Lima <code>networks:</code>", "the <b>VM's</b> networking — how the VM reaches your Mac", "<code>mode: shared</code>, <code>mode: bridged interface: en0</code>"],
        ["netplan <code>/etc/netplan/*.yaml</code>", "<b>interfaces, bridges and VLANs inside</b> the VM", "declaring <code>br0</code> and its ports instead of <code>ip link</code>"],
        ["containerlab <code>*.clab.yml</code>", "<b>nodes and links</b> — whole topologies", "the closest thing to a Cisco topology file"],
      ] },
      { t: "code", text: `# /etc/netplan/60-lab.yaml — declare the bridge instead of ip link
network:
  version: 2
  ethernets:
    veth-a: {}
    veth-b: {}
  bridges:
    br0:
      interfaces: [veth-a, veth-b]
      parameters:
        stp: false

# apply and inspect
sudo netplan apply
bridge fdb show br br0 | grep -v permanent` },
      { t: "note", label: "The honest limit of each", html: "netplan can declare <b>the bridge</b>, but the veth pairs and the network namespaces still need imperative commands — netplan has no concept of a namespace. That gap is precisely what <b>containerlab</b> fills: its YAML declares <em>nodes and links</em>, which is far closer to how you think about a Cisco lab." },
{ t: "key", label: "Why entries expire", html: "Every entry carries an <b>age timer</b> (commonly ~300 s). If a device moves ports, the stale entry self-corrects: it ages out, the next frame from the new port re-learns it. Aging is how the table stays true without a protocol." },
      { t: "p", html: "Two limits follow. Tables hold roughly 8k&ndash;288k entries, so a large flat L2 domain can overflow one. And because <b>unknown destinations flood</b>, an attacker who fills the CAM table with fake source MACs forces every frame to flood &mdash; turning a switch into a hub and enabling sniffing. That is why port security and MAC limits exist." },
      { t: "note", label: "Not a bug", html: "Flooding unknown unicast is not sloppiness. It is the exact mechanism by which the table <b>discovers</b> devices. The first frame to a silent host is always fanned out; the reply teaches the switch where it lives." },
    ],
  },
  {
    id: "osi",
    part: "switch",
    title: "Why the OSI model exists",
    subtitle: "Not a committee diagram to memorise — a description of the seams that appeared when people fixed real problems.",
    blocks: [
      { t: "lead", html: "You have already built the first two layers without being told. The OSI model is what you get when you write down <b>why</b> those layers had to exist." },
      { t: "fig", kind: "osi", caption: "Click a layer to see its job, the device that lives there, and what breaks if you try to solve that job at the layer below." },
      { t: "p", html: "Follow the derivation instead of memorising the stack:" },
      { t: "ol", items: [
        "A hub needs <b>nothing</b> but electricity. That is Layer 1 &mdash; symbols on a medium.",
        "A hub cannot decide, so we added <b>addresses and a table</b>. Reading a frame's header requires delimiting frames. That is Layer 2 &mdash; the switch.",
        "A flat Layer 2 world floods and cannot cross media or scale, so we added <b>logical addressing and routing between networks</b>. That is Layer 3 &mdash; the router.",
        "Routing alone cannot know if the far side received everything, so we added <b>end-to-end delivery, ordering and flow control</b>. That is Layer 4 &mdash; TCP/UDP.",
        "Applications kept re-solving encryption, naming, and message formats, so those were pulled out into <b>Layers 5&ndash;7</b>.",
      ] },
      { t: "key", label: "The actual principle", html: "Each layer exists because <b>the layer below cannot solve that layer's problem without leaking its own details</b>. Layering is the art of hiding a mechanism behind a promise. A switch promises &ldquo;frame delivered to a MAC&rdquo; and hides whether that meant copper, fibre, or radio." },
      { t: "note", label: "Reality check", html: "The world runs on the 4-layer <b>TCP/IP</b> model in practice. OSI survives as a <em>vocabulary</em> &mdash; &ldquo;L2 switch&rdquo;, &ldquo;L3 router&rdquo;, &ldquo;L7 load balancer&rdquo; &mdash; not as a protocol suite. Both describe the same seams." },
    ],
  },
];
