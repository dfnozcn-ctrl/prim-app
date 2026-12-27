// generate.js - creates the test graphs T9 and T10.
// Usage: node generate.js

const fs = require("fs");
const path = require("path");

// Builds one graph and returns { m, text }.
function generateGraph(n, steps, M) {
  const lines = [];

  for (let i = 0; i < n; i++) {
    for (const d of steps) {
      const j = i + d;
      if (j < n) {
        const w = (((i + 1) * (j + 3)) % M) + 1;
        lines.push(`${i} ${j} ${w}`);
      }
    }
  }

  const m = lines.length; // one line per edge
  const text = `${n} ${m}\n` + lines.join("\n") + "\n";
  return { m, text };
}

// The tests folder is next to this file. Create it if it does not exist.
const folder = path.join(__dirname, "tests");
fs.mkdirSync(folder, { recursive: true });

const t9 = generateGraph(1000, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 101);
fs.writeFileSync(path.join(folder, "T9.txt"), t9.text);
console.log(`T9: m = ${t9.m}`);

const t10 = generateGraph(100000, [1, 7], 1009);
fs.writeFileSync(path.join(folder, "T10.txt"), t10.text);
console.log(`T10: m = ${t10.m}`);