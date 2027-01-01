// stage5.js - the step by step screen of stage 5.
// It shows the steps that prim.js recorded. It never runs Prim's rules itself.
// It has two modes: "Watch" (Next and Back) and "Your turn" (the learner picks).

// Everything is inside one function that runs at once. Names made in here
// are not visible in the other files, so they cannot clash.
(function () {
  // ---------- 1. The graph and its recorded steps ----------
  // T1, the campus graph from the handout: "n m", then one edge "u v w" per line.
  const graphText = `7 11
0 1 4
0 2 3
1 2 5
1 3 6
2 4 7
3 4 2
3 5 9
4 5 8
4 6 10
5 6 1
1 4 11`;

  // Where to draw each vertex. This is only for the picture.
  const positions = [
    { x: 50, y: 170 },  // vertex 0
    { x: 190, y: 60 },  // vertex 1
    { x: 190, y: 280 }, // vertex 2
    { x: 370, y: 60 },  // vertex 3
    { x: 370, y: 280 }, // vertex 4
    { x: 550, y: 60 },  // vertex 5
    { x: 550, y: 280 }, // vertex 6
  ];

  const graph = parseGraph(graphText);
  const { code } = primWithSteps(graph); // the code is the same for every start vertex
  let steps;       // the recorded steps for the chosen start vertex
  let current;     // Watch mode: the number of the step (0 is the first)
  let shown;       // the step that is on the screen now, in both modes

  // ---------- 2. The fixed parts of the screen ----------
  const box = document.getElementById("stage5");
  box.innerHTML = `
    <div class="s5-controls s5-modes">
      <div class="s5-controls" role="group" aria-label="Mode">
        <button type="button" class="s5-watch-mode">Watch</button>
        <button type="button" class="s5-turn-mode">Your turn</button>
      </div>
      <label>Start vertex <select class="s5-start" autocomplete="off"></select></label>
    </div>
    <div class="s5-controls s5-watch-bar">
      <button type="button" class="s5-back">Back one step</button>
      <button type="button" class="s5-next">Next step</button>
      <span class="s5-count"></span>
    </div>
    <div class="s5-controls s5-turn-bar" hidden>
      <button type="button" class="s5-again" hidden>Try again</button>
      <span class="s5-score"></span>
    </div>
    <p class="s5-sentence" aria-live="polite"></p>
    <p class="s5-same" aria-live="polite"></p>

    <div class="s5-main">
      <div>
        <svg class="s5-graph" viewBox="0 0 600 340"></svg>
        <ul class="s5-legend">
          <li><svg viewBox="0 0 40 12"><line class="s5-edge tree" x1="0" y1="6" x2="40" y2="6"/></svg> tree edge</li>
          <li><svg viewBox="0 0 40 12"><line class="s5-edge candidate" x1="0" y1="6" x2="40" y2="6"/></svg> candidate edge</li>
          <li><svg viewBox="0 0 40 12"><line class="s5-edge" x1="0" y1="6" x2="40" y2="6"/></svg> other edge</li>
        </ul>
      </div>
      <pre class="s5-code" tabindex="0" role="region" aria-label="Code of Prim's algorithm"></pre>
    </div>

    <div class="s5-lists">
      <section><h2>Tree edges</h2><div class="s5-tree"></div></section>
      <section><h2>Candidate edges</h2><div class="s5-candidates"></div></section>
      <section><h2>Keys of outside vertices</h2><div class="s5-keys"></div></section>
      <section class="s5-queue-box"><h2>Priority queue (key, vertex)</h2><div class="s5-queue"></div></section>
    </div>`;

  // A short way to find one part of the screen by its class name.
  function part(name) {
    return box.querySelector(".s5-" + name);
  }

  // ---------- 3. Small helpers ----------
  function showKey(key) {
    return key === Infinity ? "∞" : String(key);
  }

  // Makes an HTML list, or shows a short text when there is nothing to list.
  function makeList(items, emptyText) {
    if (items.length === 0) return `<p>${emptyText}</p>`;
    return "<ul>" + items.map((item) => `<li>${item}</li>`).join("") + "</ul>";
  }

  // [1, 2, 4] becomes "1, 2 and 4"
  function joinNumbers(numbers) {
    if (numbers.length === 1) return String(numbers[0]);
    return numbers.slice(0, -1).join(", ") + " and " + numbers[numbers.length - 1];
  }

  // Is the edge between a and b in this list? The direction does not matter.
  function hasEdge(list, a, b) {
    return list.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  }

  // ---------- 4. The sentence that explains the step ----------
  function explain(step) {
    const v = step.vertex;

    if (step.type === "start") {
      return `We start at vertex ${v}, so we give it key 0 and put it in the queue.`;
    }
    if (step.type === "stale") {
      return `The pair (${step.poppedKey}, ${v}) is stale: vertex ${v} is already in the tree, so we skip it.`;
    }
    if (step.type === "done") {
      return `The queue is empty, so we are finished: the tree has ${step.treeEdges.length} edges and costs ${step.total}.`;
    }

    // The type is "add".
    let text;
    if (step.parents[v] === -1) {
      text = `Vertex ${v} comes out of the queue and is the first vertex of the tree`;
    } else {
      text = `Vertex ${v} has the smallest key (${step.poppedKey}), so it joins the tree with edge ${step.parents[v]}–${v}`;
    }
    if (step.updates.length > 0) {
      const changed = joinNumbers(step.updates.map((update) => update.vertex));
      text += step.updates.length === 1
        ? `, and vertex ${changed} gets a smaller key`
        : `, and vertices ${changed} get smaller keys`;
    }
    return text + ".";
  }

  // The text at the end: does the start vertex change the tree?
  // It runs prim() from prim.js from every start vertex and compares the trees.
  function compareStarts() {
    const results = graph.adj.map((_, start) => prim(graph, start));

    // Write a tree as one text, so that two trees are easy to compare. The
    // order of the edges and their direction do not matter, so sort them away.
    const trees = results.map((result) =>
      result.edges
        .map((e) => Math.min(e.from, e.to) + "–" + Math.max(e.from, e.to))
        .sort()
        .join(", ")
    );
    const sameTotal = results.every((result) => result.total === results[0].total);
    const sameTree = trees.every((tree) => tree === trees[0]);

    // A Set keeps each value only once, so equal weights would make it smaller.
    const weights = graph.adj.flatMap((list, u) => list.filter((e) => u < e.to).map((e) => e.weight));
    const allDifferent = new Set(weights).size === weights.length;

    if (!sameTotal) return ""; // never happens in a connected graph
    let text = `Try another start vertex: the total is still ${results[0].total}`;
    if (sameTree) text += `, and the tree has the same ${results[0].edges.length} edges`;
    text += ".";
    if (sameTree && allDifferent) {
      text += " Why? All weights in this graph are different, so there is only one MST." +
        " Only the order in which the edges join can change.";
    }
    return text;
  }
  const sameText = compareStarts(); // it never changes, so find it only once

  function showSameText(step) {
    part("same").textContent = step.type === "done" ? sameText : "";
  }

  // ---------- 5. Draw the graph ----------
  // canPick is true when the learner may choose a vertex ("Your turn").
  function drawGraph(step, canPick) {
    let lines = "";
    let weights = "";
    let circles = "";

    for (let u = 0; u < graph.n; u++) {
      for (const { to: v, weight } of graph.adj[u]) {
        if (v < u) continue; // every edge is saved twice, so draw it only once
        const a = positions[u];
        const b = positions[v];

        let kind = "";
        if (hasEdge(step.treeEdges, u, v)) kind = "tree";
        else if (hasEdge(step.candidates, u, v)) kind = "candidate";

        lines += `<line class="s5-edge ${kind}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;

        const middleX = (a.x + b.x) / 2;
        const middleY = (a.y + b.y) / 2;
        weights += `<circle class="s5-weight-back" cx="${middleX}" cy="${middleY}" r="14"/>
          <text class="s5-weight" x="${middleX}" y="${middleY}">${weight}</text>`;
      }
    }

    positions.forEach(({ x, y }, v) => {
      let kind = step.inTree[v] ? "in-tree" : "";
      if (v === step.vertex && !canPick) kind += " current";
      const drawing = `<circle class="s5-vertex ${kind}" cx="${x}" cy="${y}" r="20"/>
        <text class="s5-name ${kind}" x="${x}" y="${y}">${v}</text>`;

      if (canPick) {
        // tabindex="0" lets the Tab key reach the vertex. role and aria-label
        // tell a screen reader that it is a button, and which one.
        const place = step.inTree[v] ? "in the tree" : `outside the tree, key ${showKey(step.keys[v])}`;
        circles += `<g class="s5-pick" data-vertex="${v}" tabindex="0" role="button"
          aria-label="Vertex ${v}, ${place}">${drawing}</g>`;
      } else {
        circles += drawing;
      }

      if (!step.inTree[v]) {
        const keyY = y > 200 ? y + 38 : y - 36; // below the bottom row, above the others
        circles += `<text class="s5-key" x="${x}" y="${keyY}">key ${showKey(step.keys[v])}</text>`;
      }
    });

    // Later things are drawn on top, so the lines come first.
    const svg = part("graph");
    svg.innerHTML = lines + weights + circles;
    svg.setAttribute("role", canPick ? "group" : "img");
    svg.setAttribute("aria-label", canPick
      ? "The campus graph. Choose the vertex that joins the tree next."
      : "The campus graph. The lists below give the same information as text.");
  }

  // ---------- 6. The four lists ----------
  function showLists(step) {
    part("tree").innerHTML =
      makeList(step.treeEdges.map((e) => `${e.from}–${e.to}, weight ${e.weight}`), "None yet.") +
      `<p><strong>Total: ${step.total}</strong></p>`;

    part("candidates").innerHTML = makeList(
      step.candidates.map((e) => `${e.from}–${e.to}, weight ${e.weight}`),
      "None."
    );

    const keys = [];
    step.keys.forEach((key, v) => {
      if (step.inTree[v]) return; // only the vertices outside the tree
      let reason = "no edge yet";
      if (step.parents[v] !== -1) reason = `edge ${step.parents[v]}–${v}`;
      else if (key !== Infinity) reason = "start vertex";
      keys.push(`Vertex ${v}: <strong>${showKey(key)}</strong> (${reason})`);
    });
    part("keys").innerHTML = makeList(keys, "Every vertex is in the tree.");

    part("queue").innerHTML = makeList(
      step.queue.map((q) =>
        q.outdated
          ? `<span class="s5-outdated">(${q.key}, ${q.vertex})</span> outdated`
          : `(${q.key}, ${q.vertex})`
      ),
      "The queue is empty."
    );
  }

  // ---------- 7. The code ----------
  // Make one row per code line. textContent shows signs like < as normal text.
  const codeInner = document.createElement("code");
  const codeRows = code.map((text, i) => {
    const row = document.createElement("span");
    row.textContent = String(i + 1).padStart(2) + "  " + text;
    // A long line wraps. Its next part starts a little to the right of its first
    // part: 4 signs for the line number, the spaces of the line, and 2 more.
    const spaces = text.length - text.trimStart().length;
    row.style.setProperty("--indent", 4 + spaces + 2 + "ch");
    codeInner.append(row);
    return row;
  });
  part("code").append(codeInner);

  // ran is false when no code ran, for example after a wrong pick.
  // Then no line is highlighted and the code box does not scroll.
  function highlightCode(step, ran) {
    codeRows.forEach((row, i) => {
      row.className = ran && step.lines.includes(i + 1) ? "s5-active" : "";
    });
    if (ran) scrollCode();
  }

  // Scroll inside the code box (not the page) to the first highlighted line.
  function scrollCode() {
    const firstRow = codeRows[shown.lines[0] - 1];
    part("code").scrollTop = firstRow.offsetTop - 40;
  }

  // A hidden box cannot scroll, so scroll again when app.js shows the stage.
  new ResizeObserver(scrollCode).observe(part("code"));

  // ---------- 8. Watch mode ----------
  function showStep() {
    const step = steps[current];
    shown = step;
    part("count").textContent = `Step ${current + 1} of ${steps.length}`;
    part("sentence").textContent = explain(step);
    part("sentence").className = "s5-sentence";
    showSameText(step);
    drawGraph(step, false);
    showLists(step);
    highlightCode(step, true);

    const back = part("back");
    const next = part("next");
    const focused = document.activeElement;
    back.disabled = current === 0;
    next.disabled = current === steps.length - 1;

    // A disabled button loses the keyboard focus, so move it to the other one.
    if (focused === back && back.disabled) next.focus();
    if (focused === next && next.disabled) back.focus();
  }

  part("back").addEventListener("click", () => {
    current--;
    showStep();
  });

  part("next").addEventListener("click", () => {
    current++;
    showStep();
  });

  // ---------- 9. Your turn mode ----------
  let turnStep;   // the number of the last step that was done in this mode
  let turnLines;  // the code lines that ran for the last correct pick
  let wrongPicks;
  let message;    // the feedback text on the screen
  let messageKind; // "", "right" or "wrong": the colour of the feedback

  function resetTurn() {
    // The first "add" step puts the start vertex in the tree.
    turnStep = steps.findIndex((step) => step.type === "add");
    turnLines = steps[turnStep].lines;
    wrongPicks = 0;
    message = `Vertex ${steps[turnStep].vertex} is already in the tree. Which vertex joins next? ` +
      "Click it, or move to it with Tab and press Enter.";
    messageKind = "";
  }

  // Looks at the recorded steps after turnStep. Collects the stale steps and
  // stops at the next "add" step, or at the "done" step when the tree is ready.
  function lookAhead() {
    const stale = [];
    let i = turnStep + 1;
    while (steps[i].type === "stale") {
      stale.push(steps[i]);
      i++;
    }
    return { index: i, stale };
  }

  // The short note about the stale steps that were skipped.
  function staleNote(stale) {
    if (stale.length === 0) return "";
    const pairs = joinNumbers(stale.map((step) => `(${step.poppedKey}, ${step.vertex})`));
    return stale.length === 1
      ? ` Skipped automatically: the stale pair ${pairs}.`
      : ` Skipped automatically: the stale pairs ${pairs}.`;
  }

  function showMessage() {
    part("sentence").textContent = message;
    part("sentence").className = "s5-sentence s5-feedback " + messageKind;
    part("score").textContent = `Wrong picks: ${wrongPicks}`;
  }

  function showTurn() {
    const step = steps[turnStep];
    const finished = step.type === "done";
    shown = { ...step, lines: turnLines }; // a copy of the step with these lines
    part("again").hidden = !finished;
    showMessage();
    showSameText(step);
    drawGraph(step, !finished);
    showLists(step);
    highlightCode(shown, messageKind === "right"); // only after a correct pick
  }

  function pick(v) {
    const now = steps[turnStep];
    const { index, stale } = lookAhead();
    const answer = steps[index]; // the next recorded "add" step

    if (v !== answer.vertex) {
      wrongPicks++;
      messageKind = "wrong";
      message = "Not this one. " + whyWrong(v, now, answer);
      showMessage(); // the graph and the lists stay the same
      highlightCode(now, false);
      return;
    }

    turnStep = index;
    turnLines = answer.lines;
    messageKind = "right";
    message = "Correct! " + explain(answer) + staleNote(stale);

    // Was this the last vertex? Then go on to the "done" step.
    const after = lookAhead();
    if (steps[after.index].type === "done") {
      turnStep = after.index;
      // Show the lines that added the last vertex, and the return line too.
      turnLines = answer.lines.concat(steps[turnStep].lines);
      message += staleNote(after.stale) +
        ` The tree is complete. Total: ${steps[turnStep].total}. Wrong picks: ${wrongPicks}.`;
    }
    showTurn();

    // The graph was drawn again, so put the keyboard focus back.
    if (steps[turnStep].type === "done") part("again").focus();
    else box.querySelector(`[data-vertex="${v}"]`).focus();
  }

  function whyWrong(v, now, answer) {
    const key = now.keys[v];
    const smallest = answer.poppedKey;
    if (now.inTree[v]) {
      return `Vertex ${v} is already in the tree. Pick a vertex outside the tree.`;
    }
    if (key === Infinity) {
      return `No edge joins vertex ${v} to the tree yet, so its key is ∞.`;
    }
    if (key === smallest) { // equal keys: cannot happen in T1, but can in other graphs
      return `Vertex ${v} has key ${key}, which is also the smallest, but for equal keys our program takes the smaller vertex number.`;
    }
    return `Vertex ${v} has key ${key}, but another outside vertex has a smaller key: ${smallest}.`;
  }

  // One listener on the whole graph is enough for all the vertices.
  part("graph").addEventListener("click", (event) => {
    const vertex = event.target.closest("[data-vertex]");
    // detail is 2 for the second click of a double click. Count it only once.
    if (vertex && event.detail < 2) pick(Number(vertex.dataset.vertex));
  });

  part("graph").addEventListener("keydown", (event) => {
    const vertex = event.target.closest("[data-vertex]");
    if (!vertex || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault(); // the space key must not scroll the page
    if (!event.repeat) pick(Number(vertex.dataset.vertex));
  });

  part("again").addEventListener("click", () => {
    resetTurn();
    showTurn();
    box.querySelector("[data-vertex]").focus();
  });

  // ---------- 10. Switch between the two modes ----------
  // Each mode remembers its own place, so switching loses nothing.
  function setMode(isTurn) {
    part("watch-mode").setAttribute("aria-pressed", String(!isTurn));
    part("turn-mode").setAttribute("aria-pressed", String(isTurn));
    part("watch-bar").hidden = isTurn;
    part("turn-bar").hidden = !isTurn;
    part("queue-box").hidden = isTurn; // the queue would give the answer away
    if (isTurn) showTurn();
    else showStep();
  }

  part("watch-mode").addEventListener("click", () => setMode(false));
  part("turn-mode").addEventListener("click", () => setMode(true));

  // ---------- 11. The start vertex ----------
  const menu = part("start");
  menu.innerHTML = graph.adj.map((_, v) => `<option>${v}</option>`).join("");

  // Record the steps again from the chosen vertex. Both modes begin again.
  function restart() {
    steps = primWithSteps(graph, Number(menu.value)).steps;
    current = 0;
    resetTurn();
  }

  menu.addEventListener("change", () => {
    const isTurn = part("turn-mode").getAttribute("aria-pressed") === "true";
    restart();
    setMode(isTurn); // stay in the same mode
  });

  restart();
  setMode(false);
})();
