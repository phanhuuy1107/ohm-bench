# OhmBench

An interactive, educational **DC electronic circuit simulator and puzzle game** built with TypeScript and HTML5 Canvas.

> **Live Demo:** https://phanhuuy1107.github.io/ohm-bench/  
> **Project status:** Milestone 3 completed — DC Circuit Solver, Light Schematic Canvas Workbench with Nested Component Menus, and 5 Educational Puzzle Levels with automated physics verification.

## Motivation

Many software students learn circuit laws (Ohm's Law, Kirchhoff's Laws, voltage dividers, LED current limiting) only as static formulas on paper. **OhmBench** aims to make these concepts tangible through an interactive browser workbench where every wire, resistor, switch, and LED obeys a real Modified Nodal Analysis (MNA) solver.

## Architecture

The codebase separates the physics engine from the UI layer so the solver can be tested independently:

```text
src/
├── core/                  # Pure TypeScript DC circuit solver (no DOM dependency)
│   ├── types.ts           # Component and simulation result models
│   ├── unionFind.ts       # Disjoint Set Union utilities
│   ├── linearSolver.ts    # Gaussian Elimination with partial pivoting (Ax = b)
│   └── circuitSolver.ts   # Modified Nodal Analysis (MNA) + iterative LED model
├── game/                  # Educational puzzle levels & automated verification
│   └── levels.ts          # 5 guided circuit puzzles + truth-table testbench
├── ui/                    # Light-theme HTML5 Canvas workbench
│   ├── boardTypes.ts      # Grid coordinate & component helpers
│   ├── presets.ts         # Ready-to-explore example circuits
│   ├── canvasRenderer.ts  # Schematic symbols + animated current flow
│   └── workbench.ts       # Interactive controller & live telemetry inspector
├── main.ts                # Menu bindings & app entry point
└── style.css              # Neutral light engineering-paper UI theme
tests/
├── circuitSolver.test.ts  # 7 physics verification tests (Vitest)
└── levels.test.ts         # 6 level progression & testbench verification tests
docs/
└── physics-model.md       # Notes on the MNA equations and LED model
```

## Roadmap

- [x] **Milestone 1:** Project setup + MNA DC circuit solver (`Battery`, `Resistor`, `LED`, `Switch`, `Wire`) + unit tests
- [x] **Milestone 2:** Interactive HTML5 Canvas schematic workbench + animated current flow + live telemetry inspector
- [x] **Milestone 3:** 5 educational puzzle levels (Current Limiting, Target Current, Parallel LEDs, Hardware AND Gate, Voltage Divider) + guided feedback & progress tracking
- [ ] **Milestone 4:** Gameplay GIF, architecture diagram & final portfolio polish

## Running Locally

Requires **Node.js 20+** and **npm**.

```bash
npm install
npm test        # Run physics unit tests
npm run dev     # Start local dev server
npm run build   # Type-check and build production bundle
```

## License

[MIT](./LICENSE)
