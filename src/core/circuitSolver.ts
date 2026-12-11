import { solveLinearSystem } from './linearSolver';
import {
  BatteryComponent,
  CircuitComponent,
  ComponentResult,
  LedComponent,
  LedStatus,
  SimulationResult,
  SolveOptions,
} from './types';
import { UnionFind } from './unionFind';

const DEFAULT_LED_VF = 2.0; // Volts
const DEFAULT_LED_MIN_CURRENT = 0.002; // 2 mA
const DEFAULT_LED_MAX_CURRENT = 0.03; // 30 mA
const LED_ON_RESISTANCE = 1.0; // Ohms (small dynamic resistance avoids ideal voltage-source loops)
const CLOSED_SWITCH_RESISTANCE = 1e-3; // 1 mΩ
const WIRE_RESISTANCE = 1e-4; // 0.1 mΩ (allows measuring exact current through each wire segment)
const GMIN = 1e-12; // Small conductance to GND prevents singular matrices on floating nodes
const MAX_DIODE_ITERATIONS = 16;

/**
 * Solves a DC circuit using Modified Nodal Analysis (MNA) with an iterative
 * piecewise-linear diode model for LEDs.
 */
export function solveCircuit(
  components: CircuitComponent[],
  options?: SolveOptions,
): SimulationResult {
  const dt = options?.dt;
  const capVoltages = options?.capacitorVoltages ?? {};
  const allTerminals = new Set<string>();
  const uf = new UnionFind();

  for (const comp of components) {
    const [t0, t1] = comp.terminals;
    allTerminals.add(t0);
    allTerminals.add(t1);
    uf.add(t0);
    uf.add(t1);
  }

  const batteries = components.filter(
    (c): c is BatteryComponent => c.type === 'battery',
  );
  const leds = components.filter((c): c is LedComponent => c.type === 'led');

  // No power source: all voltages and currents are 0
  if (batteries.length === 0) {
    return buildZeroResult(allTerminals, components, true);
  }

  // Assign node indices: negative terminal of the first battery is GND (node 0)
  const groundRoot = uf.find(batteries[0].terminals[1]);
  const rootToNode = new Map<string, number>([[groundRoot, 0]]);
  let nextNodeId = 1;

  for (const terminal of allTerminals) {
    const root = uf.find(terminal);
    if (!rootToNode.has(root)) {
      rootToNode.set(root, nextNodeId++);
    }
  }

  const numNodes = nextNodeId;
  const numUnknownNodes = numNodes - 1; // Excluding GND (node 0)

  const getNode = (terminal: string): number => rootToNode.get(uf.find(terminal))!;

  // Track which LEDs are currently assumed forward-biased (conducting)
  const ledConducting = new Map<string, boolean>();
  for (const led of leds) {
    ledConducting.set(led.id, true);
  }

  let solution: number[] | null = null;
  let activeLeds: LedComponent[] = [];
  let converged = false;

  for (let iter = 0; iter < MAX_DIODE_ITERATIONS; iter++) {
    activeLeds = leds.filter((led) => ledConducting.get(led.id) === true);
    const numVoltageBranches = batteries.length + activeLeds.length;
    const size = numUnknownNodes + numVoltageBranches;

    const A: number[][] = Array.from({ length: size }, () =>
      new Array<number>(size).fill(0),
    );
    const b: number[] = new Array<number>(size).fill(0);

    // Prevent floating subcircuits from causing singular matrices
    for (let i = 0; i < numUnknownNodes; i++) {
      A[i][i] += GMIN;
    }

    const stampConductance = (nA: number, nB: number, conductance: number): void => {
      if (nA > 0) A[nA - 1][nA - 1] += conductance;
      if (nB > 0) A[nB - 1][nB - 1] += conductance;
      if (nA > 0 && nB > 0) {
        A[nA - 1][nB - 1] -= conductance;
        A[nB - 1][nA - 1] -= conductance;
      }
    };

    // 1. Stamp resistors, closed switches, wire segments, and transient capacitors
    for (const comp of components) {
      if (comp.type === 'resistor') {
        const resistance = Math.max(comp.resistance, 1e-6);
        stampConductance(
          getNode(comp.terminals[0]),
          getNode(comp.terminals[1]),
          1 / resistance,
        );
      } else if (comp.type === 'switch' && comp.closed) {
        stampConductance(
          getNode(comp.terminals[0]),
          getNode(comp.terminals[1]),
          1 / CLOSED_SWITCH_RESISTANCE,
        );
      } else if (comp.type === 'wire') {
        stampConductance(
          getNode(comp.terminals[0]),
          getNode(comp.terminals[1]),
          1 / WIRE_RESISTANCE,
        );
      } else if (comp.type === 'capacitor' && dt && dt > 0) {
        // Backward Euler companion model: i_C = (C / dt) * v_C - (C / dt) * v_prev
        const nA = getNode(comp.terminals[0]);
        const nB = getNode(comp.terminals[1]);
        const gEq = Math.max(comp.capacitance, 1e-12) / dt;
        const vPrev = capVoltages[comp.id] ?? 0;
        const iEq = gEq * vPrev;

        stampConductance(nA, nB, gEq);
        if (nA > 0) b[nA - 1] += iEq;
        if (nB > 0) b[nB - 1] -= iEq;
      }
    }

    // 2. Stamp ideal DC voltage sources (batteries)
    // Branch equation: V(pos) - V(neg) = V_bat
    batteries.forEach((bat, index) => {
      const row = numUnknownNodes + index;
      const nPos = getNode(bat.terminals[0]);
      const nNeg = getNode(bat.terminals[1]);

      if (nPos > 0) {
        A[nPos - 1][row] += 1;
        A[row][nPos - 1] += 1;
      }
      if (nNeg > 0) {
        A[nNeg - 1][row] -= 1;
        A[row][nNeg - 1] -= 1;
      }
      b[row] = bat.voltage;
    });

    // 3. Stamp conducting LEDs: V(anode) - V(cathode) - R_on * I_led = V_f
    activeLeds.forEach((led, index) => {
      const row = numUnknownNodes + batteries.length + index;
      const nAnode = getNode(led.terminals[0]);
      const nCathode = getNode(led.terminals[1]);
      const vf = led.forwardVoltage ?? DEFAULT_LED_VF;

      if (nAnode > 0) {
        A[nAnode - 1][row] += 1;
        A[row][nAnode - 1] += 1;
      }
      if (nCathode > 0) {
        A[nCathode - 1][row] -= 1;
        A[row][nCathode - 1] -= 1;
      }
      A[row][row] -= LED_ON_RESISTANCE;
      b[row] = vf;
    });

    solution = solveLinearSystem(A, b);
    if (!solution) {
      return buildZeroResult(
        allTerminals,
        components,
        false,
        'Short circuit or singular voltage source loop detected.',
      );
    }

    const nodeVoltage = (nodeIdx: number): number =>
      nodeIdx === 0 ? 0 : solution![nodeIdx - 1];

    // Check whether all LED states are physically consistent
    let stateChanged = false;
    const activeLedIndexMap = new Map<string, number>();
    activeLeds.forEach((led, idx) => activeLedIndexMap.set(led.id, idx));

    for (const led of leds) {
      const isOn = ledConducting.get(led.id) === true;
      const vf = led.forwardVoltage ?? DEFAULT_LED_VF;

      if (isOn) {
        const branchIdx = numUnknownNodes + batteries.length + activeLedIndexMap.get(led.id)!;
        const current = solution[branchIdx];
        if (current <= 1e-9) {
          ledConducting.set(led.id, false);
          stateChanged = true;
        }
      } else {
        const vAnode = nodeVoltage(getNode(led.terminals[0]));
        const vCathode = nodeVoltage(getNode(led.terminals[1]));
        if (vAnode - vCathode > vf + 1e-6) {
          ledConducting.set(led.id, true);
          stateChanged = true;
        }
      }
    }

    if (!stateChanged) {
      converged = true;
      break;
    }
  }

  if (!solution) {
    return buildZeroResult(allTerminals, components, false, 'Simulation failed to solve.');
  }

  const nodeVoltage = (nodeIdx: number): number =>
    nodeIdx === 0 ? 0 : solution![nodeIdx - 1];

  const terminalVoltages: Record<string, number> = {};
  for (const terminal of allTerminals) {
    terminalVoltages[terminal] = roundNearZero(nodeVoltage(getNode(terminal)));
  }

  const batteryIndexMap = new Map<string, number>();
  batteries.forEach((bat, idx) => batteryIndexMap.set(bat.id, idx));

  const activeLedIndexMap = new Map<string, number>();
  activeLeds.forEach((led, idx) => activeLedIndexMap.set(led.id, idx));

  const componentResults: Record<string, ComponentResult> = {};

  for (const comp of components) {
    const v0 = nodeVoltage(getNode(comp.terminals[0]));
    const v1 = nodeVoltage(getNode(comp.terminals[1]));
    const voltageDrop = roundNearZero(v0 - v1);
    let current = 0;
    let ledStatus: LedStatus | undefined;

    switch (comp.type) {
      case 'battery': {
        const branchIdx = numUnknownNodes + batteryIndexMap.get(comp.id)!;
        // Negate so positive current means current leaving the positive terminal
        current = roundNearZero(-solution[branchIdx]);
        break;
      }
      case 'resistor': {
        current = roundNearZero(voltageDrop / Math.max(comp.resistance, 1e-6));
        break;
      }
      case 'switch': {
        current = comp.closed
          ? roundNearZero(voltageDrop / CLOSED_SWITCH_RESISTANCE)
          : 0;
        break;
      }
      case 'led': {
        const activeIdx = activeLedIndexMap.get(comp.id);
        current =
          activeIdx !== undefined
            ? roundNearZero(solution[numUnknownNodes + batteries.length + activeIdx])
            : 0;

        const minLit = comp.minLitCurrent ?? DEFAULT_LED_MIN_CURRENT;
        const maxSafe = comp.maxCurrent ?? DEFAULT_LED_MAX_CURRENT;

        if (current >= maxSafe) {
          ledStatus = 'BURNED';
        } else if (current >= minLit) {
          ledStatus = 'LIT';
        } else {
          ledStatus = 'OFF';
        }
        break;
      }
      case 'wire': {
        current = roundNearZero(voltageDrop / WIRE_RESISTANCE);
        break;
      }
      case 'capacitor': {
        if (dt && dt > 0) {
          const gEq = Math.max(comp.capacitance, 1e-12) / dt;
          const vPrev = capVoltages[comp.id] ?? 0;
          current = roundNearZero(gEq * (voltageDrop - vPrev));
        } else {
          current = 0;
        }
        break;
      }
    }

    componentResults[comp.id] = {
      id: comp.id,
      type: comp.type,
      voltageDrop,
      current,
      power: roundNearZero(Math.abs(voltageDrop * current)),
      ...(ledStatus ? { ledStatus } : {}),
    };
  }

  return {
    converged,
    terminalVoltages,
    components: componentResults,
  };
}

function buildZeroResult(
  terminals: Set<string>,
  components: CircuitComponent[],
  converged: boolean,
  error?: string,
): SimulationResult {
  const terminalVoltages: Record<string, number> = {};
  for (const t of terminals) {
    terminalVoltages[t] = 0;
  }

  const compResults: Record<string, ComponentResult> = {};
  for (const comp of components) {
    compResults[comp.id] = {
      id: comp.id,
      type: comp.type,
      voltageDrop: 0,
      current: 0,
      power: 0,
      ...(comp.type === 'led' ? { ledStatus: 'OFF' as const } : {}),
    };
  }

  return {
    converged,
    ...(error ? { error } : {}),
    terminalVoltages,
    components: compResults,
  };
}

function roundNearZero(value: number): number {
  return Math.abs(value) < 1e-10 ? 0 : value;
}
