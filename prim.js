// prim.js - Prim's algorithm with a priority queue.
// Usage: node prim.js file.txt

// ---------- 1. Priority queue (binary min-heap) ----------
// Stores [key, vertex] pairs. pop() always returns the smallest key.
// If two keys are equal, the smaller vertex number comes first.
class PriorityQueue {
  constructor() {
    this.heap = [];
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  // Should pair a come out before pair b?
  comesBefore(a, b) {
    if (a[0] !== b[0]) return a[0] < b[0];
    return a[1] < b[1];
  }

  swap(i, j) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
  }

  push(key, vertex) {
    this.heap.push([key, vertex]);

    // Move the new pair up while it is smaller than its parent.
    let i = this.heap.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!this.comesBefore(this.heap[i], this.heap[parent])) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  pop() {
    const smallest = this.heap[0];
    const last = this.heap.pop();

    if (this.heap.length > 0) {
      // Put the last pair at the top, then move it down to its place.
      this.heap[0] = last;
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        let best = i;
        if (left < this.heap.length && this.comesBefore(this.heap[left], this.heap[best])) best = left;
        if (right < this.heap.length && this.comesBefore(this.heap[right], this.heap[best])) best = right;
        if (best === i) break;
        this.swap(i, best);
        i = best;
      }
    }
    return smallest;
  }
}

// ---------- 2. Read the graph ----------
// Turns the file text into { n, adj }.
// adj[u] is the list of u's neighbours, each one as { to, weight }.
function parseGraph(text) {
  const numbers = text.trim().split(/\s+/).map(Number);
  const n = numbers[0];
  const m = numbers[1];

  if (numbers.length < 2 + 3 * m) {
    throw new Error("the file has fewer edges than m says");
  }

  const adj = [];
  for (let v = 0; v < n; v++) adj.push([]);

  for (let i = 0; i < m; i++) {
    const u = numbers[2 + 3 * i];
    const v = numbers[3 + 3 * i];
    const weight = numbers[4 + 3 * i];
    if (!adj[u] || !adj[v] || Number.isNaN(weight)) {
      throw new Error("edge number " + (i + 1) + " is not valid");
    }
    // The graph is undirected, so save the edge in both directions.
    adj[u].push({ to: v, weight: weight });
    adj[v].push({ to: u, weight: weight });
  }
  return { n, adj };
}

// ---------- 3. Prim's algorithm ----------
// firstStart is the vertex where the tree begins. It is optional: without it, 0.
// recorder is optional. The tests do not use it; the app does (section 4).
// The @names at the ends of lines let the recorder say which lines ran.
function prim(graph, firstStart = 0, recorder) {
  const { n, adj } = graph;
  const key = new Array(n).fill(Infinity); // cheapest known edge from the tree to v
  const parent = new Array(n).fill(-1);    // the tree vertex at the other end of that edge
  const inTree = new Array(n).fill(false); // is v already in the tree?
  const pq = new PriorityQueue();

  const edges = [];
  let total = 0;
  let components = 0;
  if (recorder) recorder.watch({ adj, key, parent, inTree, pq, edges });

  // The first start is firstStart. Later starts are used only when
  // the graph is not connected and some vertices were not reached.
  for (let i = 0; i < n; i++) {
    const start = (firstStart + i) % n; // after n - 1 comes 0 @start
    if (inTree[start]) continue; // @start

    components++;                // @start
    key[start] = 0;              // @start
    pq.push(0, start);           // @start
    if (recorder) recorder.saveStart(start);

    while (!pq.isEmpty()) {              // @pop
      const [poppedKey, u] = pq.pop();   // @pop
      if (inTree[u]) { // stale entry: u was already added @pop
        if (recorder) recorder.saveStale(poppedKey, u);
        continue; // @stale
      }

      inTree[u] = true; // @add
      if (parent[u] !== -1) { // a start vertex has no parent, so no edge @add
        edges.push({ from: parent[u], to: u, weight: key[u] }); // @edge
        total += key[u]; // @edge
      }

      // u is new in the tree: did it give its neighbours a cheaper edge?
      for (const { to: v, weight } of adj[u]) { // @add
        if (!inTree[v] && weight < key[v]) { // @check
          if (recorder) recorder.noteUpdate(v, key[v], weight);
          key[v] = weight; // @update
          parent[v] = u; // @update
          pq.push(weight, v); // @update
        }
      }
      if (recorder) recorder.saveAdd(poppedKey, u);
    }
  }

  if (recorder) recorder.saveDone();
  return { total, edges, connected: components === 1 }; // @done
}

// ---------- 4. Step recorder (for the app) ----------
// The code of prim() as the learner should see it: a list of text lines.
// We read it from the real function, so it can never differ from the code
// that runs. The recorder lines and the @names are removed.
function readPrimCode() {
  const code = [];
  const names = []; // names[i] is the @name of code[i], or null
  for (const line of prim.toString().split(/\r?\n/)) {
    if (line.trim().startsWith("if (recorder)")) continue;
    const found = line.match(/@(\w+)$/);
    names.push(found ? found[1] : null);
    code.push(line.replace(/\s*(\/\/)?\s*@\w+$/, "").replace(", recorder)", ")"));
  }
  return { code, names };
}

// Takes a "photo" (a copy) of Prim's data after every step.
class StepRecorder {
  constructor() {
    this.steps = [];
    this.updates = []; // key changes made in the current step
    this.names = readPrimCode().names;
  }

  // Remember where prim() keeps its data, so we can look at it later.
  watch(data) {
    this.data = data;
  }

  noteUpdate(vertex, oldKey, newKey) {
    this.updates.push({ vertex, oldKey, newKey });
  }

  saveStart(vertex) {
    this.save("start", vertex, null, ["start"]);
  }

  saveStale(poppedKey, vertex) {
    this.save("stale", vertex, poppedKey, ["pop", "stale"]);
  }

  saveAdd(poppedKey, vertex) {
    const ran = ["pop", "add"];
    if (this.data.parent[vertex] !== -1) ran.push("edge");
    if (this.data.adj[vertex].length > 0) ran.push("check");
    if (this.updates.length > 0) ran.push("update");
    this.save("add", vertex, poppedKey, ran);
  }

  saveDone() {
    this.save("done", null, null, ["done"]);
  }

  save(type, vertex, poppedKey, ran) {
    const { adj, key, parent, inTree, pq, edges } = this.data;

    // Candidate edges: from a tree vertex to a vertex outside the tree.
    const candidates = [];
    for (let u = 0; u < adj.length; u++) {
      if (!inTree[u]) continue;
      for (const { to, weight } of adj[u]) {
        if (inTree[to]) continue;
        const best = parent[to] === u && key[to] === weight;
        candidates.push({ from: u, to, weight, best });
      }
    }

    // The queue in the order in which its entries will come out.
    // "outdated": the entry is still waiting, but it is no longer useful, because
    // its vertex is in the tree or has a smaller key now. We say "stale" only
    // when such an entry is popped and skipped (the step type "stale").
    const queue = [...pq.heap]
      .sort((a, b) => (pq.comesBefore(a, b) ? -1 : 1))
      .map(([k, v]) => ({ key: k, vertex: v, outdated: inTree[v] || k > key[v] }));

    // Numbers of the lines that ran. Line 1 is the first line of the code.
    const lines = [];
    this.names.forEach((name, i) => {
      if (ran.includes(name)) lines.push(i + 1);
    });

    this.steps.push({
      type,                       // "start", "add", "stale" or "done"
      vertex,                     // the vertex this step is about
      poppedKey,                  // the key that came out of the queue
      updates: this.updates,      // keys that became smaller in this step
      inTree: [...inTree],
      treeEdges: [...edges],
      total: edges.reduce((sum, edge) => sum + edge.weight, 0),
      candidates,
      keys: [...key],
      parents: [...parent],
      queue,
      lines,
    });
    this.updates = [];
  }
}

// Runs Prim and also returns every step. Use it only for small graphs:
// it copies all the data at each step, which is slow for a graph like T10.
// firstStart is optional here too.
function primWithSteps(graph, firstStart = 0) {
  const recorder = new StepRecorder();
  const result = prim(graph, firstStart, recorder);
  return { ...result, steps: recorder.steps, code: readPrimCode().code };
}

// ---------- 5. Print the result ----------
function formatResult(result) {
  const connected = result.connected ? "yes" : "no";
  return `weight ${result.total} edges ${result.edges.length} connected ${connected}`;
}

function main() {
  const fileName = process.argv[2];
  if (!fileName) {
    console.error("Usage: node prim.js file.txt");
    process.exit(1);
  }
  try {
    const text = require("fs").readFileSync(fileName, "utf8");
    console.log(formatResult(prim(parseGraph(text))));
  } catch (error) {
    console.error("Error: " + error.message);
    process.exit(1);
  }
}

// Node.js only: a browser has no "module", so it skips this part.
// In the browser, <script src="prim.js"></script> is enough to use
// parseGraph and primWithSteps.
if (typeof module !== "undefined") {
  module.exports = { PriorityQueue, parseGraph, prim, primWithSteps, formatResult };

  // Run main() only for "node prim.js ...", not when another file loads this one.
  if (require.main === module) main();
}
