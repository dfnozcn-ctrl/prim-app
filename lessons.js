// lessons.js - the text, drawings and check question of each stage.
// Only content is here. app.js puts it on the screen.
//
// Each stage has:
//   title    - the name of the stage
//   text     - a list of parts. A part is a paragraph (plain text) or an object:
//                { heading }            a small title
//                { drawings }           one or more graph drawings
//                { table }              a table
//                { tryTree }            the "build a tree" exercise
//                { stepViewer }         steps of Prim next to the real code
//   question - the check question
//   options  - the answers. Exactly one has correct: true.
//              "why" is shown after the learner checks that answer.
//
// Every MST, total cost and step comes from prim.js when the page opens.

// The function around everything keeps the names here (campus, towns...)
// away from the other files. Only LESSONS can be seen outside.
const LESSONS = (function () {
  "use strict";

  // ---------- 1. The two graphs ----------
  // places: where to draw each vertex. names: what to write on it.
  const towns = {
    graph: parseGraph("5 8  0 1 4  0 2 2  1 2 3  1 3 6  2 3 7  3 4 5  1 4 8  2 4 9"),
    names: ["H", "L", "O", "R", "S"],
    places: [[70, 150], [200, 50], [200, 250], [330, 150], [500, 150]],
    // Where the map writes each name, measured from the middle of the house.
    // These places are chosen so that no name touches a road.
    nameOffsets: [[-27, -44], [0, -37], [0, 35], [54, 21], [24, 43]],
  };
  const townNames = ["Hilltown", "Lakeside", "Oldbridge", "Riverton", "Southport"];

  // T1, the campus graph
  const campus = {
    graph: parseGraph("7 11  0 1 4  0 2 3  1 2 5  1 3 6  2 4 7  3 4 2  3 5 9  4 5 8  4 6 10  5 6 1  1 4 11"),
    names: ["0", "1", "2", "3", "4", "5", "6"],
    places: [[50, 150], [170, 50], [170, 250], [330, 50], [330, 250], [480, 50], [480, 250]],
  };

  // ---------- 2. Small helpers ----------
  // One spanning tree of the towns. It is only an example, not the cheapest.
  const exampleTree = [[0, 1], [0, 2], [1, 3], [1, 4]].map(([from, to]) => ({
    from, to, weight: towns.graph.adj[from].find((edge) => edge.to === to).weight,
  }));

  function sum(edges) {
    return edges.reduce((total, edge) => total + edge.weight, 0);
  }

  // Writes an edge as "0–2 (3)": from 0 to 2 with weight 3.
  function show(edge) {
    return `${edge.from}–${edge.to} (${edge.weight})`;
  }

  // The WRONG rule of stage 4: always go to the nearest neighbour of the
  // last vertex that is not in the tree yet. Returns one row for each step.
  function nearestNeighbourRule(graph) {
    const visited = new Set([0]);
    const rows = [];
    let last = 0;
    while (true) {
      const choices = graph.adj[last]
        .filter((edge) => !visited.has(edge.to))
        .map((edge) => ({ from: last, to: edge.to, weight: edge.weight }))
        .sort((a, b) => a.weight - b.weight);
      if (choices.length === 0) return rows;
      rows.push({ tree: [...visited], choices, chosen: choices[0] });
      last = choices[0].to;
      visited.add(last);
    }
  }

  // How many spanning trees does the graph have? It tries every group of
  // n - 1 edges and counts the groups without a cycle. Only for tiny graphs.
  function countSpanningTrees(graph) {
    const edges = [];
    graph.adj.forEach((list, u) => list.forEach(({ to }) => { if (u < to) edges.push([u, to]); }));

    // group[v] says which vertices are already connected to each other.
    function count(next, needed, group) {
      if (needed === 0) return 1;
      if (next === edges.length) return 0;
      const [u, v] = edges[next];
      let result = count(next + 1, needed, group); // without this edge
      if (group[u] !== group[v]) {                 // with it, if it makes no cycle
        result += count(next + 1, needed - 1, group.map((g) => (g === group[v] ? group[u] : g)));
      }
      return result;
    }
    return count(0, graph.n - 1, graph.adj.map((_, v) => v));
  }

  // ---------- 3. Results that the lessons show ----------
  const prim1 = primWithSteps(campus.graph);
  const steps = prim1.steps;

  // Stage 4: the candidate edges before each choice of Prim.
  const primRows = [];
  steps.forEach((step, i) => {
    if (step.type !== "add" || step.treeEdges.length === steps[i - 1].treeEdges.length) return;
    primRows.push({
      tree: steps[i - 1].inTree.flatMap((inside, vertex) => (inside ? [vertex] : [])),
      choices: [...steps[i - 1].candidates].sort((a, b) => a.weight - b.weight),
      chosen: step.treeEdges[step.treeEdges.length - 1],
    });
  });
  const wrongRows = nearestNeighbourRule(campus.graph);
  const wrongTree = wrongRows.map((row) => row.chosen);
  const wrongTotal = sum(wrongTree);

  // The first step where the two rules choose different edges.
  const d = primRows.findIndex((row, i) => show(row.chosen) !== show(wrongRows[i].chosen));
  const good = primRows[d].chosen;
  const bad = wrongRows[d].chosen;

  function rulesTable(caption, choicesTitle, rows) {
    return {
      caption,
      head: ["Step", "In the tree", choicesTitle, "Add"],
      rows: rows.map((row, i) => [i + 1, [...row.tree].sort((a, b) => a - b).join(", "), row.choices.map(show).join(", "), show(row.chosen)]),
    };
  }

  // Stage 6: follow the first stale entry of T1 from its push to its pop.
  const popped = steps.findIndex((step) => step.type === "stale");
  const oldKey = steps[popped].poppedKey;
  const v = steps[popped].vertex;
  const oldPair = `(${oldKey}, ${v})`;
  const pushed = steps.findIndex((s) => s.updates.some((u) => u.vertex === v && u.newKey === oldKey));
  const outdated = steps.findIndex((s) => s.queue.some((q) => q.vertex === v && q.key === oldKey && q.outdated));
  const joined = steps.findIndex((s) => s.type === "add" && s.vertex === v);
  const newPair = `(${steps[joined].poppedKey}, ${v})`;

  // ---------- 4. The six stages ----------
  return [
    {
      title: "Graphs",
      text: [
        "Here is a map. It has five towns. Some towns have a road between them.",
        { drawings: [{ ...towns, map: true, names: townNames, hideWeights: true, caption: "A map of towns and roads" }] },
        "Now we make the map simpler. We draw each town as a circle and each road as a line. We write only the first letter of each town.",
        { drawings: [{ ...towns, hideWeights: true, caption: "The same map as a graph" }] },
        "This is a graph. A circle is called a vertex. Two or more are called vertices. A line that joins two vertices is called an edge.",
        "H and L have an edge between them, so they are neighbours. H and S are not neighbours. To go from H to S, you need a path through other vertices, for example H, L, S. A path never visits a vertex twice.",
        "You can drive on each road in both directions, so H–L and L–H are the same edge. A graph like this is called undirected.",
        "A graph does not show hills or curves. Only the connections matter, not the drawing.",
      ],
      question: "On a map of towns and roads, what is an edge?",
      options: [
        { text: "A town", correct: false, why: "A town is a point on the map, so it is a vertex. An edge is a line that joins two points." },
        { text: "A road between two towns", correct: true, why: "An edge joins two vertices, as a road joins two towns." },
        { text: "The whole map", correct: false, why: "The whole map, with all its towns and roads, is the graph. An edge is only one part of it." },
      ],
    },
    {
      title: "Weights and spanning trees",
      text: [
        "Now each road has a cost: the price of building it. We write the cost on the edge. This number is called the weight of the edge, and the graph is now a weighted graph.",
        { drawings: [{ ...towns, caption: "The graph with weights" }] },
        "We want to connect all the towns, but we do not need every road. The thick edges below are enough.",
        { drawings: [{ ...towns, tree: exampleTree, caption: `One spanning tree. Its total cost is ${exampleTree.map((e) => e.weight).join(" + ")} = ${sum(exampleTree)}.` }] },
        "First, two new words. A graph is connected if there is a path between every two vertices. A cycle starts at a vertex, moves along at least 3 edges and comes back to the same vertex. It visits every other vertex on its way only once. For example, H, L, O, H is a cycle in the full graph.",
        "A tree is a connected graph without cycles. The thick edges are a spanning tree: they touch every vertex, they are connected, and they have no cycle.",
        "The weight of a tree is the sum of the weights of its edges. Here it is the same as the total cost.",
        { heading: "Why does it have n − 1 edges?" },
        "We write n for the number of vertices. Here n = 5.",
        "Start with one town and no roads. Each new road brings one new town into the tree. One town is there from the start, so the other 4 towns need 4 roads. That is 5 − 1 = 4, or n − 1.",
        "If we add one more edge to the tree, it joins two towns that are already connected, so it closes a cycle. If we remove one edge, the tree splits into two parts.",
      ],
      question: "A spanning tree connects 6 towns. How many roads does it have?",
      options: [
        { text: "5", correct: true, why: "There are 6 vertices, so there are 6 − 1 = 5 edges." },
        { text: "6", correct: false, why: "If 6 roads connect 6 towns, at least one cycle appears. A tree has no cycles, so one road is too many." },
        { text: "4", correct: false, why: "4 roads can connect at most 5 towns, so at least one town would be left out." },
      ],
    },
    {
      title: "The MST problem",
      text: [
        "A graph can have many spanning trees. We want one with the smallest total cost. It is called a minimum spanning tree, or MST.",
        { heading: "Try it yourself" },
        "Click an edge to add it. Click it again to remove it. Connect all the towns as cheaply as you can.",
        { tryTree: towns },
        { heading: "Why is it hard to guess?" },
        `This graph is small, but it has ${countSpanningTrees(towns.graph)} different spanning trees. A bigger graph can have millions. We cannot try them all.`,
        "Taking the cheapest edges without looking does not work. They can close a cycle and leave a town out.",
        "Also, when you find a good tree, you cannot be sure that no cheaper one exists. We need a rule that always gives the cheapest tree. Prim's algorithm is such a rule.",
      ],
      question: "What is a minimum spanning tree?",
      options: [
        { text: "The spanning tree with the fewest edges", correct: false, why: "All spanning trees of a graph have the same number of edges, n − 1. We compare their total cost instead." },
        { text: "The n − 1 cheapest edges of the graph", correct: false, why: "The cheapest edges may close a cycle and leave a vertex out. Then they are not a spanning tree." },
        { text: "A spanning tree with the smallest total cost", correct: true, why: "It connects every vertex without cycles, and no other spanning tree costs less." },
      ],
    },
    {
      title: "Prim's idea",
      text: [
        "A university wants to connect its 7 buildings with cables, as cheaply as possible. The drawing below is the campus graph. Each vertex is a building and each edge is a possible cable.",
        "Prim's algorithm grows one tree. It begins with one start vertex. Here we start at vertex 0.",
        "At every step, look at all the edges that leave the tree. One end is in the tree and the other end is not. These are the candidate edges. Add the cheapest one, together with its new vertex. Stop when every vertex is in the tree.",
        { drawings: [{ ...campus, tree: prim1.edges, caption: `The tree that Prim's algorithm finds, an MST. Total weight: ${prim1.total}.` }] },
        "We write 0–2 (3) for the edge between 0 and 2 with weight 3.",
        { table: rulesTable("Prim: the cheapest edge that leaves the tree", "Candidate edges", primRows) },
        { heading: "Why does Prim's rule work?" },
        "At each step there are two groups: the vertices in the tree and the vertices outside it. This is called a cut. Every spanning tree must use at least one edge between the two groups.",
        "Suppose a spanning tree does not use the cheapest edge between them. Then we can swap one of its edges for the cheapest one. The tree still connects everything, and it does not cost more. So taking the cheapest edge is always safe. This is called the cut property.",
        { heading: "A rule that looks good but is wrong" },
        "Here is another rule: stand on the last vertex, and always go to its nearest neighbour that is not in the tree yet. This rule looks only at the vertex we added last.",
        { drawings: [{ ...campus, tree: wrongTree, wrong: true, caption: `The tree of the wrong rule. Total weight: ${wrongTotal}.` }] },
        { table: rulesTable("Wrong rule: the nearest neighbour of the last vertex", "Edges of the last vertex", wrongRows) },
        { heading: "Why does it fail?" },
        `Look at step ${d + 1}. The last vertex is ${bad.from}, so the wrong rule sees only the edges of ${bad.from}. It adds ${show(bad)}.`,
        `But vertex ${good.from} is in the tree too, and the edge ${show(good)} also goes to vertex ${good.to}. It is cheaper. The wrong rule has forgotten vertex ${good.from}. Prim compares all the edges that leave the tree, so it finds this edge.`,
        `In the end, the wrong rule builds a tree of weight ${wrongTotal} instead of ${prim1.total}. On other graphs, the wrong rule can also get stuck: all neighbours of the last vertex are already in the tree, but some vertices are still outside.`,
      ],
      question: "Which edge does Prim's algorithm add next?",
      options: [
        { text: "The cheapest edge from the last vertex we added", correct: false, why: "This looks at only one vertex. A cheaper edge may leave the tree from a vertex we added earlier." },
        { text: "The cheapest edge that leaves the tree", correct: true, why: "We look at the edges from every vertex in the tree to the outside, and take the cheapest." },
        { text: "The cheapest unused edge in the whole graph", correct: false, why: "That edge may not touch our tree, or it may join two vertices that are already in the tree and close a cycle." },
      ],
    },
    {
      title: "Prim step by step",
      text: [
        "Now run the algorithm one step at a time. For every vertex outside the tree, we keep a number called its key.",
        "The key is the best offer that the tree has made to this vertex: the weight of the cheapest edge found so far that joins it to the tree. The next vertex to join is the one with the smallest key.",
      ],
      question: "What is the key of a vertex outside the tree?",
      options: [
        { text: "The total cost of the path from the start vertex", correct: false, why: "The key is not a distance from the start vertex. It is the weight of one edge only." },
        { text: "The number of edges between it and the start vertex", correct: false, why: "Prim compares the weights of edges. It does not count edges." },
        { text: "The weight of the cheapest edge found so far that joins it to the tree", correct: true, why: "This is its best offer. If no edge from the tree reaches it yet, its key is infinity (∞)." },
      ],
    },
    {
      title: "From idea to program",
      text: [
        "In stage 5, you looked for the smallest key at every step. A program must do this quickly, even with 100000 vertices. It uses a priority queue.",
        { heading: "The priority queue" },
        "A priority queue is like a waiting line, but the pair with the smallest key is always on top and comes out first. Each entry is a pair: (key, vertex). To push means to put a pair in. To pop means to take out the pair with the smallest key.",
        { heading: "Outdated and stale entries" },
        "Sometimes a vertex gets a better offer, so its key goes down. Then the program pushes a new pair. The old pair is now outdated, but it stays in the queue.",
        "The new pair has the smaller key, so it comes out first, and the vertex joins the tree. When the old pair comes out later, its vertex is already in the tree. Now the pair is stale, and the program skips it. This method is called lazy deletion.",
        { heading: "The steps and the code" },
        `Follow the pair ${oldPair} on the campus graph. Choose a step. You see the queue after that step, and the lines of our program that ran.`,
        {
          stepViewer: {
            code: prim1.code,
            moments: [
              { label: "Start", step: steps[0], note: `The program gives vertex ${steps[0].vertex} the key 0 and pushes it.` },
              { label: `${oldPair} is pushed`, step: steps[pushed], note: `Vertex ${steps[pushed].vertex} joins the tree. It has an edge to vertex ${v} with weight ${oldKey}, so the program pushes ${oldPair}.` },
              { label: `${oldPair} becomes outdated`, step: steps[outdated], note: `Vertex ${steps[outdated].vertex} joins the tree. It makes a better offer to vertex ${v}, so the program pushes ${newPair}. The old pair ${oldPair} is now outdated.` },
              { label: `Vertex ${v} joins the tree`, step: steps[joined], note: `The program pops ${newPair}, because it has the smallest key. Vertex ${v} joins the tree. The pair ${oldPair} is still waiting.` },
              { label: `${oldPair} is stale`, step: steps[popped], note: `The program pops ${oldPair}, but vertex ${v} is already in the tree. The entry is stale. "continue" means: skip the rest and pop the next pair. The tree does not change.` },
            ],
          },
        },
        {
          table: {
            caption: "What you saw in stage 5, and its name in the code",
            head: ["In stage 5", "In the code"],
            rows: [
              ["Is vertex v in the tree?", "inTree[v]"],
              ["The key of vertex v (its best offer)", "key[v]"],
              ["The tree vertex at the other end of that cheapest edge", "parent[v]"],
              ["The edges of the tree", "edges"],
              ["Take the smallest pair", "pq.pop()"],
              ["Vertex v gets a better offer", "key[v] = weight, then pq.push(weight, v)"],
            ],
          },
        },
      ],
      question: "The pair (7, 4) comes out of the queue, but vertex 4 is already in the tree. What should the program do?",
      options: [
        { text: "Skip it and take the next pair", correct: true, why: "It is a stale entry. Vertex 4 was already added with a pair that came out earlier." },
        { text: "Add vertex 4 to the tree again", correct: false, why: "Each vertex joins the tree only once. Without the stale test, its edge would be added twice and the total would be wrong." },
        { text: "Put the pair back in the queue", correct: false, why: "Vertex 4 will stay in the tree, so the pair will never be useful. It would keep coming out again." },
      ],
    },
  ];
})();
