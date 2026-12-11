import { PlacedComponent } from './boardTypes';

export interface CircuitPreset {
  id: string;
  name: string;
  description: string;
  components: PlacedComponent[];
}

export const PRESETS: CircuitPreset[] = [
  {
    id: 'safe-led',
    name: 'Safe LED (220Ω)',
    description: '5V battery + Switch + 220Ω resistor + LED (~13.6 mA safe current). Click the switch to toggle.',
    components: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 6, y: 4 } },
      { id: 'sw-1', type: 'switch', closed: true, a: { x: 6, y: 4 }, b: { x: 8, y: 4 } },
      { id: 'w-2', type: 'wire', a: { x: 8, y: 4 }, b: { x: 10, y: 4 } },
      { id: 'r-1', type: 'resistor', resistance: 220, a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
  },
  {
    id: 'burn-led',
    name: 'LED Overcurrent (Burn!)',
    description: 'No resistor! Close the switch to see why a 5V source burns an unprotected LED.',
    components: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 7, y: 4 } },
      { id: 'sw-1', type: 'switch', closed: false, a: { x: 7, y: 4 }, b: { x: 9, y: 4 } },
      { id: 'w-2', type: 'wire', a: { x: 9, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
  },
  {
    id: 'voltage-divider',
    name: 'Voltage Divider (2.5V)',
    description: 'Two 1kΩ resistors divide 5V evenly into 2.50V at the midpoint.',
    components: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 5, y: 3 }, b: { x: 5, y: 9 } },
      { id: 'w-1', type: 'wire', a: { x: 5, y: 3 }, b: { x: 11, y: 3 } },
      { id: 'r-1', type: 'resistor', resistance: 1000, a: { x: 11, y: 3 }, b: { x: 11, y: 6 } },
      { id: 'r-2', type: 'resistor', resistance: 1000, a: { x: 11, y: 6 }, b: { x: 11, y: 9 } },
      { id: 'w-2', type: 'wire', a: { x: 11, y: 9 }, b: { x: 5, y: 9 } },
    ],
  },
  {
    id: 'parallel-leds',
    name: 'Parallel LEDs',
    description: 'Two independent 220Ω + LED branches in parallel, each receiving ~13.6 mA.',
    components: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 3, y: 3 }, b: { x: 3, y: 9 } },
      { id: 'w-top1', type: 'wire', a: { x: 3, y: 3 }, b: { x: 8, y: 3 } },
      { id: 'w-top2', type: 'wire', a: { x: 8, y: 3 }, b: { x: 13, y: 3 } },
      { id: 'r-1', type: 'resistor', resistance: 220, a: { x: 8, y: 3 }, b: { x: 8, y: 6 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 8, y: 6 }, b: { x: 8, y: 9 } },
      { id: 'r-2', type: 'resistor', resistance: 220, a: { x: 13, y: 3 }, b: { x: 13, y: 6 } },
      { id: 'led-2', type: 'led', forwardVoltage: 2.0, a: { x: 13, y: 6 }, b: { x: 13, y: 9 } },
      { id: 'w-bot1', type: 'wire', a: { x: 13, y: 9 }, b: { x: 8, y: 9 } },
      { id: 'w-bot2', type: 'wire', a: { x: 8, y: 9 }, b: { x: 3, y: 9 } },
    ],
  },
  {
    id: 'rc-charging',
    name: 'RC Charging (τ = 1.0s)',
    description:
      '5V + Switch + 1kΩ Resistor + 1000µF Capacitor (τ = R·C = 1.0s). Watch Vc(t) rise exponentially on the Mini Oscilloscope, or click Discharge to replay!',
    components: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 3 }, b: { x: 4, y: 9 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 3 }, b: { x: 6, y: 3 } },
      { id: 'sw-1', type: 'switch', closed: true, a: { x: 6, y: 3 }, b: { x: 8, y: 3 } },
      { id: 'r-1', type: 'resistor', resistance: 1000, a: { x: 8, y: 3 }, b: { x: 10, y: 3 } },
      { id: 'w-2', type: 'wire', a: { x: 10, y: 3 }, b: { x: 12, y: 3 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 3 }, b: { x: 12, y: 5 } },
      { id: 'cap-1', type: 'capacitor', capacitance: 0.001, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 9 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 9 }, b: { x: 4, y: 9 } },
    ],
  },
];
