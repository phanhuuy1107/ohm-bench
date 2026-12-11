import { CircuitComponent, ComponentType } from '../core/types';

export interface GridPoint {
  x: number;
  y: number;
}

export type ToolType =
  | 'select'
  | 'wire'
  | 'battery'
  | 'resistor-220'
  | 'resistor-1k'
  | 'resistor-10k'
  | 'capacitor'
  | 'led'
  | 'switch'
  | 'delete';

export type Rotation = 0 | 1 | 2 | 3; // 0: right, 1: down, 2: left, 3: up

export interface PlacedComponent {
  id: string;
  type: ComponentType;
  a: GridPoint;
  b: GridPoint;
  voltage?: number;
  resistance?: number;
  capacitance?: number;
  forwardVoltage?: number;
  closed?: boolean;
}

export function pointKey(pt: GridPoint): string {
  return `${pt.x},${pt.y}`;
}

export function getSecondPoint(origin: GridPoint, rotation: Rotation, span = 2): GridPoint {
  switch (rotation) {
    case 0:
      return { x: origin.x + span, y: origin.y };
    case 1:
      return { x: origin.x, y: origin.y + span };
    case 2:
      return { x: origin.x - span, y: origin.y };
    case 3:
      return { x: origin.x, y: origin.y - span };
  }
}

export function toCircuitComponent(item: PlacedComponent): CircuitComponent {
  const terminals: [string, string] = [pointKey(item.a), pointKey(item.b)];
  switch (item.type) {
    case 'battery':
      return { id: item.id, type: 'battery', voltage: item.voltage ?? 5, terminals };
    case 'resistor':
      return { id: item.id, type: 'resistor', resistance: item.resistance ?? 220, terminals };
    case 'led':
      return { id: item.id, type: 'led', forwardVoltage: item.forwardVoltage ?? 2.0, terminals };
    case 'switch':
      return { id: item.id, type: 'switch', closed: item.closed ?? false, terminals };
    case 'wire':
      return { id: item.id, type: 'wire', terminals };
    case 'capacitor':
      return {
        id: item.id,
        type: 'capacitor',
        capacitance: item.capacitance ?? 0.001,
        terminals,
      };
  }
}

export function formatCapacitance(farads: number): string {
  const micro = farads * 1e6;
  if (micro >= 1000) {
    const milli = farads * 1e3;
    return Number.isInteger(milli) ? `${milli}mF` : `${Math.round(micro)}µF`;
  }
  return `${Math.round(micro)}µF`;
}

export function formatResistance(ohms: number): string {
  if (ohms >= 1000) {
    const k = ohms / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}kΩ`;
  }
  return `${ohms}Ω`;
}

export function formatCurrent(amps: number): string {
  const abs = Math.abs(amps);
  if (abs === 0) return '0.00 mA';
  if (abs >= 1) return `${amps.toFixed(2)} A`;
  return `${(amps * 1000).toFixed(2)} mA`;
}
