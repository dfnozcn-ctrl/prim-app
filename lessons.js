// lessons.js - the text and the check question of each stage.
// Only content is here. app.js puts it on the screen.
//
// Each stage has:
//   title    - the name of the stage
//   text     - a list of paragraphs
//   question - the check question
//   options  - the answers. Exactly one has correct: true.
//              "why" is shown after the learner checks that answer.
//
// The text is a short placeholder. Each TODO says what the handout still wants.

const LESSONS = [
  {
    title: "Graphs",
    // TODO: a real-life picture first (towns and roads).
    text: [
      "Think of a map with towns and roads. If we draw each town as a point and each road as a line, we get a graph.",
      "A point is called a vertex. A line that joins two vertices is called an edge.",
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
    // TODO: a drawing of a graph with costs and one of its spanning trees.
    text: [
      "Each edge has a cost, called its weight. For a road, it can be the price of building it.",
      "A spanning tree connects every vertex and has no cycles. A cycle is a path that comes back to where it started without using an edge twice.",
      "With n vertices, a spanning tree always has exactly n − 1 edges.",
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
    // TODO: the learner tries to find an MST by hand first and sees why guessing is hard.
    text: [
      "A graph can have many spanning trees. Add the weights of the edges in each one, and you get its total cost.",
      "The one with the smallest total cost is called a minimum spanning tree, or MST. Even a small graph can have too many spanning trees to try them all.",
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
    // TODO: show a wrong rule on a real graph, and why it fails.
    text: [
      "Prim's algorithm grows one tree. It begins with a single start vertex.",
      "At every step, look at all the edges that go from the tree to a vertex outside it. Add the cheapest one. Stop when every vertex is in the tree.",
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
    // TODO: show the code from prim.js and link it to the steps of stage 5.
    text: [
      "The program must find the smallest key quickly. It uses a priority queue: a list of (key, vertex) pairs that always gives back the pair with the smallest key.",
      "When a key gets smaller, the program adds a new pair and leaves the old one in the queue. The old pair is called a stale entry.",
    ],
    question: "The pair (7, 4) comes out of the queue, but vertex 4 is already in the tree. What should the program do?",
    options: [
      { text: "Skip it and take the next pair", correct: true, why: "It is a stale entry. Vertex 4 was already added with a pair that came out earlier." },
      { text: "Add vertex 4 to the tree again", correct: false, why: "Each vertex joins the tree only once. Adding it again would count an extra edge and give the wrong total." },
      { text: "Put the pair back in the queue", correct: false, why: "Vertex 4 will stay in the tree, so the pair will never be useful. It would keep coming out again." },
    ],
  },
];
