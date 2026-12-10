import { solveCircuit } from '../core/circuitSolver';
import { SimulationResult } from '../core/types';
import { PlacedComponent, toCircuitComponent } from '../ui/boardTypes';

export interface LevelCheck {
  label: string;
  ok: boolean;
}

export interface LevelEvaluation {
  passed: boolean;
  feedback: string;
  checks: LevelCheck[];
}

export interface PuzzleLevel {
  id: string;
  number: number;
  title: string;
  topic: string;
  objective: string;
  hint: string;
  starterComponents: PlacedComponent[];
  evaluate: (
    components: PlacedComponent[],
    sim: SimulationResult,
    powerOn: boolean,
  ) => LevelEvaluation;
}

export const PUZZLE_LEVELS: PuzzleLevel[] = [
  {
    id: 'level-1-first-light',
    number: 1,
    title: 'First Light',
    topic: "Ohm's Law & Current Limiting",
    objective:
      'The LED is burning because 5V is connected directly with no resistance. Delete one wire segment and place a Resistor in series so the LED lights up safely.',
    hint: 'Select Delete (9) to remove the top-right wire (x=10..12), then pick Resistor 220Ω (4) from Components → Passive and place it in that gap.',
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 6, y: 4 } },
      { id: 'sw-1', type: 'switch', closed: true, a: { x: 6, y: 4 }, b: { x: 8, y: 4 } },
      { id: 'w-2', type: 'wire', a: { x: 8, y: 4 }, b: { x: 10, y: 4 } },
      { id: 'w-gap', type: 'wire', a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
    evaluate: (components, sim, powerOn) => {
      const hasResistor = components.some((c) => c.type === 'resistor');
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const anyBurned = powerOn && leds.some((l) => l.ledStatus === 'BURNED');
      const anyLit = powerOn && leds.some((l) => l.ledStatus === 'LIT');

      const checks: LevelCheck[] = [
        { label: 'Power ON & valid circuit', ok: powerOn && sim.converged },
        { label: 'Series current-limiting resistor present', ok: hasResistor },
        { label: 'LED is LIT safely (2–30 mA)', ok: anyLit && !anyBurned },
      ];

      const passed = checks.every((c) => c.ok);
      let feedback = 'Add a resistor in series to limit current below 30 mA.';
      if (!powerOn) feedback = 'Turn Power ON to test your circuit.';
      else if (anyBurned) feedback = 'LED is still overcurrent (>30 mA)! Make sure the resistor is in series, not bypassed.';
      else if (passed) feedback = 'Well done! The resistor drops excess voltage and keeps LED current in the safe zone.';

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-2-safe-current',
    number: 2,
    title: 'Target Current',
    topic: 'Resistor Sizing (10–20 mA)',
    objective:
      'A 10kΩ resistor limits current to only 0.3 mA—too dim to light the LED. Replace it with the right resistor so the LED runs between 10 mA and 20 mA.',
    hint: 'By Ohm’s Law: R = (5V - 2V) / 0.015A ≈ 200Ω. Delete the 10kΩ resistor (9) and place a 220Ω resistor (4) in its place.',
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 8, y: 4 } },
      { id: 'r-1', type: 'resistor', resistance: 10000, a: { x: 8, y: 4 }, b: { x: 10, y: 4 } },
      { id: 'w-2', type: 'wire', a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
    evaluate: (_components, sim, powerOn) => {
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const led = leds[0];
      const currentMa = powerOn && led ? led.current * 1000 : 0;
      const inRange = currentMa >= 10 && currentMa <= 20;
      const isLit = powerOn && led?.ledStatus === 'LIT';

      const checks: LevelCheck[] = [
        { label: 'Power ON & LED is LIT', ok: isLit },
        { label: `LED current in 10–20 mA (now ${currentMa.toFixed(1)} mA)`, ok: inRange },
      ];

      const passed = checks.every((c) => c.ok);
      let feedback = 'Adjust the resistor value to reach 10–20 mA.';
      if (passed) {
        feedback = `Spot on! At ${currentMa.toFixed(1)} mA, the LED shines brightly with plenty of safety margin.`;
      } else if (currentMa > 20) {
        feedback = `Current is too high (${currentMa.toFixed(1)} mA). Increase resistance.`;
      } else if (currentMa > 0 && currentMa < 10) {
        feedback = `Current is only ${currentMa.toFixed(1)} mA. Try a smaller resistor (220Ω).`;
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-3-parallel-leds',
    number: 3,
    title: 'Dual Lights',
    topic: 'Parallel Branches',
    objective:
      'Power a second LED from the same 5V battery so BOTH LEDs are lit safely with at least 10 mA each.',
    hint: 'Build a second vertical branch in parallel: connect top rail (x=12, y=3) → 220Ω resistor (rotate with R) → second LED → bottom GND rail.',
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 3 }, b: { x: 4, y: 9 } },
      { id: 'w-top1', type: 'wire', a: { x: 4, y: 3 }, b: { x: 8, y: 3 } },
      { id: 'r-1', type: 'resistor', resistance: 220, a: { x: 8, y: 3 }, b: { x: 8, y: 5 } },
      { id: 'w-mid1', type: 'wire', a: { x: 8, y: 5 }, b: { x: 8, y: 6 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 8, y: 6 }, b: { x: 8, y: 8 } },
      { id: 'w-bot1', type: 'wire', a: { x: 8, y: 8 }, b: { x: 8, y: 9 } },
      { id: 'w-gnd1', type: 'wire', a: { x: 8, y: 9 }, b: { x: 4, y: 9 } },
      // Second LED waiting to be wired in parallel
      { id: 'led-2', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 6 }, b: { x: 12, y: 8 } },
    ],
    evaluate: (_components, sim, powerOn) => {
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const burnedCount = powerOn ? leds.filter((l) => l.ledStatus === 'BURNED').length : 0;
      const brightLitCount = powerOn
        ? leds.filter((l) => l.ledStatus === 'LIT' && l.current >= 0.01).length
        : 0;

      const checks: LevelCheck[] = [
        { label: 'At least 2 LEDs on workbench', ok: leds.length >= 2 },
        { label: 'No burned LEDs', ok: burnedCount === 0 },
        { label: `Both LEDs LIT at ≥10 mA (${brightLitCount}/2)`, ok: brightLitCount >= 2 },
      ];

      const passed = checks.every((c) => c.ok);
      let feedback = 'Connect the second LED in parallel with its own 220Ω resistor.';
      if (burnedCount > 0) {
        feedback = 'One of the LEDs burned! Each parallel LED branch needs its own current-limiting resistor.';
      } else if (passed) {
        feedback = 'Great work! Parallel branches share the same 5V rail while each resistor regulates its own LED.';
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-4-and-gate',
    number: 4,
    title: 'Hardware AND Gate',
    topic: 'Switch Logic (Digital Foundations)',
    objective:
      'Wire two Switches in series with the 220Ω resistor and LED so the LED turns ON only when BOTH switches are closed. Close both switches to run the automatic logic testbench.',
    hint: 'Place a second Switch (8) in the gap between (x=8, y=4) and (x=10, y=4), then switch to Select (1) and click both switches to close them.',
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 6, y: 4 } },
      { id: 'sw-1', type: 'switch', closed: false, a: { x: 6, y: 4 }, b: { x: 8, y: 4 } },
      // Gap from (8,4) to (10,4) for the second switch
      { id: 'r-1', type: 'resistor', resistance: 220, a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
    evaluate: (components, sim, powerOn) => {
      const switches = components.filter((c) => c.type === 'switch');
      const hasTwoSwitches = switches.length >= 2;
      const bothClosed = hasTwoSwitches && switches[0].closed === true && switches[1].closed === true;
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const litWhenBothClosed =
        powerOn && bothClosed && leds.some((l) => l.ledStatus === 'LIT');

      // Automated truth-table testbench: verify opening EITHER switch turns LED OFF
      let truthTableValid = false;
      if (hasTwoSwitches && litWhenBothClosed) {
        const testWithSwitchOpen = (swIndex: number): boolean => {
          const targetId = switches[swIndex].id;
          const modified = components.map((c) =>
            c.id === targetId ? { ...c, closed: false } : c,
          );
          const testSim = solveCircuit(modified.map(toCircuitComponent));
          const testLeds = Object.values(testSim.components).filter((c) => c.type === 'led');
          return testLeds.length > 0 && testLeds.every((l) => l.ledStatus === 'OFF');
        };
        truthTableValid = testWithSwitchOpen(0) && testWithSwitchOpen(1);
      }

      const checks: LevelCheck[] = [
        { label: 'At least 2 switches in circuit', ok: hasTwoSwitches },
        { label: 'Both switches closed → LED is LIT', ok: litWhenBothClosed },
        { label: 'Testbench: opening either switch turns LED OFF', ok: truthTableValid },
      ];

      const passed = checks.every((c) => c.ok);
      let feedback = 'Place a second switch in series and close both switches to verify the AND truth table.';
      if (hasTwoSwitches && !bothClosed) {
        feedback = 'Click both switches in Select mode (1) to close them and trigger the testbench.';
      } else if (litWhenBothClosed && !truthTableValid) {
        feedback = 'The switches are not both gating the LED in series—opening one still leaves the LED lit.';
      } else if (passed) {
        feedback = 'AND Gate verified! Both switches must be HIGH (closed) for current to reach the LED.';
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-5-voltage-divider',
    number: 5,
    title: 'Voltage Divider (2.5V)',
    topic: 'Sensor Interfacing & KVL',
    objective:
      'Many microcontrollers and sensors need a half-voltage reference. Build a resistive voltage divider from the 5V rail so a junction node outputs 2.50V (±0.15V) while keeping battery current ≤ 10 mA.',
    hint: 'Connect two equal 1kΩ resistors (5) in series vertically from the top 5V rail (x=10, y=3) down to the GND rail (x=10, y=7), then wire (10,7) to GND. The midpoint will read 2.5V at 2.5 mA.',
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 5, y: 3 }, b: { x: 5, y: 9 } },
      { id: 'w-top', type: 'wire', a: { x: 5, y: 3 }, b: { x: 10, y: 3 } },
      { id: 'w-bot', type: 'wire', a: { x: 10, y: 9 }, b: { x: 5, y: 9 } },
    ],
    evaluate: (components, sim, powerOn) => {
      const resistors = components.filter((c) => c.type === 'resistor');
      const voltages = powerOn ? Object.values(sim.terminalVoltages) : [];
      const hasMidVoltage = voltages.some((v) => Math.abs(v - 2.5) <= 0.15);

      const batteries = Object.values(sim.components).filter((c) => c.type === 'battery');
      const totalCurrentMa = powerOn && batteries[0] ? Math.abs(batteries[0].current) * 1000 : 0;
      const lowPowerFlow = totalCurrentMa >= 0.1 && totalCurrentMa <= 10;

      const checks: LevelCheck[] = [
        { label: 'At least 2 resistors in series', ok: resistors.length >= 2 },
        { label: 'Midpoint node reads 2.50V ± 0.15V', ok: hasMidVoltage },
        { label: `Low-power current (0.1–10 mA; now ${totalCurrentMa.toFixed(2)} mA)`, ok: lowPowerFlow },
      ];

      const passed = checks.every((c) => c.ok);
      let feedback = 'Connect two equal resistors (e.g. 1kΩ + 1kΩ) in series between 5V and GND.';
      if (passed) {
        feedback = `Excellent! Vout = 5V × R2/(R1+R2) = 2.50V with only ${totalCurrentMa.toFixed(2)} mA draw.`;
      } else if (hasMidVoltage && totalCurrentMa > 10) {
        feedback = `Voltage is 2.5V, but current (${totalCurrentMa.toFixed(1)} mA) wastes too much power. Use larger resistors like 1kΩ.`;
      }

      return { passed, feedback, checks };
    },
  },
];
