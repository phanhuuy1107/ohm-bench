export type ComponentType = 'battery' | 'resistor' | 'led' | 'switch' | 'wire' | 'capacitor';

export interface BaseComponent {
  id: string;
  type: ComponentType;
  /**
   * Two terminal IDs representing the electrical connection points:
   * - battery: [positive, negative]
   * - led: [anode (+), cathode (-)]
   * - resistor / switch / wire: [terminalA, terminalB]
   */
  terminals: [string, string];
}

export interface BatteryComponent extends BaseComponent {
  type: 'battery';
  /** Voltage in Volts (V), e.g. 5 or 9 */
  voltage: number;
}

export interface ResistorComponent extends BaseComponent {
  type: 'resistor';
  /** Resistance in Ohms (Ω), must be > 0 */
  resistance: number;
}

export interface LedComponent extends BaseComponent {
  type: 'led';
  /** Forward voltage drop in Volts (V), defaults to 2.0V */
  forwardVoltage?: number;
  /** Minimum current to visibly light up in Amperes (A), defaults to 0.002A (2mA) */
  minLitCurrent?: number;
  /** Maximum safe current before burning out in Amperes (A), defaults to 0.030A (30mA) */
  maxCurrent?: number;
}

export interface SwitchComponent extends BaseComponent {
  type: 'switch';
  /** true = closed (conducting), false = open (disconnected) */
  closed: boolean;
}

export interface WireComponent extends BaseComponent {
  type: 'wire';
}

export interface CapacitorComponent extends BaseComponent {
  type: 'capacitor';
  /** Capacitance in Farads (F), e.g. 0.001 = 1000 µF */
  capacitance: number;
}

export type CircuitComponent =
  | BatteryComponent
  | ResistorComponent
  | LedComponent
  | SwitchComponent
  | WireComponent
  | CapacitorComponent;

export interface SolveOptions {
  /** Time step in seconds for transient analysis (e.g. 1/60). If omitted, capacitors act as DC open circuits. */
  dt?: number;
  /** Previous voltage V(terminal[0]) - V(terminal[1]) across each capacitor by ID */
  capacitorVoltages?: Record<string, number>;
}

export type LedStatus = 'OFF' | 'LIT' | 'BURNED';

export interface ComponentResult {
  id: string;
  type: ComponentType;
  /** Voltage across terminals: V(terminal[0]) - V(terminal[1]) in Volts */
  voltageDrop: number;
  /** Current flowing from terminal[0] to terminal[1] in Amperes */
  current: number;
  /** Power dissipated/supplied in Watts */
  power: number;
  /** Only populated for LED components */
  ledStatus?: LedStatus;
}

export interface SimulationResult {
  converged: boolean;
  error?: string;
  /** Electrical potential (V) at each terminal ID relative to GND (0V) */
  terminalVoltages: Record<string, number>;
  /** Per-component electrical measurements keyed by component ID */
  components: Record<string, ComponentResult>;
}
