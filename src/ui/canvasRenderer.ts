import { ComponentResult, SimulationResult } from '../core/types';
import {
  formatCapacitance,
  formatResistance,
  GridPoint,
  PlacedComponent,
  pointKey,
} from './boardTypes';

export const GRID_SIZE = 44;

export interface RenderState {
  components: PlacedComponent[];
  simulation: SimulationResult;
  selectedId: string | null;
  hoveredId: string | null;
  ghost: PlacedComponent | null;
  hoverGrid: GridPoint | null;
  wireStart: GridPoint | null;
  powerOn: boolean;
  showVoltages: boolean;
  timeSec: number;
}

export function gridToPixel(pt: GridPoint): { x: number; y: number } {
  return { x: pt.x * GRID_SIZE, y: pt.y * GRID_SIZE };
}

export function pixelToGrid(px: number, py: number): GridPoint {
  return {
    x: Math.round(px / GRID_SIZE),
    y: Math.round(py / GRID_SIZE),
  };
}

export function renderBoard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState,
): void {
  // 1. Clean white engineering paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle neutral dot grid
  ctx.fillStyle = '#cbd5e1';
  for (let x = GRID_SIZE; x < width; x += GRID_SIZE) {
    for (let y = GRID_SIZE; y < height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Draw placed components
  for (const comp of state.components) {
    const result = state.powerOn ? state.simulation.components[comp.id] : undefined;
    const isSelected = comp.id === state.selectedId;
    const isHovered = comp.id === state.hoveredId;
    drawComponent(ctx, comp, result, {
      isSelected,
      isHovered,
      isGhost: false,
      timeSec: state.timeSec,
    });
  }

  // 4. Draw junction dots & optional node voltages
  const terminalCounts = new Map<string, { pt: GridPoint; count: number }>();
  for (const comp of state.components) {
    for (const pt of [comp.a, comp.b]) {
      const key = pointKey(pt);
      const entry = terminalCounts.get(key);
      if (entry) {
        entry.count++;
      } else {
        terminalCounts.set(key, { pt, count: 1 });
      }
    }
  }

  for (const [key, { pt, count }] of terminalCounts) {
    const p = gridToPixel(pt);
    const voltage = state.powerOn ? state.simulation.terminalVoltages[key] : undefined;

    ctx.beginPath();
    ctx.arc(p.x, p.y, count > 1 ? 4.2 : 3.0, 0, Math.PI * 2);
    ctx.fillStyle = voltageColor(voltage);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (state.showVoltages && voltage !== undefined && count >= 2) {
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${voltage.toFixed(1)}V`, p.x + 6, p.y - 4);
    }
  }

  // 5. Draw ghost preview (placing component or dragging wire)
  if (state.ghost) {
    drawComponent(ctx, state.ghost, undefined, {
      isSelected: false,
      isHovered: false,
      isGhost: true,
      timeSec: state.timeSec,
    });
  }

  // 6. Highlight active wire start or hovered grid point
  if (state.wireStart) {
    const p = gridToPixel(state.wireStart);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (state.hoverGrid) {
    const p = gridToPixel(state.hoverGrid);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function voltageColor(v: number | undefined): string {
  if (v === undefined) return '#94a3b8';
  if (v <= 0.05) return '#475569'; // GND / 0V (neutral slate)
  if (v >= 4.0) return '#b91c1c'; // High voltage rail (muted red)
  return '#b45309'; // Intermediate voltage (muted amber)
}

interface DrawOptions {
  isSelected: boolean;
  isHovered: boolean;
  isGhost: boolean;
  timeSec: number;
}

function drawComponent(
  ctx: CanvasRenderingContext2D,
  comp: PlacedComponent,
  result: ComponentResult | undefined,
  opts: DrawOptions,
): void {
  const pA = gridToPixel(comp.a);
  const pB = gridToPixel(comp.b);
  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const angle = Math.atan2(dy, dx);
  const current = result?.current ?? 0;

  ctx.save();
  if (opts.isGhost) {
    ctx.globalAlpha = 0.45;
  }

  ctx.translate(pA.x, pA.y);
  ctx.rotate(angle);

  // Neutral selection or hover highlight
  if (opts.isSelected || opts.isHovered) {
    ctx.strokeStyle = opts.isSelected
      ? 'rgba(51, 65, 85, 0.22)'
      : 'rgba(100, 116, 139, 0.14)';
    ctx.lineWidth = opts.isSelected ? 12 : 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
  }

  const baseColor = opts.isGhost ? '#475569' : '#1e293b';

  switch (comp.type) {
    case 'wire': {
      ctx.strokeStyle = Math.abs(current) > 1e-4 ? '#334155' : '#64748b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      break;
    }

    case 'battery': {
      const mid = len / 2;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - 7, 0);
      ctx.moveTo(mid + 7, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Long positive plate (a side)
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mid - 7, -15);
      ctx.lineTo(mid - 7, 15);
      ctx.stroke();

      // Short negative plate (b side)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(mid + 7, -8);
      ctx.lineTo(mid + 7, 8);
      ctx.stroke();

      drawLabel(ctx, mid, -20, `${comp.voltage ?? 5}V`, angle, '#0f172a');
      drawLabel(ctx, mid - 15, 13, '+', angle, '#991b1b');
      drawLabel(ctx, mid + 15, 13, '-', angle, '#475569');
      break;
    }

    case 'resistor': {
      const mid = len / 2;
      const bodyHalf = Math.min(22, len * 0.32);
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - bodyHalf, 0);

      // Zigzag resistor body
      const peaks = 6;
      const step = (bodyHalf * 2) / peaks;
      for (let i = 0; i < peaks; i++) {
        const x1 = mid - bodyHalf + i * step + step * 0.25;
        const x2 = mid - bodyHalf + i * step + step * 0.75;
        const x3 = mid - bodyHalf + (i + 1) * step;
        const sign = i % 2 === 0 ? -1 : 1;
        ctx.lineTo(x1, sign * 8.5);
        ctx.lineTo(x2, -sign * 8.5);
        ctx.lineTo(x3, 0);
      }

      ctx.lineTo(len, 0);
      ctx.stroke();

      drawLabel(ctx, mid, -16, formatResistance(comp.resistance ?? 220), angle, '#1e293b');
      break;
    }

    case 'capacitor': {
      const mid = len / 2;
      const gap = 5;
      const vCap = result?.voltageDrop ?? 0;

      // Leads
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - gap, 0);
      ctx.moveTo(mid + gap, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Parallel capacitor plates
      ctx.strokeStyle = Math.abs(vCap) > 0.2 ? '#2563eb' : baseColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(mid - gap, -13);
      ctx.lineTo(mid - gap, 13);
      ctx.moveTo(mid + gap, -13);
      ctx.lineTo(mid + gap, 13);
      ctx.stroke();

      const capText = formatCapacitance(comp.capacitance ?? 0.001);
      const label = opts.isGhost ? capText : `${capText} · ${vCap.toFixed(1)}V`;
      drawLabel(ctx, mid, -22, label, angle, '#1e293b');
      break;
    }

    case 'switch': {
      const mid = len / 2;
      const gap = 14;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - gap, 0);
      ctx.moveTo(mid + gap, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Switch pivot dots
      ctx.fillStyle = comp.closed ? '#15803d' : '#64748b';
      ctx.beginPath();
      ctx.arc(mid - gap, 0, 3.2, 0, Math.PI * 2);
      ctx.arc(mid + gap, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Lever arm
      ctx.strokeStyle = comp.closed ? '#15803d' : '#475569';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mid - gap, 0);
      if (comp.closed) {
        ctx.lineTo(mid + gap, 0);
      } else {
        ctx.lineTo(mid + gap - 4, -14);
      }
      ctx.stroke();

      drawLabel(
        ctx,
        mid,
        -18,
        comp.closed ? 'ON' : 'OFF',
        angle,
        comp.closed ? '#15803d' : '#64748b',
      );
      break;
    }

    case 'led': {
      const mid = len / 2;
      const status = result?.ledStatus ?? 'OFF';

      // Restrained glow halo when LIT or warning ring when BURNED
      if (!opts.isGhost && status === 'LIT') {
        const intensity = Math.min(1, Math.max(0.25, Math.abs(current) / 0.02));
        const grad = ctx.createRadialGradient(mid, 0, 2, mid, 0, 26);
        grad.addColorStop(0, `rgba(22, 163, 74, ${0.38 * intensity})`);
        grad.addColorStop(1, 'rgba(22, 163, 74, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mid, 0, 26, 0, Math.PI * 2);
        ctx.fill();
      } else if (!opts.isGhost && status === 'BURNED') {
        const pulse = 0.25 + 0.2 * Math.sin(opts.timeSec * 8);
        const grad = ctx.createRadialGradient(mid, 0, 2, mid, 0, 28);
        grad.addColorStop(0, `rgba(220, 38, 38, ${pulse})`);
        grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mid, 0, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Leads
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - 11, 0);
      ctx.moveTo(mid + 11, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Diode triangle (pointing from anode a -> cathode b)
      ctx.beginPath();
      ctx.moveTo(mid - 11, -10.5);
      ctx.lineTo(mid - 11, 10.5);
      ctx.lineTo(mid + 11, 0);
      ctx.closePath();
      ctx.fillStyle =
        status === 'LIT'
          ? '#22c55e'
          : status === 'BURNED'
            ? '#dc2626'
            : '#f1f5f9';
      ctx.fill();
      ctx.strokeStyle =
        status === 'LIT'
          ? '#15803d'
          : status === 'BURNED'
            ? '#991b1b'
            : baseColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cathode bar
      ctx.beginPath();
      ctx.moveTo(mid + 11, -10.5);
      ctx.lineTo(mid + 11, 10.5);
      ctx.stroke();

      // Status label
      const label = status === 'BURNED' ? 'BURNED' : status === 'LIT' ? 'LED ON' : 'LED';
      const labelColor =
        status === 'BURNED' ? '#b91c1c' : status === 'LIT' ? '#15803d' : '#64748b';
      drawLabel(ctx, mid, -28, label, angle, labelColor);
      break;
    }
  }

  // Subtle neutral-blue animated conventional current particles
  if (!opts.isGhost && Math.abs(current) >= 1e-4) {
    const flowDir = comp.type === 'battery' ? -Math.sign(current) : Math.sign(current);
    const speed = 26 + Math.min(100, Math.log10(1 + Math.abs(current) * 1000) * 50);
    const spacing = 22;
    const rawOffset = (opts.timeSec * speed * flowDir) % spacing;
    const startOffset = rawOffset < 0 ? rawOffset + spacing : rawOffset;

    ctx.fillStyle = result?.ledStatus === 'BURNED' ? '#dc2626' : '#2563eb';
    for (let pos = startOffset; pos < len; pos += spacing) {
      ctx.beginPath();
      ctx.arc(pos, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  parentAngle: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-parentAngle);
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
