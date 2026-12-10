import { describe, expect, it } from 'vitest';
import { solveCircuit } from '../src/core/circuitSolver';
import { PUZZLE_LEVELS } from '../src/game/levels';
import { PlacedComponent, toCircuitComponent } from '../src/ui/boardTypes';

function evalLevel(levelIndex: number, components: PlacedComponent[]) {
  const level = PUZZLE_LEVELS[levelIndex];
  const sim = solveCircuit(components.map(toCircuitComponent));
  return level.evaluate(components, sim, true);
}

describe('Educational Puzzle Levels (1-5)', () => {
  it('all 5 levels start unsolved on their starter circuits', () => {
    for (let i = 0; i < PUZZLE_LEVELS.length; i++) {
      const ev = evalLevel(i, PUZZLE_LEVELS[i].starterComponents);
      expect(ev.passed, `Level ${i + 1} should start unsolved`).toBe(false);
    }
  });

  it('Level 1 passes when the top-right wire is replaced with a 220Ω resistor', () => {
    const solved: PlacedComponent[] = PUZZLE_LEVELS[0].starterComponents.map((c) =>
      c.id === 'w-gap'
        ? { id: 'r-new', type: 'resistor', resistance: 220, a: c.a, b: c.b }
        : c,
    );
    expect(evalLevel(0, solved).passed).toBe(true);
  });

  it('Level 2 passes when the 10kΩ resistor is replaced with a 220Ω resistor', () => {
    const solved: PlacedComponent[] = PUZZLE_LEVELS[1].starterComponents.map((c) =>
      c.id === 'r-1' ? { ...c, resistance: 220 } : c,
    );
    expect(evalLevel(1, solved).passed).toBe(true);
  });

  it('Level 3 passes when the second LED is wired in parallel with a 220Ω resistor', () => {
    const solved: PlacedComponent[] = [
      ...PUZZLE_LEVELS[2].starterComponents,
      { id: 'w-top2', type: 'wire', a: { x: 8, y: 3 }, b: { x: 12, y: 3 } },
      { id: 'r-2', type: 'resistor', resistance: 220, a: { x: 12, y: 3 }, b: { x: 12, y: 5 } },
      { id: 'w-mid2', type: 'wire', a: { x: 12, y: 5 }, b: { x: 12, y: 6 } },
      { id: 'w-bot2', type: 'wire', a: { x: 12, y: 8 }, b: { x: 12, y: 9 } },
      { id: 'w-gnd2', type: 'wire', a: { x: 12, y: 9 }, b: { x: 8, y: 9 } },
    ];
    expect(evalLevel(2, solved).passed).toBe(true);
  });

  it('Level 4 verifies true series AND gate via automated truth-table testbench', () => {
    const solved: PlacedComponent[] = [
      ...PUZZLE_LEVELS[3].starterComponents.map((c) =>
        c.id === 'sw-1' ? { ...c, closed: true } : c,
      ),
      { id: 'sw-2', type: 'switch', closed: true, a: { x: 8, y: 4 }, b: { x: 10, y: 4 } },
    ];
    expect(evalLevel(3, solved).passed).toBe(true);
  });

  it('Level 5 passes when two 1kΩ resistors form a 2.5V voltage divider', () => {
    const solved: PlacedComponent[] = [
      ...PUZZLE_LEVELS[4].starterComponents,
      { id: 'r-1', type: 'resistor', resistance: 1000, a: { x: 10, y: 3 }, b: { x: 10, y: 6 } },
      { id: 'r-2', type: 'resistor', resistance: 1000, a: { x: 10, y: 6 }, b: { x: 10, y: 9 } },
    ];
    expect(evalLevel(4, solved).passed).toBe(true);
  });
});
