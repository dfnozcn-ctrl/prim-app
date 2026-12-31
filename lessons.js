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
    places: [[70, 150], [200, 50], [200, 250], [340, 150], [470, 150]],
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

  // The WRONG rule of stage 4: always go to the nearest neighbor of the
  // last vertex. Returns one row for each step.
  function nearestNeighborRule(graph) {
    const visited = new Set([0]);
    const rows = [];
    let last = 0;
    while (true) {
      const choices = graph.adj[last]
        .filter((edge) => !visited.has(edge.to))
        .map((edge) => ({ from: last, to: edge.to, weight: edge.weight }))
        .sort((a, b) => a.weight - b.weight);
      if (choices.length === 0) return rows;
      rows.push({ choices, chosen: choices[0] });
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
      choices: [...steps[i - 1].candidates].sort((a, b) => a.weight - b.weight),
      chosen: step.treeEdges[step.treeEdges.length - 1],
    });
  });
  const wrongRows = nearestNeighborRule(campus.graph);
  const wrongTree = wrongRows.map((row) => row.chosen);
  const wrongTotal = sum(wrongTree);

  // The first step where the two rules choose different edges.
  const d = primRows.findIndex((row, i) => show(row.chosen) !== show(wrongRows[i].chosen));
  const good = primRows[d].chosen;
  const bad = wrongRows[d].chosen;

  function rulesTable(caption, choicesTitle, rows) {
    return {
      caption,
      head: ["Step", choicesTitle, "Add"],
      rows: rows.map((row, i) => [i + 1, row.choices.map(show).join(", "), show(row.chosen)]),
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
        "This drawing is a graph. A circle is called a vertex. Two or more are called vertices. A line that joins two vertices is called an edge.",
        "H and L have an edge between them, so they are neighbors. H and S have no edge between them. To go from H to S, you must pass through other towns.",
        "A graph does not show hills or curves. It shows only what is connected to what. That is all we need here.",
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
        "Now each road has a cost: the price of building it. We write the cost on the edge. This number is called the weight of the edge.",
        { drawings: [{ ...towns, caption: "The graph with weights" }] },
        "We want to connect all the towns, but we do not need every road. The thick edges below are enough.",
        { drawings: [{ ...towns, tree: exampleTree, caption: `One spanning tree. Its total cost is ${exampleTree.map((e) => e.weight).join(" + ")} = ${sum(exampleTree)}.` }] },
        "The thick edges are a spanning tree. A spanning tree connects every vertex and has no cycles. A cycle is a path that comes back to where it started without using an edge twice. For example, H–L–O–H is a cycle in the full graph.",
        { heading: "Why does it have n − 1 edges?" },
        "We write n for the number of vertices. Here n = 5.",
        "Start with one town and no roads. Each new road brings one new town into the tree. One town is there from the start, so the other 4 towns need 4 roads. That is 5 − 1 = 4, or n − 1.",
        "With one edge more, we join two towns that are already connected. This makes a cycle. With one edge less, at least one town is not connected to the others.",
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
        "A graph can have many spanning trees. We want the one with the smallest total cost. It is called a minimum spanning tree, or MST.",
        { heading: "Try it yourself" },
        "Click an edge to add it. Click it again to remove it. Connect all the towns as cheaply as you can.",
        { tryTree: towns },
        { heading: "Why is it hard to guess?" },
        `This graph is small, but it has ${countSpanningTrees(towns.graph)} different spanning trees. A bigger graph can have millions. We cannot try them all.`,
        "Taking the cheapest edges without looking does not work. They can make a cycle and leave a town out.",
        "Also, when you find a good tree, you cannot be sure that no cheaper one exists. We need a rule that always gives the cheapest tree. Prim's algorithm is such a rule.",
      ],
      question: "What is a minimum spanning tree?",
      options: [
        { text: "The spanning tree with the fewest edges", correct: false, why: "All spanning trees of a graph have the same number of edges, n − 1. We compare their total cost instead." },
        { text: "The n − 1 cheapest edges of the graph", correct: false, why: "The cheapest edges may form a cycle and leave a vertex out. Then they are not a spanning tree." },
        { text: "A spanning tree with the smallest total cost", correct: true, why: "It connects every vertex without cycles, and no other spanning tree costs less." },
      ],
    },
    {
      title: "Prim's idea",
      text: [
        "Prim's algorithm grows one tree. It begins with one start vertex. Here we start at vertex 0.",
        "At every step, look at all the edges that go from the tree to a vertex outside it. These are the candidate edges. Add the cheapest one. Stop when every vertex is in the tree.",
        { drawings: [{ ...campus, tree: prim1.edges, caption: `The tree that Prim's algorithm finds. Total cost: ${prim1.total}.` }] },
        "We write 0–2 (3) for the edge between 0 and 2 with weight 3.",
        { table: rulesTable("Prim: the cheapest edge that leaves the tree", "Candidate edges", primRows) },
        { heading: "A rule that looks good but is wrong" },
        "Here is another rule: always go to the nearest neighbor of the last vertex. It looks only at the edges of the vertex we added last.",
        { drawings: [{ ...campus, tree: wrongTree, wrong: true, caption: `The tree of the wrong rule. Total cost: ${wrongTotal}.` }] },
        { table: rulesTable("Wrong rule: the nearest neighbor of the last vertex", "Edges of the last vertex", wrongRows) },
        { heading: "Why does it fail?" },
        `Look at step ${d + 1}. The last vertex is ${bad.from}, so the wrong rule sees only the edges of ${bad.from}. It adds ${show(bad)}.`,
        `But vertex ${good.from} is in the tree too, and the edge ${show(good)} also goes to vertex ${good.to}. It is cheaper. The wrong rule has forgotten vertex ${good.from}. Prim looks at every vertex in the tree, so it finds this edge.`,
        `In the end, the wrong rule pays ${wrongTotal} and Prim pays ${prim1.total}. On other graphs, the wrong rule can also get stuck: all neighbors of the last vertex are already in the tree, but some vertices are still outside.`,
      ],
      question: "Which edge does Prim's algorithm add next?",
      options: [
        { text: "The cheapest edge from the last vertex we added", correct: false, why: "This looks at only one vertex. A cheaper edge may leave the tree from a vertex we added earlier." },
        { text: "The cheapest edge that leaves the tree", correct: true, why: "We look at the edges from every vertex in the tree to the outside, and take the cheapest." },
        { text: "The cheapest unused edge in the whole graph", correct: false, why: "That edge may not touch our tree, or it may join two vertices that are already in the tree and make a cycle." },
      ],
    },
    {
      title: "Prim step by step",
      text: [
        "Now run the algorithm one step at a time. For every vertex outside the tree, we keep a number called its key.",
      ],
      question: "What is the key of a vertex outside the tree?",
      options: [
        { text: "The total cost of the path from the start vertex", correct: false, why: "Prim does not add up the costs along a path. The key is the weight of one edge only." },
        { text: "The number of edges between it and the start vertex", correct: false, why: "Prim compares the weights of edges. It does not count edges." },
        { text: "The weight of the cheapest edge that joins it to the tree", correct: true, why: "If no edge joins it to the tree yet, its key is infinity." },
      ],
    },
    {
      title: "From idea to program",
      text: [
        "In stage 5, you looked for the smallest key at every step. A program must do this quickly, even with 100000 vertices. It uses a priority queue.",
        { heading: "The priority queue" },
        "A priority queue is a waiting line where the smallest key always leaves first. Each entry is a pair: (key, vertex). To push means to put a pair in. To pop means to take out the pair with the smallest key.",
        { heading: "Outdated and stale entries" },
        "Sometimes a key gets smaller. Then the program pushes a new pair. It does not look for the old pair, so the old pair stays in the queue.",
        "While the old pair is waiting, we call it outdated. Later it is popped, but its vertex is already in the tree. Now we call it stale, and the program skips it.",
        { heading: "The steps and the code" },
        `Follow the pair ${oldPair} on the campus graph. Choose a step. You see the queue after that step, and the lines of our program that ran.`,
        {
          stepViewer: {
            code: prim1.code,
            moments: [
              { label: "Start", step: steps[0], note: `The program gives vertex ${steps[0].vertex} the key 0 and pushes it.` },
              { label: `${oldPair} is pushed`, step: steps[pushed], note: `Vertex ${steps[pushed].vertex} joins the tree. It has an edge to vertex ${v} with weight ${oldKey}, so the program pushes ${oldPair}.` },
              { label: `${oldPair} becomes outdated`, step: steps[outdated], note: `Vertex ${steps[outdated].vertex} joins the tree. It has a cheaper edge to vertex ${v}, so the program pushes ${newPair}. The old pair ${oldPair} is now outdated.` },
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
              ["The key of vertex v", "key[v]"],
              ["The tree vertex that v will join", "parent[v]"],
              ["The edges of the tree", "edges"],
              ["Take the smallest pair", "pq.pop()"],
              ["A key gets smaller", "key[v] = weight, then pq.push(weight, v)"],
            ],
          },
        },
      ],
      question: "The pair (7, 4) comes out of the queue, but vertex 4 is already in the tree. What should the program do?",
      options: [
        { text: "Skip it and take the next pair", correct: true, why: "It is a stale entry. Vertex 4 was already added with a pair that came out earlier." },
        { text: "Add vertex 4 to the tree again", correct: false, why: "Each vertex joins the tree only once. Adding it again would count an extra edge and give the wrong total." },
        { text: "Put the pair back in the queue", correct: false, why: "Vertex 4 will stay in the tree, so the pair will never be useful. It would keep coming out again." },
      ],
    },
  ];
})();
