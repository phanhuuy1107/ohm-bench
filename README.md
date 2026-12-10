# OhmBench

An interactive, educational **DC electronic circuit simulator and puzzle game** built with TypeScript and HTML5 Canvas.

> **Project status:** Milestone 1 completed (DC Circuit Solver Engine + Physics Unit Tests). Interactive Canvas editor and educational puzzle levels are in progress.

## Motivation

Many software students learn circuit laws (Ohm's Law, Kirchhoff's Laws, voltage dividers, LED current limiting) only as static formulas on paper. **OhmBench** aims to make these concepts tangible through an interactive browser workbench where every wire, resistor, switch, and LED obeys a real Modified Nodal Analysis (MNA) solver.

## Architecture

The codebase separates the physics engine from the UI layer so the solver can be tested independently:

```text
src/
├── core/               # Pure TypeScript DC circuit solver (no DOM dependency)
│   ├── types.ts        # Component and simulation result models
│   ├── unionFind.ts    # Disjoint Set Union to merge wire-connected terminals
│   ├── linearSolver.ts # Gaussian Elimination with partial pivoting (Ax = b)
│   └── circuitSolver.ts# Modified Nodal Analysis (MNA) + iterative LED model
├── main.ts             # App entry point
└── style.css           # Minimalist dark schematic theme
tests/
└── circuitSolver.test.ts # Physics verification tests (Vitest)
docs/
└── physics-model.md    # Notes on the MNA equations and LED model
```

## Roadmap

- [x] **Milestone 1:** Project setup + MNA DC circuit solver (`Battery`, `Resistor`, `LED`, `Switch`, `Wire`) + unit tests
- [ ] **Milestone 2:** Interactive HTML5 Canvas breadboard/schematic renderer + animated current flow
- [ ] **Milestone 3:** 5 educational puzzle levels (Ohm's Law, Series/Parallel, AND/OR switches, Voltage Divider) + Sandbox mode
- [ ] **Milestone 4:** Automated GitHub Pages deployment + gameplay GIF & documentation polish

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
