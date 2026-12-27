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
function prim(graph) {
  const { n, adj } = graph;
  const key = new Array(n).fill(Infinity); // cheapest known edge from the tree to v
  const parent = new Array(n).fill(-1);    // the tree vertex at the other end of that edge
  const inTree = new Array(n).fill(false); // is v already in the tree?
  const pq = new PriorityQueue();

  const edges = [];
  let total = 0;
  let components = 0;

  // The first start is vertex 0. Later starts are used only when
  // the graph is not connected and some vertices were not reached.
  for (let start = 0; start < n; start++) {
    if (inTree[start]) continue;

    components++;
    key[start] = 0;
    pq.push(0, start);

    while (!pq.isEmpty()) {
      const u = pq.pop()[1];
      if (inTree[u]) continue; // stale entry: u was already added

      inTree[u] = true;
      if (parent[u] !== -1) { // a start vertex has no parent, so no edge
        edges.push({ from: parent[u], to: u, weight: key[u] });
        total += key[u];
      }

      // u is new in the tree: did it give its neighbours a cheaper edge?
      for (const { to: v, weight } of adj[u]) {
        if (!inTree[v] && weight < key[v]) {
          key[v] = weight;
          parent[v] = u;
          pq.push(weight, v);
        }
      }
    }
  }

  return { total, edges, connected: components === 1 };
}

// ---------- 4. Print the result ----------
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

// Run main() only for "node prim.js ...", not when another file loads this one.
if (typeof require !== "undefined" && require.main === module) {
  main();
}
