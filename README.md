# OhmBench

[![Deploy to GitHub Pages](https://github.com/phanhuuy1107/ohm-bench/actions/workflows/deploy.yml/badge.svg)](https://github.com/phanhuuy1107/ohm-bench/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)

An interactive, educational **DC electronic circuit simulator and puzzle game** built from scratch with **TypeScript** and **HTML5 Canvas 2D**.

👉 **Play Live in Browser:** https://phanhuuy1107.github.io/ohm-bench/

![OhmBench Workbench Preview](docs/preview.png)

---

## Why I Built This

As an IT student transitioning toward **Embedded Systems & Applied Electronics**, I wanted to understand foundational circuit behavior—Ohm's Law, Kirchhoff's Laws, LED current limiting, switch logic, and voltage dividers—by implementing the underlying physics solver myself instead of only memorizing static formulas.

## Key Features

* **Real DC Circuit Solver (MNA):** Solves arbitrary series, parallel, and divider circuits using **Modified Nodal Analysis** and **Gaussian Elimination with partial pivoting** (written in pure TypeScript with zero physics/math dependencies).
* **Physical LED Behavior:** Models forward voltage drop ($V_f \approx 2.0\text{ V}$), reverse-bias blocking via an iterative diode check, safe brightness range (`2–30 mA`), and overcurrent burnout (`> 30 mA`) with live Ohm's Law diagnostics.
* **5 Guided Educational Levels + Sandbox Mode:**
  1. **First Light** — Current limiting to prevent LED burnout
  2. **Target Current** — Sizing a resistor for `10–20 mA` optimal LED current
  3. **Dual Lights** — Building independent parallel LED branches
  4. **Hardware AND Gate** — Automated truth-table testbench verifying two switches in series
  5. **Voltage Divider (2.5V)** — Designing a low-power half-voltage reference from a `5V` rail
* **Engineering-Paper UI:** Light minimalist Canvas schematic renderer with animated conventional current flow, node voltage labels, live component telemetry (`V`, `I`, `P`), and nested multi-level component menus.

---

## System Architecture

The physics engine (`src/core/`) has **zero DOM dependencies**, allowing all circuit laws and puzzle level verifiers to be tested directly in Node.js with Vitest.

```mermaid
flowchart LR
    UI["Canvas Workbench & Menus (src/ui)"]
    Game["Puzzle Levels & Testbench (src/game)"]
    Core["MNA DC Circuit Solver (src/core)"]

    UI -->|"Place / Wire / Toggle Switch"| Game
    Game -->|"CircuitComponent[]"| Core
    Core -->|"Node Voltages (V), Currents (I), LED Status"| Game
    Game -->|"Checklist & Physics Feedback"| UI
    UI -->|"Schematic Symbols + Current Dots (60 FPS)"| UI
```

### Project Structure

```text
ohm-bench/
├── .github/workflows/deploy.yml  # Automated test, build & GitHub Pages deploy
├── docs/
│   ├── physics-model.md          # MNA equations & piecewise-linear LED model notes
│   └── preview.png               # Workbench screenshot
├── src/
│   ├── core/                     # Pure TypeScript DC physics engine
│   │   ├── types.ts              # Component & simulation telemetry types
│   │   ├── unionFind.ts          # Disjoint Set Union utilities
│   │   ├── linearSolver.ts       # Gaussian Elimination with partial pivoting (Ax = b)
│   │   └── circuitSolver.ts      # Modified Nodal Analysis (MNA) solver
│   ├── game/
│   │   └── levels.ts             # 5 guided puzzles + automated truth-table verifier
│   ├── ui/
│   │   ├── boardTypes.ts         # Grid coordinate model & formatting helpers
│   │   ├── presets.ts            # Example sandbox circuits
│   │   ├── canvasRenderer.ts     # Light schematic renderer + animated current dots
│   │   └── workbench.ts          # Interactive controller & telemetry inspector
│   ├── main.ts                   # Nested dropdown menu bindings & bootstrap
│   └── style.css                 # Neutral light paper UI theme
└── tests/
    ├── circuitSolver.test.ts     # 7 DC circuit & LED physics unit tests
    └── levels.test.ts            # 6 level progression & testbench unit tests
```

---

## Running Locally

Requires **Node.js 20+** and **npm**.

```bash
npm install
npm test        # Run all 13 Vitest physics & level tests
npm run dev     # Start local Vite dev server (http://localhost:5173)
npm run build   # Type-check with tsc and build production bundle
```

## Future Exploration

* Transient RC simulation (Capacitor charging/discharging curve with live oscilloscope plot)
* NPN Transistor switching & simple logic gates (NOT / NAND)

## License

[MIT](./LICENSE)
