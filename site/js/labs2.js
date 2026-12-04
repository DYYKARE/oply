import {
  $,
  esc,
  seeded,
  clamp,
  motionScope,
  simulationControls,
  simulationPlayer
} from "./common.js";
const tcp = {
  id: "tcp",
  name: "TCP handshake lab",
  desc: "Follow a connection from handshake to teardown.",
  category: "Labs",
  icon: "⇄",
  render(root) {
    root.innerHTML = `<div class="stack"><p>Follow sequence numbers as two endpoints open a connection, exchange data, and close it.</p><label class="check"><input type="checkbox" id="tcp-drop"> Drop a packet</label>${simulationControls("tcp")}<div class="metric-grid"><div class="metric"><span>Client state</span><strong id="tcp-client-state">CLOSED</strong></div><div class="metric"><span>Server state</span><strong id="tcp-server-state">CLOSED</strong></div></div><div class="simulation-stage"><svg id="tcp-diagram" viewBox="0 0 700 320" role="img" aria-label="Client and server sequence diagram; packet details are listed in the event log"></svg></div><div><h3>Event log</h3><ol id="tcp-log" class="event-list" aria-live="polite"></ol></div></div>`;
    const scope = motionScope(root);
    const svg = $(root, "#tcp-diagram");
    let events = [], index = 0, client = "CLOSED", server = "CLOSED";
    function build() {
      const data = [
        { from: 0, text: "SYN seq=1000", client: "SYN_SENT", server: "LISTEN" },
        { from: 1, text: "SYN-ACK seq=5000 ack=1001", server: "SYN_RECEIVED" },
        { from: 0, text: "ACK seq=1001 ack=5001", client: "ESTABLISHED", server: "ESTABLISHED" },
        { from: 0, text: "DATA seq=1001 ack=5001 len=100" },
        { from: 1, text: "ACK seq=5001 ack=1101" },
        { from: 1, text: "DATA seq=5001 ack=1101 len=80" },
        { from: 0, text: "ACK seq=1101 ack=5081" },
        { from: 0, text: "FIN seq=1101 ack=5081", client: "FIN_WAIT_1", server: "CLOSE_WAIT" },
        { from: 1, text: "ACK seq=5081 ack=1102", client: "FIN_WAIT_2" },
        { from: 1, text: "FIN seq=5081 ack=1102", server: "LAST_ACK", client: "TIME_WAIT" },
        { from: 0, text: "ACK seq=1102 ack=5082", server: "CLOSED" },
        { text: "TIME_WAIT elapsed", client: "CLOSED" }
      ];
      if ($(root, "#tcp-drop").checked) {
        data.splice(3, 1, { from: 0, text: "DATA seq=1001 ack=5001 len=100 — lost", lost: true }, { text: "RTO expired — retransmitting" }, { from: 0, text: "DATA seq=1001 ack=5001 len=100 — retransmit" });
      }
      return data;
    }
    function draw(progress = 0) {
      $(root, "#tcp-client-state").textContent = client;
      $(root, "#tcp-server-state").textContent = server;
      const log = events.slice(0, index).map((e) => `<li>${esc(e.text)}</li>`).join("");
      if ($(root, "#tcp-log").innerHTML !== log)
        $(root, "#tcp-log").innerHTML = log;
      const shown = events.slice(Math.max(0, index - 6), index);
      let paths = shown.map((e, i) => {
        const y = 74 + i * 32;
        if (e.from == null)
          return `<text x="350" y="${y}" text-anchor="middle" class="muted">${esc(e.text)}</text>`;
        const x1 = e.from ? 570 : 130, x2 = e.lost ? 350 : e.from ? 130 : 570;
        const lostLabel = e.lost ? `<text x="${x2 + 10}" y="${y + 12}" fill="var(--danger)">✕ lost</text>` : "";
        return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y + (e.lost ? 7.5 : 15)}" stroke="${e.lost ? "var(--danger)" : "var(--accent)"}" stroke-width="2" ${e.lost ? 'stroke-dasharray="5 5"' : ""} marker-end="url(#tcp-${e.lost ? "lost-" : ""}arrow)"/><text x="350" y="${y - 3}" text-anchor="middle">${esc(e.text)}</text>${lostLabel}`;
      }).join("");
      const next = events[index];
      if (next && next.from != null && progress > 0) {
        const x1 = next.from ? 570 : 130, x2 = next.lost ? 350 : next.from ? 130 : 570;
        const distance = next.lost ? 0.5 : 1;
        const x = x1 + (x2 - x1) * progress;
        const y = 74 + Math.min(index, 6) * 32;
        paths += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y + 15 * distance}" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 5"/><circle cx="${x}" cy="${y + 15 * distance * progress}" r="7" fill="var(--accent)"/>`;
      }
      svg.innerHTML = `<defs><marker id="tcp-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="var(--accent)"/></marker><marker id="tcp-lost-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="var(--danger)"/></marker></defs><text x="130" y="25" text-anchor="middle">Client</text><text x="570" y="25" text-anchor="middle">Server</text><line x1="130" y1="38" x2="130" y2="307" stroke="var(--line)" stroke-width="3"/><line x1="570" y1="38" x2="570" y2="307" stroke="var(--line)" stroke-width="3"/>${paths}`;
    }
    function advance() {
      if (index >= events.length)
        return false;
      const event = events[index++];
      client = event.client || client;
      server = event.server || server;
      return index < events.length;
    }
    const player = simulationPlayer(scope, root, "tcp", advance, draw, 0.7);
    function reset() {
      player.reset();
      events = build();
      index = 0;
      client = server = "CLOSED";
      draw();
    }
    scope.listen($(root, "#tcp-reset"), "click", reset);
    scope.listen($(root, "#tcp-drop"), "change", reset);
    reset();
    return () => scope.cleanup();
  }
};
const dnswalk = {
  id: "dnswalk",
  name: "DNS resolution lab",
  desc: "Trace a simulated lookup and see a cache hit.",
  category: "Labs",
  icon: "⌁",
  render(root) {
    root.innerHTML = `<div class="stack"><p>This is a simulated lookup; no network request is made.</p><div class="field"><label for="dns-host">Hostname</label><input id="dns-host" value="docs.example.org" autocomplete="off" spellcheck="false"></div><div id="dns-error" class="error" role="status"></div>${simulationControls("dns")}<div class="button-group"><button type="button" class="button" id="dns-again">Run again</button></div><div class="metric-grid"><div class="metric"><span>Cache TTL</span><strong id="dns-ttl">Empty</strong></div><div class="metric"><span>Simulated latency</span><strong id="dns-latency">0 ms</strong></div></div><div class="simulation-stage"><svg id="dns-diagram" viewBox="0 0 700 180" role="img" aria-label="Simulated query hops; details appear in the step list"></svg></div><div><h3>Lookup steps</h3><ol id="dns-steps" class="event-list" aria-live="polite"></ol></div></div>`;
    const scope = motionScope(root);
    let steps = [], index = 0, cache = new Map, latency = 0, host = "";
    const names = ["Stub", "Recursive", "Root", "TLD", "Authoritative"];
    function valid(value) {
      return value.length <= 253 && value.split(".").length >= 2 && value.split(".").every((part) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(part));
    }
    function ttl() {
      const expiry = cache.get(host) || 0;
      const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
      $(root, "#dns-ttl").textContent = remaining ? `${remaining} s` : "Empty";
      return remaining;
    }
    function prepare() {
      player.reset();
      host = $(root, "#dns-host").value.trim().replace(/\.$/, "").toLowerCase();
      index = 0;
      latency = 0;
      steps = [];
      if (!valid(host)) {
        $(root, "#dns-error").textContent = "Enter a valid hostname with at least two labels.";
        draw();
        return false;
      }
      $(root, "#dns-error").textContent = "";
      const tld = host.split(".").pop();
      if (ttl()) {
        steps = [{ from: 0, to: 1, ms: 1, text: `Cache hit for ${host}: simulated 192.0.2.42` }, { from: 1, to: 0, ms: 1, text: "Cached answer returned to stub" }];
      } else {
        steps = [
          { from: 0, to: 1, ms: 2, text: `Stub asks recursive resolver for ${host}` },
          { from: 1, to: 2, ms: 18, text: "Recursive resolver asks root" },
          { from: 2, to: 1, ms: 18, text: `Root gives simulated .${tld} referral` },
          { from: 1, to: 3, ms: 15, text: `Recursive resolver asks .${tld} TLD` },
          { from: 3, to: 1, ms: 15, text: "TLD gives simulated authoritative referral" },
          { from: 1, to: 4, ms: 22, text: "Recursive resolver asks authoritative server" },
          { from: 4, to: 1, ms: 22, text: "Authoritative answer: simulated 192.0.2.42; TTL 60 s" },
          { from: 1, to: 0, ms: 2, text: "Answer returned to stub and cached" }
        ];
      }
      draw();
      return true;
    }
    function advance() {
      if (index >= steps.length)
        return false;
      const step = steps[index++];
      latency += step.ms;
      if (index === steps.length && steps.length > 2)
        cache.set(host, Date.now() + 60000);
      return index < steps.length;
    }
    function draw(progress = 0) {
      const list = steps.slice(0, index).map((s) => `<li>${esc(s.text)} · ${s.ms} ms</li>`).join("");
      if ($(root, "#dns-steps").innerHTML !== list)
        $(root, "#dns-steps").innerHTML = list;
      $(root, "#dns-latency").textContent = `${latency} ms`;
      ttl();
      const positions = [65, 205, 345, 485, 625];
      const active = steps[index] || steps[index - 1];
      let dot = "";
      if (active) {
        const x = positions[active.from] + (positions[active.to] - positions[active.from]) * (index < steps.length ? progress : 1);
        dot = `<circle cx="${x}" cy="82" r="7" fill="var(--accent)"/>`;
      }
      $(root, "#dns-diagram").innerHTML = `<line x1="65" y1="82" x2="625" y2="82" stroke="var(--line)" stroke-width="3"/>${names.map((name, i) => `<circle cx="${positions[i]}" cy="82" r="21" fill="var(--surface2)" stroke="var(--accent)"/><text x="${positions[i]}" y="130" text-anchor="middle">${name}</text>`).join("")}${dot}<text x="350" y="160" text-anchor="middle" class="muted">Simulated answers and latencies</text>`;
    }
    const player = simulationPlayer(scope, root, "dns", advance, draw, 0.65);
    scope.listen($(root, "#dns-reset"), "click", prepare);
    scope.listen($(root, "#dns-host"), "change", prepare);
    scope.listen($(root, "#dns-again"), "click", () => {
      if (prepare())
        player.play();
    });
    const timer = setInterval(() => {
      if (!document.hidden)
        ttl();
    }, 1000);
    scope.onCleanup(() => clearInterval(timer));
    prepare();
    return () => scope.cleanup();
  }
};
function* bubbleSort(a) {
  for (let end = a.length - 1;end > 0; end--) {
    let swapped = false;
    for (let j = 0;j < end; j++) {
      yield { type: "compare", indices: [j, j + 1] };
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
        yield { type: "swap", indices: [j, j + 1] };
      }
    }
    if (!swapped)
      break;
  }
}
function* insertionSort(a) {
  for (let i = 1;i < a.length; i++) {
    const value = a[i];
    let j = i - 1;
    while (j >= 0) {
      yield { type: "compare", indices: [j, j + 1] };
      if (a[j] <= value)
        break;
      a[j + 1] = a[j];
      yield { type: "write", indices: [j + 1], value: a[j] };
      j--;
    }
    if (j + 1 !== i) {
      a[j + 1] = value;
      yield { type: "write", indices: [j + 1], value };
    }
  }
}
function* mergeSort(a, lo = 0, hi = a.length) {
  if (hi - lo <= 1)
    return;
  const mid = Math.floor((lo + hi) / 2);
  yield* mergeSort(a, lo, mid);
  yield* mergeSort(a, mid, hi);
  const left = a.slice(lo, mid), right = a.slice(mid, hi);
  let i = 0, j = 0;
  for (let k = lo;k < hi; k++) {
    if (i < left.length && j < right.length)
      yield { type: "compare", indices: [lo + i, mid + j] };
    const value = j >= right.length || i < left.length && left[i] <= right[j] ? left[i++] : right[j++];
    a[k] = value;
    yield { type: "write", indices: [k], value };
  }
}
function* quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi)
    return;
  const pivot = a[hi];
  let i = lo;
  for (let j = lo;j < hi; j++) {
    yield { type: "compare", indices: [j, hi] };
    if (a[j] <= pivot) {
      if (i !== j) {
        [a[i], a[j]] = [a[j], a[i]];
        yield { type: "swap", indices: [i, j] };
      }
      i++;
    }
  }
  if (i !== hi) {
    [a[i], a[hi]] = [a[hi], a[i]];
    yield { type: "swap", indices: [i, hi] };
  }
  yield* quickSort(a, lo, i - 1);
  yield* quickSort(a, i + 1, hi);
}
const sortrace = {
  id: "sortrace",
  name: "Sorting race",
  desc: "Race four sorting algorithms on the same array.",
  category: "Labs",
  icon: "▥",
  render(root) {
    root.innerHTML = `<div class="stack"><p>Each lane starts with the same seeded values. One step advances each unfinished algorithm by one comparison, swap, or write.</p><div class="grid-three"><div class="field"><label for="sort-size">Array size (8–120)</label><input id="sort-size" type="number" min="8" max="120" value="24"></div><div class="field"><label for="sort-seed">Seed</label><input id="sort-seed" value="oply"></div><div class="field"><label for="sort-distribution">Distribution</label><select id="sort-distribution"><option value="random">Random</option><option value="nearly">Nearly sorted</option><option value="reversed">Reversed</option><option value="few">Few unique</option></select></div></div>${simulationControls("sort")}<div id="sort-lanes" class="sort-lanes" role="img" aria-label="Four sorting lanes with comparisons and writes; results are listed below"></div><div><h3>Finish order</h3><ol id="sort-results" class="event-list" aria-live="polite"></ol></div></div>`;
    const scope = motionScope(root);
    let lanes = [], ranking = [];
    function reset() {
      player.reset();
      const size = clamp(Math.floor(Number($(root, "#sort-size").value) || 24), 8, 120);
      $(root, "#sort-size").value = size;
      const rnd = seeded($(root, "#sort-seed").value), distribution = $(root, "#sort-distribution").value;
      let array = Array.from({ length: size }, (_, i) => distribution === "few" ? 1 + Math.floor(rnd() * 5) : i + 1);
      if (distribution === "reversed")
        array.reverse();
      else if (distribution === "nearly") {
        for (let i = 0;i < Math.max(1, Math.floor(size / 10)); i++) {
          const a = Math.floor(rnd() * size), b = Math.floor(rnd() * size);
          [array[a], array[b]] = [array[b], array[a]];
        }
      } else if (distribution === "random") {
        for (let i = size - 1;i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [array[i], array[j]] = [array[j], array[i]];
        }
      }
      lanes = [["Bubble", bubbleSort], ["Insertion", insertionSort], ["Merge", mergeSort], ["Quick", quickSort]].map(([name, algorithm]) => ({ name, values: [...array], iterator: algorithm([...array]), comparisons: 0, writes: 0, active: [], done: false }));
      ranking = [];
      draw();
    }
    function advance() {
      for (const lane of lanes) {
        if (lane.done)
          continue;
        const result = lane.iterator.next();
        if (result.done) {
          lane.done = true;
          lane.active = [];
          lane.sorted = lane.values.every((value, i, a) => i === 0 || a[i - 1] <= value);
          ranking.push(lane);
          continue;
        }
        const op = result.value;
        lane.active = op.indices;
        if (op.type === "compare")
          lane.comparisons++;
        else if (op.type === "swap") {
          const [a, b] = op.indices;
          [lane.values[a], lane.values[b]] = [lane.values[b], lane.values[a]];
          lane.writes += 2;
        } else {
          lane.values[op.indices[0]] = op.value;
          lane.writes++;
        }
      }
      return lanes.some((lane) => !lane.done);
    }
    function draw() {
      $(root, "#sort-lanes").innerHTML = lanes.map((lane) => `<section class="sort-lane"><h3>${lane.name}</h3><div class="sort-bars">${lane.values.map((v, i) => `<span class="${lane.active.includes(i) ? "active" : ""}" style="height:${Math.max(3, v / Math.max(...lane.values, 1) * 100)}%"></span>`).join("")}</div><div class="sort-stats">${lane.comparisons} comparisons · ${lane.writes} writes${lane.done ? ` · ${lane.sorted ? "sorted" : "not sorted"}` : ""}</div></section>`).join("");
      const results = ranking.map((lane) => `<li data-sorted="${lane.sorted}">${lane.name} — ${lane.sorted ? "verified sorted" : "verification failed"} · ${lane.comparisons} comparisons · ${lane.writes} writes</li>`).join("");
      if ($(root, "#sort-results").innerHTML !== results)
        $(root, "#sort-results").innerHTML = results;
    }
    const player = simulationPlayer(scope, root, "sort", advance, draw, 0.025);
    scope.listen($(root, "#sort-reset"), "click", reset);
    ["#sort-size", "#sort-seed", "#sort-distribution"].forEach((selector) => scope.listen($(root, selector), "change", reset));
    reset();
    return () => scope.cleanup();
  }
};
// Compute outcomes from timestamps so animation timing cannot affect the results.
function simulateRateLimit(times, capacity, rate, algorithm) {
  let tokens = capacity, last = 0, queued = 0, window = -1, windowCount = 0;
  const recent = [];
  return times.map((time) => {
    const elapsed = time - last;
    tokens = Math.min(capacity, tokens + elapsed * rate);
    queued = Math.max(0, queued - elapsed * rate);
    last = time;
    let allowed;
    if (algorithm === "token") {
      allowed = tokens >= 1;
      if (allowed)
        tokens -= 1;
    } else if (algorithm === "leaky") {
      allowed = queued + 1 <= capacity + 0.000000001;
      if (allowed)
        queued += 1;
    } else if (algorithm === "fixed") {
      const current = Math.floor(time);
      if (current !== window) {
        window = current;
        windowCount = 0;
      }
      allowed = windowCount < capacity;
      if (allowed)
        windowCount++;
    } else {
      while (recent.length && recent[0] <= time - 1)
        recent.shift();
      allowed = recent.length < capacity;
      if (allowed)
        recent.push(time);
    }
    return { time, allowed, level: algorithm === "token" ? tokens : algorithm === "leaky" ? capacity - queued : algorithm === "fixed" ? capacity - windowCount : capacity - recent.length };
  });
}
const ratelimit = {
  id: "ratelimit",
  name: "Rate limiter lab",
  desc: "Compare four rate limits on seeded traffic.",
  category: "Labs",
  icon: "◉",
  render(root) {
    root.innerHTML = `<div class="stack"><p>The same request times feed each algorithm. Metrics show the complete deterministic run; animation reveals each decision.</p><div class="grid-three"><div class="field"><label for="rl-capacity">Capacity</label><input id="rl-capacity" type="number" min="1" max="100" value="10"></div><div class="field"><label for="rl-rate">Refill or drain rate / second</label><input id="rl-rate" type="number" min="0.1" max="100" step="0.1" value="5"></div><div class="field"><label for="rl-pattern">Traffic pattern</label><select id="rl-pattern"><option value="steady">Steady</option><option value="bursty">Bursty</option><option value="spike">Spike</option></select></div><div class="field"><label for="rl-seed">Seed</label><input id="rl-seed" value="oply"></div><div class="field"><label for="rl-algorithm">Algorithm</label><select id="rl-algorithm"><option value="token">Token bucket</option><option value="leaky">Leaky bucket</option><option value="fixed">Fixed window</option><option value="sliding">Sliding window log</option></select></div></div>${simulationControls("rl")}<div class="metric-grid"><div class="metric"><span>Allowed</span><strong id="rl-allowed">0</strong></div><div class="metric"><span>Rejected</span><strong id="rl-rejected">0</strong></div><div class="metric"><span>Total requests</span><strong id="rl-total">0</strong></div></div><div class="simulation-stage"><svg id="rl-diagram" viewBox="0 0 700 210" role="img" aria-label="Bucket level and animated requests; totals are provided above"></svg></div><div id="rl-current" class="result-box" aria-live="polite">Ready.</div><div id="rl-comparison" class="hint"></div></div>`;
    const scope = motionScope(root);
    let events = [], index = 0, capacity = 10, comparison = [];
    function reset() {
      player.reset();
      index = 0;
      capacity = clamp(Math.floor(Number($(root, "#rl-capacity").value) || 10), 1, 100);
      const rate = clamp(Number($(root, "#rl-rate").value) || 5, 0.1, 100), rnd = seeded($(root, "#rl-seed").value), pattern = $(root, "#rl-pattern").value;
      $(root, "#rl-capacity").value = capacity;
      $(root, "#rl-rate").value = rate;
      let time = 0;
      const count = Math.max(60, capacity * 2);
      const times = Array.from({ length: count }, (_, i) => {
        if (pattern === "spike")
          return 0;
        time += pattern === "steady" ? 0.18 + rnd() * 0.04 : i % 12 === 0 ? 1.4 : 0.012 + rnd() * 0.025;
        return time;
      });
      const labels = [["token", "Token bucket"], ["leaky", "Leaky bucket"], ["fixed", "Fixed window"], ["sliding", "Sliding window log"]];
      comparison = labels.map(([key, label]) => ({ key, label, events: simulateRateLimit(times, capacity, rate, key) }));
      events = comparison.find((x) => x.key === $(root, "#rl-algorithm").value).events;
      const allowed = events.filter((e) => e.allowed).length;
      $(root, "#rl-allowed").textContent = allowed;
      $(root, "#rl-rejected").textContent = events.length - allowed;
      $(root, "#rl-total").textContent = events.length;
      $(root, "#rl-comparison").textContent = comparison.map((x) => `${x.label}: ${x.events.filter((e) => e.allowed).length} allowed`).join(" · ");
      draw();
    }
    function advance() {
      if (index >= events.length)
        return false;
      index++;
      return index < events.length;
    }
    function draw(progress = 0) {
      const current = events[index - 1];
      const status = current ? `Request ${index} at ${current.time.toFixed(2)} s: ${current.allowed ? "allowed" : "rejected"}` : "Ready.";
      if ($(root, "#rl-current").textContent !== status)
        $(root, "#rl-current").textContent = status;
      const level = current ? current.level : capacity;
      const next = events[index] || current;
      const x = 80 + progress * 440;
      $(root, "#rl-diagram").innerHTML = `<path d="M250 45 V165 Q250 180 265 180 H435 Q450 180 450 165 V45" fill="none" stroke="var(--accent)" stroke-width="4"/><rect x="257" y="${170 - 110 * level / capacity}" width="186" height="${110 * level / capacity}" rx="5" fill="var(--motion-icon)"/><text x="350" y="${Math.max(45, 165 - 110 * level / capacity)}" text-anchor="middle">${level.toFixed(1)} available</text><circle cx="${x}" cy="30" r="8" fill="${next?.allowed === false ? "var(--danger)" : "var(--accent)"}"/><circle cx="350" cy="${35 + progress * 65}" r="5" fill="var(--accent)"/><text x="80" y="65" text-anchor="middle" class="muted">Requests</text><text x="590" y="65" text-anchor="middle" class="muted">${next?.allowed === false ? "Rejected" : "Allowed"}</text>${Array.from({ length: Math.min(10, Math.ceil(level)) }, (_, i) => `<circle cx="${275 + i % 5 * 38}" cy="${160 - Math.floor(i / 5) * 22}" r="5" fill="var(--accent)"/>`).join("")}`;
    }
    const player = simulationPlayer(scope, root, "rl", advance, draw, 0.25);
    scope.listen($(root, "#rl-reset"), "click", reset);
    ["#rl-capacity", "#rl-rate", "#rl-seed", "#rl-pattern", "#rl-algorithm"].forEach((selector) => scope.listen($(root, selector), "change", reset));
    reset();
    return () => scope.cleanup();
  }
};
const raft = {
  id: "raft",
  name: "Raft election lab",
  desc: "Watch nodes elect leaders and handle failures.",
  category: "Labs",
  icon: "⬡",
  render(root) {
    root.innerHTML = `<div class="stack"><p>Five simulated nodes vote once per term. A leader needs three votes; messages cannot cross a partition.</p><div class="field"><label for="raft-seed">Election seed</label><input id="raft-seed" value="oply"></div>${simulationControls("raft")}<div class="button-group"><button type="button" class="button" id="raft-stop">Stop leader</button><button type="button" class="button" id="raft-restart">Restart node</button><button type="button" class="button" id="raft-partition" aria-pressed="false">Partition: off</button></div><div class="metric-grid"><div class="metric"><span>Current term</span><strong id="raft-term">0</strong></div><div class="metric"><span>Leader</span><strong id="raft-leader">none</strong></div><div class="metric"><span>Election safety</span><strong id="raft-safety"></strong></div></div><div id="raft-terms" class="hint">No leaders elected yet.</div><div class="simulation-stage"><svg id="raft-diagram" viewBox="0 0 700 360" role="img" aria-label="Five nodes, timeout rings and messages; event log follows"></svg></div><div><h3>Election events</h3><ol id="raft-log" class="event-list" aria-live="polite"></ol></div></div>`;
    const scope = motionScope(root);
    let nodes, random, tick, messages, history, leaders, conflicts, partition;
    const positions = Array.from({ length: 5 }, (_, i) => ({ x: 350 + Math.cos(-Math.PI / 2 + i * 2 * Math.PI / 5) * 240, y: 180 + Math.sin(-Math.PI / 2 + i * 2 * Math.PI / 5) * 135 }));
    const timeout = () => 14 + Math.floor(random() * 15);
    function log(text) {
      history.push(text);
      if (history.length > 100)
        history.shift();
    }
    function send(from, to, type, term, granted = false) {
      if (!nodes[to].up || partition && from < 2 !== to < 2)
        return;
      messages.push({ from, to, type, term, granted, due: tick + 2 });
    }
    function leader() {
      return nodes.filter((n) => n.up && n.role === "leader").sort((a, b) => b.term - a.term || a.id - b.id)[0];
    }
    function reset() {
      player.reset();
      random = seeded($(root, "#raft-seed").value);
      tick = 0;
      messages = [];
      history = [];
      leaders = new Map;
      conflicts = [];
      partition = false;
      nodes = Array.from({ length: 5 }, (_, id) => ({ id, term: 0, votedFor: null, role: "follower", up: true, remaining: timeout(), duration: 28, votes: new Set }));
      for (const node of nodes)
        node.duration = node.remaining;
      $(root, "#raft-partition").textContent = "Partition: off";
      $(root, "#raft-partition").setAttribute("aria-pressed", "false");
      draw();
    }
    function resetTimeout(node) {
      node.remaining = timeout();
      node.duration = node.remaining;
    }
    function stepDown(node, term) {
      if (term > node.term) {
        node.term = term;
        node.votedFor = null;
      }
      node.role = "follower";
      node.votes.clear();
    }
    function election(node) {
      node.term++;
      node.role = "candidate";
      node.votedFor = node.id;
      node.votes = new Set([node.id]);
      resetTimeout(node);
      log(`Node ${node.id + 1} starts election for term ${node.term}`);
      nodes.forEach((other) => {
        if (other.id !== node.id)
          send(node.id, other.id, "RequestVote", node.term);
      });
    }
    function heartbeat(node) {
      nodes.forEach((other) => {
        if (other.id !== node.id)
          send(node.id, other.id, "Heartbeat", node.term);
      });
    }
    function deliver(message) {
      const node = nodes[message.to];
      if (!node.up || !nodes[message.from].up || partition && message.from < 2 !== message.to < 2)
        return;
      if (message.term > node.term)
        stepDown(node, message.term);
      if (message.type === "RequestVote") {
        const grant = message.term === node.term && (node.votedFor === null || node.votedFor === message.from);
        if (grant) {
          node.votedFor = message.from;
          resetTimeout(node);
          log(`Node ${node.id + 1} votes for Node ${message.from + 1} in term ${node.term}`);
        }
        send(node.id, message.from, "Vote", node.term, grant);
      } else if (message.type === "Vote") {
        if (node.role === "candidate" && message.term === node.term && message.granted) {
          node.votes.add(message.from);
          if (node.votes.size >= 3) {
            if (!leaders.has(node.term)) {
              leaders.set(node.term, node.id);
              node.role = "leader";
              log(`Node ${node.id + 1} becomes leader in term ${node.term}`);
              heartbeat(node);
            } else if (leaders.get(node.term) !== node.id && !conflicts.some((conflict) => conflict.term === node.term && conflict.candidate === node.id)) {
              const conflict = { term: node.term, leader: leaders.get(node.term), candidate: node.id };
              conflicts.push(conflict);
              log(`Election conflict in term ${node.term}: Nodes ${conflict.leader + 1} and ${node.id + 1}`);
            }
          }
        }
      } else if (message.type === "Heartbeat" && message.term === node.term) {
        if (node.role !== "follower")
          stepDown(node, message.term);
        resetTimeout(node);
      }
    }
    function advance() {
      tick++;
      const due = messages.filter((m) => m.due <= tick);
      messages = messages.filter((m) => m.due > tick);
      due.forEach(deliver);
      nodes.forEach((node) => {
        if (!node.up)
          return;
        if (node.role === "leader") {
          if (tick % 5 === 0)
            heartbeat(node);
        } else if (--node.remaining <= 0)
          election(node);
      });
      return true;
    }
    function draw(progress = 0) {
      const current = leader();
      $(root, "#raft-term").textContent = Math.max(...nodes.map((n) => n.term));
      $(root, "#raft-leader").textContent = current ? `Node ${current.id + 1}` : "none";
      $(root, "#raft-safety").textContent = conflicts.length ? conflicts.map(({ term, leader, candidate }) => `Conflict in term ${term}: Nodes ${leader + 1} and ${candidate + 1}`).join(" · ") : "No conflicts";
      $(root, "#raft-terms").textContent = leaders.size ? [...leaders.entries()].map(([term, id]) => `Term ${term}: Node ${id + 1}`).join(" · ") : "No leaders elected yet.";
      const log = history.map((s) => `<li>${esc(s)}</li>`).join("");
      if ($(root, "#raft-log").innerHTML !== log)
        $(root, "#raft-log").innerHTML = log;
      $(root, "#raft-diagram").innerHTML = `${partition ? '<line x1="260" y1="5" x2="260" y2="355" stroke="var(--danger)" stroke-dasharray="6 6"/>' : ""}${messages.map((m) => {
        const a = positions[m.from], b = positions[m.to], p = clamp((2 - (m.due - tick) + progress) / 2, 0, 1);
        return `<circle cx="${a.x + (b.x - a.x) * p}" cy="${a.y + (b.y - a.y) * p}" r="5" fill="${m.type === "Vote" ? "var(--danger)" : "var(--accent)"}"/>`;
      }).join("")}${nodes.map((node, i) => {
        const p = positions[i], ring = node.up && node.role !== "leader" ? Math.max(0, node.remaining / node.duration) : 1;
        return `<circle cx="${p.x}" cy="${p.y}" r="34" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="${p.x}" cy="${p.y}" r="34" fill="none" stroke="var(--accent)" stroke-width="5" stroke-dasharray="${214 * ring} 214" transform="rotate(-90 ${p.x} ${p.y})"/><circle cx="${p.x}" cy="${p.y}" r="27" fill="${node.role === "leader" && node.up ? "var(--motion-icon)" : "var(--surface2)"}"/><text x="${p.x}" y="${p.y - 3}" text-anchor="middle">${i + 1}</text><text x="${p.x}" y="${p.y + 14}" text-anchor="middle" class="muted" style="font-size:10px">${node.up ? esc(node.role) : "stopped"}</text><text x="${p.x}" y="${p.y + 53}" text-anchor="middle" class="muted">term ${node.term}</text>`;
      }).join("")}`;
    }
    const player = simulationPlayer(scope, root, "raft", advance, draw, 0.1);
    scope.listen($(root, "#raft-reset"), "click", reset);
    scope.listen($(root, "#raft-seed"), "change", reset);
    scope.listen($(root, "#raft-stop"), "click", () => {
      const node = leader();
      if (node) {
        node.up = false;
        log(`Node ${node.id + 1} stopped`);
        draw();
      }
    });
    scope.listen($(root, "#raft-restart"), "click", () => {
      const node = nodes.find((n) => !n.up);
      if (node) {
        node.up = true;
        node.role = "follower";
        resetTimeout(node);
        log(`Node ${node.id + 1} restarted`);
        draw();
      }
    });
    scope.listen($(root, "#raft-partition"), "click", (event) => {
      partition = !partition;
      event.currentTarget.textContent = `Partition: ${partition ? "on" : "off"}`;
      event.currentTarget.setAttribute("aria-pressed", String(partition));
      log(`Partition ${partition ? "enabled: 2 and 3 nodes" : "healed"}`);
      draw();
    });
    reset();
    return () => scope.cleanup();
  }
};
const gitgraph = {
  id: "gitgraph",
  name: "Git branching lab",
  desc: "Practice branching commands in a simulated graph.",
  category: "Labs",
  icon: "⑂",
  render(root) {
    root.innerHTML = `<div class="stack"><p>These commands change a small in-memory model. Nothing on your device is modified.</p><div class="field"><label for="git-preset">Preset scenario</label><select id="git-preset"><option value="">Choose a scenario</option><option value="merge">Feature branch merge</option><option value="rebase">Rebase vs merge</option></select></div>${simulationControls("git")}<div class="row"><div class="field grow"><label for="git-cmd">Command</label><input id="git-cmd" class="mono" value="git log" autocomplete="off" spellcheck="false"></div><button type="button" class="button primary" id="git-run">Run</button></div><div class="hint">Commands: commit, branch, checkout, switch, merge, rebase, reset --hard HEAD~n, log.</div><div class="simulation-stage"><svg id="git-diagram" viewBox="0 0 720 230" role="img" aria-label="Simulated commit graph and branch labels; command output follows"></svg></div><div><h3>Terminal output</h3><pre id="git-output" class="result-box output-pre" aria-live="polite"></pre></div></div>`;
    const scope = motionScope(root);
    let commits, branches, current, counter, output, queue, lastAdded, moved;
    function newCommit(message, parents, lane) {
      const id = (++counter).toString(16).padStart(7, "0");
      commits.set(id, { id, message, parents, lane, order: counter });
      lastAdded = id;
      return id;
    }
    function reset() {
      player.reset();
      commits = new Map;
      branches = new Map;
      counter = 0;
      current = "main";
      output = "Ready. Try a command or choose a preset.";
      queue = [];
      moved = [];
      const initial = newCommit("Initial commit", [], 0);
      branches.set("main", { head: initial, lane: 0 });
      draw();
    }
    function ancestors(id) {
      const seen = new Set, stack = [id];
      while (stack.length) {
        const item = stack.pop();
        if (!item || seen.has(item))
          continue;
        seen.add(item);
        stack.push(...commits.get(item).parents);
      }
      return seen;
    }
    function history(start) {
      return [...ancestors(start)].map((id) => commits.get(id)).sort((a, b) => b.order - a.order);
    }
    function run(command) {
      const args = command.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map((s) => s.replace(/^(["'])(.*)\1$/, "$2")) || [];
      if (args.shift() !== "git") {
        output = "Enter a command starting with git.";
        return;
      }
      const operation = args.shift(), branch = () => branches.get(current);
      moved = [];
      if (operation === "commit") {
        if (args.length && (args[0] !== "-m" || args.length !== 2)) {
          output = "Use git commit or git commit -m message.";
          return;
        }
        const message = (args[1] || "Commit").slice(0, 80);
        const id = newCommit(message, [branch().head], branch().lane);
        branch().head = id;
        output = `[${current} ${id}] ${message}`;
      } else if (operation === "branch" && args.length === 1) {
        const name = args[0];
        if (!/^[a-z0-9][a-z0-9._/-]{0,30}$/i.test(name) || branches.has(name)) {
          output = "Invalid or existing branch name.";
          return;
        }
        branches.set(name, { head: branch().head, lane: branches.size });
        output = `Created branch ${name}.`;
      } else if (operation === "checkout" || operation === "switch") {
        const create = operation === "checkout" && args[0] === "-b";
        const name = create ? args[1] : args[0];
        if (create) {
          if (!/^[a-z0-9][a-z0-9._/-]{0,30}$/i.test(name || "") || branches.has(name)) {
            output = "Invalid or existing branch name.";
            return;
          }
          branches.set(name, { head: branch().head, lane: branches.size });
        }
        if (!branches.has(name)) {
          output = "Branch not found.";
          return;
        }
        current = name;
        output = `Switched to branch ${name}.`;
      } else if (operation === "merge" && args.length === 1) {
        const target = branches.get(args[0]);
        if (!target) {
          output = "Branch not found.";
          return;
        }
        const ours = branch().head, theirs = target.head;
        if (ancestors(ours).has(theirs))
          output = "Already up to date.";
        else if (ancestors(theirs).has(ours)) {
          branch().head = theirs;
          output = `Fast-forward to ${theirs}.`;
        } else {
          const id = newCommit(`Merge ${args[0]}`, [ours, theirs], branch().lane);
          branch().head = id;
          output = `Merge commit ${id}: Merge ${args[0]}
Parents: ${ours} ${theirs}`;
        }
      } else if (operation === "rebase" && args.length === 1) {
        const target = branches.get(args[0]);
        if (!target) {
          output = "Branch not found.";
          return;
        }
        if (ancestors(branch().head).has(target.head)) {
          output = "Current branch is up to date.";
          return;
        }
        const upstream = ancestors(target.head), replay = [];
        let id = branch().head;
        while (id && !upstream.has(id)) {
          const commit = commits.get(id);
          replay.push(commit);
          id = commit.parents[0];
        }
        let head = target.head;
        replay.reverse().forEach((commit) => {
          const oldId = commit.id;
          head = newCommit(commit.message, [head], branch().lane);
          moved.push([oldId, head]);
        });
        branch().head = head;
        output = `Rebased ${replay.length} commit${replay.length === 1 ? "" : "s"} onto ${args[0]}. New HEAD ${head}.`;
      } else if (operation === "reset" && args[0] === "--hard" && /^HEAD~\d+$/.test(args[1] || "")) {
        const count = Number(args[1].slice(5));
        let id = branch().head;
        for (let i = 0;i < count && id; i++)
          id = commits.get(id).parents[0];
        if (!id) {
          output = "Reset goes beyond the first commit.";
          return;
        }
        branch().head = id;
        output = `HEAD is now ${id}.`;
      } else if (operation === "log") {
        output = history(branch().head).map((c) => `${c.id} ${c.message}${c.parents.length > 1 ? ` (merge; parents ${c.parents.join(" ")})` : ""}`).join(`
`);
      } else
        output = "Unsupported command. See the command list above.";
    }
    function advance() {
      if (!queue.length)
        return false;
      const command = queue.shift();
      $(root, "#git-cmd").value = command;
      run(command);
      return queue.length > 0;
    }
    function draw() {
      $(root, "#git-output").textContent = output;
      const reachable = new Set([...branches.values()].flatMap((b) => [...ancestors(b.head)]));
      moved.forEach(([oldId]) => reachable.add(oldId));
      const visible = [...commits.values()].filter((c) => reachable.has(c.id)).sort((a, b) => a.order - b.order).slice(-15);
      const maxLane = Math.max(1, ...visible.map((c) => c.lane), ...[...branches.values()].map((b) => b.lane));
      const height = Math.max(230, visible.length * 48 + 70), x = (lane) => 90 + lane * Math.min(125, 460 / maxLane), y = (c) => height - 40 - visible.indexOf(c) * 48;
      const paths = visible.flatMap((c) => c.parents.filter((id) => visible.some((other) => other.id === id)).map((id) => {
        const parent = commits.get(id);
        return `<path d="M${x(c.lane)} ${y(c)} L${x(parent.lane)} ${y(parent)}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
      })).join("");
      const moves = moved.map(([oldId, newId]) => {
        const a = commits.get(oldId), b = commits.get(newId);
        if (!visible.includes(a) || !visible.includes(b))
          return "";
        return `<path class="graph-rebase" d="M${x(a.lane)} ${y(a)} Q${x(a.lane) + 50} ${(y(a) + y(b)) / 2} ${x(b.lane)} ${y(b)}" fill="none" stroke="var(--danger)" stroke-width="2" stroke-dasharray="5 5"/>`;
      }).join("");
      const graph = visible.map((c) => `<g class="${c.id === lastAdded ? "graph-commit" : ""}"><circle cx="${x(c.lane)}" cy="${y(c)}" r="7" fill="var(--accent)"/><text x="${x(c.lane) + 14}" y="${y(c) + 4}" style="font-size:11px">${c.id} ${esc(c.message.slice(0, 18))}</text></g>`).join("");
      const labels = [...branches.entries()].map(([name, b], i) => {
        const c = commits.get(b.head);
        if (!visible.includes(c))
          return "";
        return `<text class="graph-label" x="${Math.min(680, 500 + i % 2 * 85)}" y="${y(c) + i * 14}" style="font-size:11px" fill="var(--accent)">${esc(name)}${name === current ? " ← HEAD" : ""}</text>`;
      }).join("");
      const svg = $(root, "#git-diagram");
      svg.setAttribute("viewBox", `0 0 720 ${height}`);
      svg.innerHTML = paths + moves + graph + labels;
    }
    const player = simulationPlayer(scope, root, "git", () => {
      const more = advance();
      draw();
      return more;
    }, () => {}, 0.85);
    scope.listen($(root, "#git-reset"), "click", () => {
      reset();
      $(root, "#git-preset").value = "";
    });
    scope.listen($(root, "#git-run"), "click", () => {
      player.pause();
      run($(root, "#git-cmd").value.trim());
      draw();
    });
    scope.listen($(root, "#git-cmd"), "keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        $(root, "#git-run").click();
      }
    });
    scope.listen($(root, "#git-preset"), "change", (event) => {
      const scenario = event.target.value;
      reset();
      queue = scenario === "merge" ? ["git checkout -b feature", "git commit -m feature", "git checkout main", "git commit -m main", "git merge feature", "git log"] : scenario === "rebase" ? ["git checkout -b feature", "git commit -m feature", "git checkout main", "git commit -m main", "git checkout feature", "git rebase main", "git checkout main", "git merge feature", "git log"] : [];
      output = queue.length ? "Scenario ready. Press Play or Step to run each command." : "Choose a scenario.";
      draw();
    });
    reset();
    return () => scope.cleanup();
  }
};
function bloomHashes(word, m, k) {
  let a = 2166136261, b = 2654435769;
  for (const byte of new TextEncoder().encode(word)) {
    a = Math.imul(a ^ byte, 16777619);
    b = Math.imul(b ^ byte, 2246822507);
    b ^= b >>> 13;
  }
  a >>>= 0;
  b = b >>> 0 | 1;
  const indices = [];
  for (let i = 0; i < k; i++) {
    let index = (a + i * (b >>> 0)) % m;
    while (indices.includes(index))
      index = (index + 1) % m;
    indices.push(index);
  }
  return indices;
}
const bloom = {
  id: "bloom",
  name: "Bloom filter lab",
  desc: "See how bits can answer membership questions.",
  category: "Labs",
  icon: "▦",
  render(root) {
    root.innerHTML = `<div class="stack"><p>A set bit can be shared by many words, so a positive answer is only probable.</p><div class="grid-three"><div class="field"><label for="bloom-m">Bits, m (16–512)</label><input id="bloom-m" type="number" min="16" max="512" value="64"></div><div class="field"><label for="bloom-k">Hash functions, k (1–8)</label><input id="bloom-k" type="number" min="1" max="8" value="3"></div><div class="field"><label for="bloom-word">Word</label><input id="bloom-word" value="oply"></div></div><div class="button-group"><button type="button" id="bloom-add" class="button primary">Add word</button><button type="button" id="bloom-check" class="button">Check word</button></div>${simulationControls("bloom")}<div class="metric-grid"><div class="metric"><span>Fill ratio</span><strong id="bloom-fill">0%</strong></div><div class="metric"><span>Theoretical false positive rate</span><strong id="bloom-fpr">0.0000</strong></div><div class="metric"><span>Words added</span><strong id="bloom-count">0</strong></div></div><div id="bloom-result" class="result-box" aria-live="polite">Add a word or check it.</div><div class="simulation-stage"><svg id="bloom-arrows" viewBox="0 0 700 115" role="img" aria-label="Hash functions point from the word to selected bits; selected bit numbers are listed below"></svg></div><div id="bloom-indices" class="hint"></div><div id="bloom-bits" class="bit-grid" aria-label="Filter bits"></div></div>`;
    const scope = motionScope(root);
    let bits, words, indices = [], cursor = -1, lastDrawn = -2, m, k, word = "";
    function reset() {
      player.reset();
      m = clamp(Math.floor(Number($(root, "#bloom-m").value) || 64), 16, 512);
      k = clamp(Math.floor(Number($(root, "#bloom-k").value) || 3), 1, 8);
      $(root, "#bloom-m").value = m;
      $(root, "#bloom-k").value = k;
      bits = Array(m).fill(0);
      words = new Set;
      indices = [];
      cursor = -1;
      word = "";
      $(root, "#bloom-result").textContent = "Add a word or check it.";
      draw();
    }
    function draw() {
      lastDrawn = cursor;
      const fill = bits.filter(Boolean).length;
      $(root, "#bloom-fill").textContent = `${(100 * fill / m).toFixed(1)}%`;
      $(root, "#bloom-count").textContent = words.size;
      $(root, "#bloom-fpr").textContent = Math.pow(1 - Math.exp(-k * words.size / m), k).toFixed(4);
      $(root, "#bloom-indices").textContent = indices.length ? `Selected bit indices: ${indices.join(", ")}` : "No bits selected.";
      $(root, "#bloom-bits").innerHTML = bits.map((bit, i) => `<span class="bit ${bit ? "on" : ""} ${indices.includes(i) && (cursor < 0 || indices[cursor] === i) ? "highlight" : ""}" title="Bit ${i}: ${bit}">${i}</span>`).join("");
      $(root, "#bloom-arrows").innerHTML = `<text x="350" y="20" text-anchor="middle">${esc(word || "Word")}</text>${indices.map((index, i) => {
        const x = 70 + 560 * (i + 0.5) / indices.length;
        return `<line class="bloom-arrow" x1="350" y1="30" x2="${x}" y2="75" stroke="${cursor < 0 || cursor === i ? "var(--accent)" : "var(--line)"}" stroke-width="2"/><circle cx="${x}" cy="80" r="15" fill="var(--surface2)" stroke="var(--accent)"/><text x="${x}" y="84" text-anchor="middle" style="font-size:10px">${index}</text>`;
      }).join("")}`;
    }
    function process(add) {
      word = $(root, "#bloom-word").value.trim();
      if (!word) {
        $(root, "#bloom-result").textContent = "Enter a word first.";
        return;
      }
      player.reset();
      indices = bloomHashes(word, m, k);
      cursor = -1;
      if (add) {
        indices.forEach((i) => {
          bits[i] = 1;
        });
        words.add(word);
        $(root, "#bloom-result").textContent = `Added ${word}.`;
      } else
        $(root, "#bloom-result").textContent = indices.every((i) => bits[i]) ? "Probably present" : "Definitely not present";
      draw();
      if (!scope.reduced)
        player.play();
    }
    function advance() {
      if (!indices.length || cursor >= indices.length - 1)
        return false;
      cursor++;
      return cursor < indices.length - 1;
    }
    const player = simulationPlayer(scope, root, "bloom", advance, () => {
      if (lastDrawn !== cursor)
        draw();
    }, 0.45);
    scope.listen($(root, "#bloom-add"), "click", () => process(true));
    scope.listen($(root, "#bloom-check"), "click", () => process(false));
    scope.listen($(root, "#bloom-reset"), "click", reset);
    ["#bloom-m", "#bloom-k"].forEach((selector) => scope.listen($(root, selector), "change", reset));
    reset();
    return () => scope.cleanup();
  }
};
export const labTools2 = [tcp, dnswalk, sortrace, ratelimit, raft, gitgraph, bloom];
