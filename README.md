# Learn Prim's Algorithm

A web app that teaches minimum spanning trees and Prim's algorithm to complete beginners. The learner goes through six stages. Each stage ends with a check question, and the next stage opens after a correct answer.

CENG383 course project, Çankaya University.

**Team:** Defne Özcan and Rabia Sıla Girgin

**Repository:** https://github.com/dfnozcn-ctrl/prim-app

## Install

1. Download the project. On the repository page, choose **Code > Download ZIP** and unzip it. Or use git:

   ```
   git clone https://github.com/dfnozcn-ctrl/prim-app.git
   ```

2. The app needs only a browser. We recommend Google Chrome.
3. The tests also need [Node.js](https://nodejs.org). There are no packages to install.

## Run the app

Double-click `index.html`. If it does not open in Chrome, right-click the file and choose **Open with > Google Chrome**.

The app does not need a server or an internet connection.

## Run the tests

Open a terminal in the project folder. On Windows, use PowerShell.

**One test:**

```
node prim.js tests/T1.txt
```

It prints one line:

```
weight 24 edges 6 connected yes
```

**All tests on a Mac:**

```bash
for i in {1..12}; do echo "T$i : $(node prim.js tests/T$i.txt)"; done
```

**All tests on Windows (PowerShell):**

```powershell
1..12 | ForEach-Object { "T$_ : " + (node prim.js "tests/T$_.txt") }
```

`T9.txt` and `T10.txt` are made by a program. To make them again, run:

```
node generate.js
```

It prints `T9: m = 9945` and `T10: m = 199992`.

### Expected results

T1 to T10 are from the project handout. T11 and T12 are our own tests. Our saved output is in `tests/results.txt`.

| Test | What it checks | Expected output |
|---|---|---|
| T1 | campus graph from the lectures | `weight 24 edges 6 connected yes` |
| T2 | graph W from the exercises | `weight 17 edges 4 connected yes` |
| T3 | many stale queue entries | `weight 55 edges 9 connected yes` |
| T4 | equal weights, graph from the slides | `weight 15 edges 4 connected yes` |
| T5 | a single vertex | `weight 0 edges 0 connected yes` |
| T6 | two components | `weight 12 edges 4 connected no` |
| T7 | all weights equal | `weight 3 edges 3 connected yes` |
| T8 | negative and zero weights | `weight -3 edges 3 connected yes` |
| T9 | generated, 1000 vertices | `weight 6995 edges 999 connected yes` |
| T10 | generated, 100000 vertices, must finish in under 5 seconds | `weight 26733205 edges 99999 connected yes` |
| T11 | several edges between the same two vertices | `weight 10 edges 3 connected yes` |
| T12 | a vertex with no edges | `weight 5 edges 2 connected no` |

### Graph file format

The first line is `n m`: the number of vertices and the number of edges. Then there is one line `u v w` for each edge: its two vertices and its weight. Vertices are numbered from 0 to n − 1.

If the graph is not connected, the program prints `connected no` and the result for the minimum spanning forest.

## Extra features

- In stage 5, the learner can choose the start vertex and see that the MST stays the same.
- The app works with the keyboard only (Tab, Enter and arrow keys). Edges differ in colour and line style.

## Files

| File | What it does |
|---|---|
| `index.html` | the page |
| `style.css` | colours and layout |
| `prim.js` | our Prim implementation with a priority queue, the test mode and the step recorder |
| `lessons.js` | text, example graphs and check questions of the six stages |
| `stage5.js` | the step by step screen |
| `app.js` | shows the stages and checks the answers |
| `generate.js` | makes `T9.txt` and `T10.txt` |
| `tests/` | the test graphs and our saved results |

The app and the test mode use the same `prim` function in `prim.js`.

## AI tools used

We used **Claude Opus 5.6** (Anthropic) for:

- code
- lesson text
- tests
- understanding the concepts, planning the work and drafting some of our prompts, in a separate chat in Turkish

The prompt log and the list of conversations are in our report.

## Credits

- The test graphs T1 to T10 and the rules that generate T9 and T10 are from the CENG383 project handout.
- The definitions follow the CENG383 lecture notes.
- The app uses no external libraries.

We have used the app on macOS and Windows.
