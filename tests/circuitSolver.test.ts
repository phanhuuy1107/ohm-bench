import { describe, expect, it } from 'vitest';
import { solveCircuit } from '../src/core/circuitSolver';
import { CircuitComponent } from '../src/core/types';

describe('DC Circuit Solver (MNA)', () => {
  it('verifies Ohm Law for a single resistor (5V / 1kΩ = 5mA)', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 1000, terminals: ['vcc', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.terminalVoltages['vcc']).toBeCloseTo(5, 5);
    expect(res.terminalVoltages['gnd']).toBeCloseTo(0, 5);
    expect(res.components['r1'].current).toBeCloseTo(0.005, 5);
    expect(res.components['bat'].current).toBeCloseTo(0.005, 5);
  });

  it('solves a balanced 5V voltage divider (two 1kΩ resistors -> 2.5V midpoint)', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 1000, terminals: ['vcc', 'mid'] },
      { id: 'r2', type: 'resistor', resistance: 1000, terminals: ['mid', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.terminalVoltages['mid']).toBeCloseTo(2.5, 5);
    expect(res.components['r1'].current).toBeCloseTo(0.0025, 5);
    expect(res.components['r2'].current).toBeCloseTo(0.0025, 5);
  });

  it('solves parallel resistors (two 1kΩ in parallel -> 500Ω equivalent -> 10mA total)', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 1000, terminals: ['vcc', 'gnd'] },
      { id: 'r2', type: 'resistor', resistance: 1000, terminals: ['vcc', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.components['r1'].current).toBeCloseTo(0.005, 5);
    expect(res.components['r2'].current).toBeCloseTo(0.005, 5);
    expect(res.components['bat'].current).toBeCloseTo(0.01, 5);
  });

  it('lights an LED safely with a 220Ω current-limiting resistor (~13.6mA)', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 220, terminals: ['vcc', 'anode'] },
      { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['anode', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.components['led1'].ledStatus).toBe('LIT');
    // I = (5.0 - 2.0) / (220 + 1) ≈ 0.01357 A
    expect(res.components['led1'].current).toBeCloseTo(3 / 221, 4);
  });

  it('burns an LED connected directly across 5V without a resistor', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['vcc', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.components['led1'].ledStatus).toBe('BURNED');
    expect(res.components['led1'].current).toBeGreaterThan(0.03);
  });

  it('blocks current when an LED is reverse-biased', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 220, terminals: ['vcc', 'cathode'] },
      // Reversed: anode at GND, cathode at positive side
      { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['gnd', 'cathode'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.components['led1'].ledStatus).toBe('OFF');
    expect(res.components['led1'].current).toBeCloseTo(0, 6);
  });

  it('controls circuit flow with an open vs closed switch and wires', () => {
    const openCircuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['b_pos', 'b_neg'] },
      { id: 'w1', type: 'wire', terminals: ['b_pos', 'sw_a'] },
      { id: 'sw1', type: 'switch', closed: false, terminals: ['sw_a', 'sw_b'] },
      { id: 'r1', type: 'resistor', resistance: 220, terminals: ['sw_b', 'led_a'] },
      { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['led_a', 'b_neg'] },
    ];

    const openRes = solveCircuit(openCircuit);
    expect(openRes.components['led1'].ledStatus).toBe('OFF');
    expect(openRes.components['led1'].current).toBeCloseTo(0, 5);

    const closedCircuit = openCircuit.map((c) =>
      c.id === 'sw1' ? { ...c, closed: true } : c,
    );
    const closedRes = solveCircuit(closedCircuit);
    expect(closedRes.components['led1'].ledStatus).toBe('LIT');
    expect(closedRes.components['led1'].current).toBeCloseTo(3 / 221, 3);
    expect(closedRes.components['w1'].current).toBeCloseTo(3 / 221, 3);
  });

  it('lights an LED safely on a 9V battery with a 470Ω resistor (~14.9mA)', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 9, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 470, terminals: ['vcc', 'anode'] },
      { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['anode', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.components['led1'].ledStatus).toBe('LIT');
    expect(res.components['led1'].current).toBeCloseTo(7 / 471, 4);
  });

  it('burns an LED when battery voltage is raised to 12V with only a 220Ω resistor (~45mA)', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 12, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 220, terminals: ['vcc', 'anode'] },
      { id: 'led1', type: 'led', forwardVoltage: 2.0, terminals: ['anode', 'gnd'] },
    ];

    const res = solveCircuit(circuit);
    expect(res.converged).toBe(true);
    expect(res.components['led1'].ledStatus).toBe('BURNED');
    expect(res.components['led1'].current).toBeGreaterThan(0.04);
  });

  it('simulates RC capacitor charging to ~63.2% of 5V at t = τ = R·C = 1.0s', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 5, terminals: ['vcc', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 1000, terminals: ['vcc', 'node_c'] },
      { id: 'c1', type: 'capacitor', capacitance: 0.001, terminals: ['node_c', 'gnd'] },
    ];

    const dt = 1 / 60;
    let vCap = 0;
    for (let step = 0; step < 60; step++) {
      const res = solveCircuit(circuit, { dt, capacitorVoltages: { c1: vCap } });
      expect(res.converged).toBe(true);
      vCap = res.components['c1'].voltageDrop;
    }

    // Analytical Vc(τ) = 5 * (1 - e^-1) ≈ 3.1606 V
    expect(vCap).toBeGreaterThan(3.08);
    expect(vCap).toBeLessThan(3.24);
  });

  it('simulates RC capacitor discharging to ~36.8% of 5V at t = τ = 1.0s', () => {
    const circuit: CircuitComponent[] = [
      { id: 'bat', type: 'battery', voltage: 0, terminals: ['gnd_ref', 'gnd'] },
      { id: 'r1', type: 'resistor', resistance: 1000, terminals: ['node_c', 'gnd'] },
      { id: 'c1', type: 'capacitor', capacitance: 0.001, terminals: ['node_c', 'gnd'] },
    ];

    const dt = 1 / 60;
    let vCap = 5.0;
    for (let step = 0; step < 60; step++) {
      const res = solveCircuit(circuit, { dt, capacitorVoltages: { c1: vCap } });
      expect(res.converged).toBe(true);
      vCap = res.components['c1'].voltageDrop;
    }

    // Analytical Vc(τ) = 5 * e^-1 ≈ 1.8394 V
    expect(vCap).toBeGreaterThan(1.76);
    expect(vCap).toBeLessThan(1.92);
  });
});
