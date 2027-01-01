// app.js - shows the stages from lessons.js and decides when the learner
// can continue.

// Everything is inside a function, so the names here (current, passed...)
// cannot clash with names in the other script files.
(function () {
  "use strict";

  const STEP_BY_STEP = 4; // stage 5 has index 4, because we count from 0

  // ---------- 1. What the app remembers ----------
  let current = 0; // index of the stage on the screen
  const passed = LESSONS.map(() => false); // passed[i]: was check i answered correctly?

  // ---------- 2. The parts of the page ----------
  const stageList = document.getElementById("stage-list");
  const title = document.getElementById("stage-title");
  const text = document.getElementById("stage-text");
  const stage5 = document.getElementById("stage5");
  const check = document.getElementById("check");
  const question = document.getElementById("question");
  const options = document.getElementById("options");
  const feedback = document.getElementById("feedback");
  const backButton = document.getElementById("back");
  const continueButton = document.getElementById("continue");
  const continueHint = document.getElementById("continue-hint");
  const finished = document.getElementById("finished");

  // Makes an element such as <p> with text in it.
  function makeElement(tag, content) {
    const element = document.createElement(tag);
    element.textContent = content;
    return element;
  }

  // A stage is open if every stage before it is passed.
  function isOpen(index) {
    return passed.slice(0, index).every((p) => p);
  }

  // ---------- 3. The parts of a lesson ----------
  // Turns one part of lesson.text into something the page can show.
  function makePart(part) {
    if (typeof part === "string") return makeElement("p", part);
    if (part.heading) return makeElement("h2", part.heading);
    if (part.drawings) return makeDrawings(part.drawings);
    if (part.table) return makeTable(part.table);
    if (part.tryTree) return makeTryTree(part.tryTree);
    return makeStepViewer(part.stepViewer);
  }

  // Makes a drawing element such as <line>. SVG needs its own function.
  function makeSvg(tag, attributes, content) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const name in attributes) element.setAttribute(name, attributes[name]);
    if (content !== undefined) element.textContent = content;
    return element;
  }

  // The graph saves each edge twice (u to v and v to u). Take each one once.
  function edgesOf(graph) {
    const edges = [];
    graph.adj.forEach((list, from) => {
      for (const { to, weight } of list) if (from < to) edges.push({ from, to, weight });
    });
    return edges;
  }

  function sameEdge(a, b) {
    return (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);
  }

  // Draws a graph. Returns the picture and one group <g> for each edge.
  function drawGraph(view) {
    const svg = makeSvg("svg", { viewBox: view.map ? "0 0 580 300" : "0 0 540 300", class: view.map ? "graph map" : "graph" });
    const edgeGroups = edgesOf(view.graph).map((edge) => {
      const [x1, y1] = view.places[edge.from];
      const [x2, y2] = view.places[edge.to];
      const x = (x1 + x2) / 2;
      const y = (y1 + y2) / 2;
      const group = makeSvg("g", { class: "edge" });
      if (view.map) {
        // A road is a curved line: up in the top half of the map, down in the bottom half.
        const bend = y > 150 ? -0.15 : 0.15;
        const road = `M${x1} ${y1} Q${x + (y2 - y1) * bend} ${y - (x2 - x1) * bend} ${x2} ${y2}`;
        group.append(makeSvg("path", { d: road, class: "road" }), makeSvg("path", { d: road, class: "road-middle" }));
      } else {
        group.append(makeSvg("line", { x1, y1, x2, y2, class: "click-area" }), makeSvg("line", { x1, y1, x2, y2, class: "line" }));
      }
      if (!view.hideWeights) {
        group.append(makeSvg("circle", { cx: x, cy: y, r: 15, class: "weight" }), makeSvg("text", { x, y }, edge.weight));
      }
      if (view.tree && view.tree.some((t) => sameEdge(t, edge))) group.classList.add(view.wrong ? "in-wrong-tree" : "in-tree");
      svg.append(group);
      return { edge, group };
    });

    view.places.forEach(([x, y], i) => {
      const group = makeSvg("g", { class: "vertex" });
      if (view.map) {
        const [right, down] = view.nameOffsets[i];
        group.append(
          makeSvg("path", { d: `M${x - 20} ${y - 4} L${x} ${y - 24} L${x + 20} ${y - 4} Z`, class: "roof" }),
          makeSvg("rect", { x: x - 15, y: y - 4, width: 30, height: 20, class: "house" }),
          makeSvg("text", { x: x + right, y: y + down }, view.names[i])
        );
      } else {
        group.append(makeSvg("circle", { cx: x, cy: y, r: 21 }), makeSvg("text", { x, y }, view.names[i]));
      }
      svg.append(group);
    });
    return { svg, edgeGroups };
  }

  function makeDrawings(drawings) {
    const box = document.createElement("div");
    for (const view of drawings) {
      const figure = document.createElement("figure");
      const { svg } = drawGraph(view);
      // A text version of the drawing for people who use a screen reader.
      const edges = (view.tree || edgesOf(view.graph)).map((e) =>
        `${view.names[e.from]} to ${view.names[e.to]}` + (view.hideWeights ? "" : `, weight ${e.weight}`));
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", `${view.caption} ${view.map ? "Roads" : "Edges"}: ${edges.join("; ")}.`);
      figure.append(svg, makeElement("figcaption", view.caption));
      box.append(figure);
    }
    return box;
  }

  function makeTable({ caption, head, rows }) {
    const table = document.createElement("table");
    table.append(makeElement("caption", caption));
    const makeRow = (cells, tag) => {
      const row = document.createElement("tr");
      row.append(...cells.map((cell) => makeElement(tag, cell)));
      return row;
    };
    const top = document.createElement("thead");
    top.append(makeRow(head, "th"));
    const body = document.createElement("tbody");
    body.append(...rows.map((cells) => makeRow(cells, "td")));
    table.append(top, body);
    return table;
  }

  // Looks at the chosen edges: which vertices are connected, is there a cycle?
  function lookAtEdges(n, edges) {
    let parts = []; // each part is a list of vertices that are connected
    for (let i = 0; i < n; i++) parts.push([i]);
    let hasCycle = false;
    for (const { from, to } of edges) {
      const a = parts.find((part) => part.includes(from));
      const b = parts.find((part) => part.includes(to));
      if (a === b) {
        hasCycle = true; // the two ends were already connected
      } else {
        parts = parts.filter((part) => part !== a && part !== b);
        parts.push([...a, ...b]);
      }
    }
    return { parts, hasCycle };
  }

  // Stage 3: the learner clicks edges and tries to build the cheapest tree.
  function makeTryTree(view) {
    const box = document.createElement("div");
    const { svg, edgeGroups } = drawGraph(view);
    const result = document.createElement("div");
    result.className = "result";
    result.setAttribute("role", "status");
    const clear = makeElement("button", "Remove all edges");
    clear.type = "button";
    const chosen = new Set();
    const best = prim(view.graph).total; // the cheapest cost, from prim.js

    function update() {
      for (const { edge, group } of edgeGroups) {
        group.classList.toggle("in-tree", chosen.has(edge));
        group.setAttribute("aria-pressed", chosen.has(edge));
      }
      const { parts, hasCycle } = lookAtEdges(view.graph.n, chosen);
      const connected = parts.length === 1;
      const total = [...chosen].reduce((sum, edge) => sum + edge.weight, 0);

      const messages = [];
      if (chosen.size === 0) messages.push("Click an edge to begin.");
      if (hasCycle) messages.push("There is a cycle, so this is not a tree. Remove one edge of the cycle.");
      if (chosen.size > 0 && !connected) {
        const list = parts.map((part) => part.map((v) => view.names[v]).sort().join("-")).sort().join(" and ");
        messages.push(`These parts are not connected to each other: ${list}.`);
      }
      if (connected && !hasCycle) {
        messages.push(total === best
          ? `This is a minimum spanning tree. No spanning tree costs less than ${best}.`
          : `This is a spanning tree, but a cheaper one exists. Yours costs ${total}. The cheapest costs ${best}. Try again.`);
      }
      result.replaceChildren(
        makeElement("strong", `Total cost: ${total}. Edges: ${chosen.size}. Cycle: ${hasCycle ? "yes" : "no"}. Connected: ${connected ? "yes" : "no"}.`),
        ...messages.map((message) => makeElement("p", message))
      );
    }

    for (const { edge, group } of edgeGroups) {
      const change = () => {
        if (chosen.has(edge)) chosen.delete(edge);
        else chosen.add(edge);
        update();
      };
      // Make the edge work like a button, also with the keyboard.
      group.classList.add("can-click");
      group.setAttribute("role", "button");
      group.setAttribute("tabindex", "0");
      group.setAttribute("aria-label", `Edge ${view.names[edge.from]} to ${view.names[edge.to]}, weight ${edge.weight}`);
      group.addEventListener("click", change);
      group.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault(); // Space must not scroll the page
        change();
      });
    }
    clear.addEventListener("click", () => { chosen.clear(); update(); });

    update();
    box.append(svg, result, clear);
    return box;
  }

  // Stage 6: buttons for some steps, the queue after the step, and the code.
  function makeStepViewer({ code, moments }) {
    const box = document.createElement("div");
    const buttonRow = document.createElement("div");
    buttonRow.className = "moments";
    const result = document.createElement("div");
    result.className = "result";
    result.setAttribute("role", "status");
    const pre = document.createElement("pre");
    pre.tabIndex = 0; // so that the keyboard can scroll it
    pre.setAttribute("aria-label", "Code of prim() from prim.js");
    const codeLines = code.map((line, i) => {
      const element = makeElement("code", `${String(i + 1).padStart(2)}  ${line}`);
      pre.append(element);
      return element;
    });

    function choose(index) {
      const { step, note } = moments[index];
      buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
      codeLines.forEach((element, i) => element.classList.toggle("ran", step.lines.includes(i + 1)));

      const queue = document.createElement("p");
      queue.append("Queue after this step: ");
      if (step.queue.length === 0) queue.append("empty");
      step.queue.forEach(({ key, vertex, outdated }) => {
        const pair = makeElement("span", `(${key}, ${vertex})` + (outdated ? " outdated" : ""));
        pair.className = outdated ? "pair outdated" : "pair";
        queue.append(pair, " ");
      });
      result.replaceChildren(makeElement("p", note), queue, makeElement("p", `Total weight of the tree: ${step.total}. Line numbers of the prim() code below that ran in this step: ${step.lines.join(", ")}.`));
    }

    const buttons = moments.map((moment, i) => {
      const button = makeElement("button", moment.label);
      button.type = "button";
      button.addEventListener("click", () => choose(i));
      return button;
    });
    buttonRow.append(...buttons);
    choose(0);
    box.append(buttonRow, result, pre);
    return box;
  }

  // ---------- 4. Put things on the screen ----------
  function showStageList() {
    stageList.replaceChildren();
    LESSONS.forEach((lesson, i) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = !isOpen(i);
      button.append(makeElement("span", i + 1), makeElement("span", lesson.title));
      button.addEventListener("click", () => goTo(i));
      if (i === current) button.setAttribute("aria-current", "step");
      if (isOpen(i)) item.className = "open";
      item.append(button);
      stageList.append(item);
    });
  }

  function showButtons() {
    const isLast = current === LESSONS.length - 1;
    backButton.hidden = current === 0;
    continueButton.textContent = isLast ? "Finish" : "Continue";
    continueButton.disabled = !passed[current];
    continueHint.hidden = passed[current];
  }

  function showFeedback(option) {
    feedback.className = option.correct ? "right" : "wrong";
    feedback.replaceChildren(
      makeElement("strong", option.correct ? "Correct." : "Not quite."),
      makeElement("p", option.why)
    );
  }

  function clearFeedback() {
    feedback.className = "";
    feedback.replaceChildren();
  }

  function showStage() {
    const lesson = LESSONS[current];
    title.textContent = lesson.title;
    text.replaceChildren(...lesson.text.map(makePart));
    stage5.hidden = current !== STEP_BY_STEP;

    question.textContent = lesson.question;
    options.replaceChildren();
    lesson.options.forEach((option, i) => {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "answer";
      radio.value = i;
      radio.required = true; // the browser asks for an answer if none is chosen
      // If the learner comes back to a passed stage, show the right answer.
      radio.checked = passed[current] && option.correct;
      label.append(radio, makeElement("span", option.text));
      options.append(label);
    });

    clearFeedback();
    if (passed[current]) showFeedback(lesson.options.find((o) => o.correct));
    finished.textContent = "";
    showStageList();
    showButtons();
  }

  function goTo(index) {
    current = index;
    showStage();
    window.scrollTo(0, 0);
    title.focus({ preventScroll: true }); // keyboard and screen reader users start at the top
  }

  // ---------- 5. What happens when the learner does something ----------
  check.addEventListener("submit", (event) => {
    event.preventDefault(); // do not reload the page
    const chosen = options.querySelector("input:checked");
    const option = LESSONS[current].options[Number(chosen.value)];
    if (option.correct) passed[current] = true;
    showFeedback(option);
    showStageList();
    showButtons();
  });

  // Old feedback goes away when the learner picks another answer.
  options.addEventListener("change", clearFeedback);

  backButton.addEventListener("click", () => goTo(current - 1));

  continueButton.addEventListener("click", () => {
    if (current < LESSONS.length - 1) {
      goTo(current + 1);
    } else {
      finished.textContent = "You finished all six stages. Choose any stage at the top to see it again.";
    }
  });

  showStage();
})();
