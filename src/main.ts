import './style.css';
import { solveCircuit } from './core/circuitSolver';
import { CircuitComponent } from './core/types';

// Sample circuit: 5V Battery -> 220Ω Resistor -> LED -> GND
const sampleCircuit: CircuitComponent[] = [
  { id: 'bat1', type: 'battery', voltage: 5, terminals: ['n_vcc', 'n_gnd'] },
  { id: 'r1', type: 'resistor', resistance: 220, terminals: ['n_vcc', 'n_mid'] },
  { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['n_mid', 'n_gnd'] },
];

const result = solveCircuit(sampleCircuit);

const outputEl = document.getElementById('sim-output');
if (outputEl) {
  outputEl.textContent = JSON.stringify(result, null, 2);
}
