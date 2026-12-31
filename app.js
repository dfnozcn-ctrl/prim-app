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

  // ---------- 3. Put things on the screen ----------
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
    text.replaceChildren(...lesson.text.map((p) => makeElement("p", p)));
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

  // ---------- 4. What happens when the learner does something ----------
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
