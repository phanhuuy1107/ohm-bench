import { ComponentResult, SimulationResult } from '../core/types';
import {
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
  // 1. Blueprint dark background
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle engineering dot grid
  ctx.fillStyle = '#1e293b';
  for (let x = GRID_SIZE; x < width; x += GRID_SIZE) {
    for (let y = GRID_SIZE; y < height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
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
    ctx.arc(p.x, p.y, count > 1 ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = voltageColor(voltage);
    ctx.fill();
    ctx.strokeStyle = '#0b1220';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (state.showVoltages && voltage !== undefined && count >= 2) {
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#94a3b8';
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
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (state.hoverGrid) {
    const p = gridToPixel(state.hoverGrid);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function voltageColor(v: number | undefined): string {
  if (v === undefined) return '#64748b';
  if (v <= 0.05) return '#38bdf8'; // GND / 0V
  if (v >= 4.0) return '#f87171'; // High voltage rail
  return '#fbbf24'; // Intermediate voltage (e.g. voltage divider)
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
    ctx.globalAlpha = 0.5;
  }

  ctx.translate(pA.x, pA.y);
  ctx.rotate(angle);

  // Selection or hover aura
  if (opts.isSelected || opts.isHovered) {
    ctx.strokeStyle = opts.isSelected ? '#38bdf8' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = opts.isSelected ? 10 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
  }

  const baseColor = opts.isGhost ? '#38bdf8' : '#cbd5e1';

  switch (comp.type) {
    case 'wire': {
      ctx.strokeStyle = Math.abs(current) > 1e-4 ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      break;
    }

    case 'battery': {
      const mid = len / 2;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - 7, 0);
      ctx.moveTo(mid + 7, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Long positive plate (a side)
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mid - 7, -15);
      ctx.lineTo(mid - 7, 15);
      ctx.stroke();

      // Short negative plate (b side)
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(mid + 7, -8);
      ctx.lineTo(mid + 7, 8);
      ctx.stroke();

      drawLabel(ctx, mid, -20, `${comp.voltage ?? 5}V`, angle, '#f8fafc');
      drawLabel(ctx, mid - 15, 13, '+', angle, '#f87171');
      drawLabel(ctx, mid + 15, 13, '-', angle, '#38bdf8');
      break;
    }

    case 'resistor': {
      const mid = len / 2;
      const bodyHalf = Math.min(22, len * 0.32);
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.5;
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
        ctx.lineTo(x1, sign * 9);
        ctx.lineTo(x2, -sign * 9);
        ctx.lineTo(x3, 0);
      }

      ctx.lineTo(len, 0);
      ctx.stroke();

      drawLabel(ctx, mid, -16, formatResistance(comp.resistance ?? 220), angle, '#e2e8f0');
      break;
    }

    case 'switch': {
      const mid = len / 2;
      const gap = 14;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - gap, 0);
      ctx.moveTo(mid + gap, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Switch pivot dots
      ctx.fillStyle = comp.closed ? '#4ade80' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(mid - gap, 0, 3.5, 0, Math.PI * 2);
      ctx.arc(mid + gap, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Lever arm
      ctx.strokeStyle = comp.closed ? '#4ade80' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mid - gap, 0);
      if (comp.closed) {
        ctx.lineTo(mid + gap, 0);
      } else {
        ctx.lineTo(mid + gap - 4, -14);
      }
      ctx.stroke();

      drawLabel(ctx, mid, -18, comp.closed ? 'ON' : 'OFF', angle, comp.closed ? '#4ade80' : '#f59e0b');
      break;
    }

    case 'led': {
      const mid = len / 2;
      const status = result?.ledStatus ?? 'OFF';

      // Glow halo when LIT or warning aura when BURNED
      if (!opts.isGhost && status === 'LIT') {
        const intensity = Math.min(1, Math.max(0.25, Math.abs(current) / 0.02));
        const grad = ctx.createRadialGradient(mid, 0, 2, mid, 0, 28);
        grad.addColorStop(0, `rgba(74, 222, 128, ${0.85 * intensity})`);
        grad.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mid, 0, 28, 0, Math.PI * 2);
        ctx.fill();
      } else if (!opts.isGhost && status === 'BURNED') {
        const pulse = 0.55 + 0.35 * Math.sin(opts.timeSec * 10);
        const grad = ctx.createRadialGradient(mid, 0, 2, mid, 0, 30);
        grad.addColorStop(0, `rgba(239, 68, 68, ${pulse})`);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mid, 0, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      // Leads
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(mid - 11, 0);
      ctx.moveTo(mid + 11, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Diode triangle (pointing from anode a -> cathode b)
      ctx.beginPath();
      ctx.moveTo(mid - 11, -11);
      ctx.lineTo(mid - 11, 11);
      ctx.lineTo(mid + 11, 0);
      ctx.closePath();
      ctx.fillStyle =
        status === 'LIT'
          ? '#4ade80'
          : status === 'BURNED'
            ? '#ef4444'
            : '#334155';
      ctx.fill();
      ctx.strokeStyle =
        status === 'LIT'
          ? '#86efac'
          : status === 'BURNED'
            ? '#fca5a5'
            : baseColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cathode bar
      ctx.beginPath();
      ctx.moveTo(mid + 11, -11);
      ctx.lineTo(mid + 11, 11);
      ctx.stroke();

      // Status label
      const label = status === 'BURNED' ? 'BURNED!' : status === 'LIT' ? 'LED ON' : 'LED';
      const labelColor =
        status === 'BURNED' ? '#f87171' : status === 'LIT' ? '#4ade80' : '#94a3b8';
      drawLabel(ctx, mid, -19, label, angle, labelColor);
      break;
    }
  }

  // Animated conventional current particles
  if (!opts.isGhost && Math.abs(current) >= 1e-4) {
    // Battery current is reported as leaving terminal a (+), so visual flow outside is b -> a inside battery
    const flowDir = comp.type === 'battery' ? -Math.sign(current) : Math.sign(current);
    const speed = 26 + Math.min(110, Math.log10(1 + Math.abs(current) * 1000) * 55);
    const spacing = 22;
    const rawOffset = (opts.timeSec * speed * flowDir) % spacing;
    const startOffset = rawOffset < 0 ? rawOffset + spacing : rawOffset;

    ctx.fillStyle = result?.ledStatus === 'BURNED' ? '#fca5a5' : '#38bdf8';
    for (let pos = startOffset; pos < len; pos += spacing) {
      ctx.beginPath();
      ctx.arc(pos, 0, 2.7, 0, Math.PI * 2);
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
  // Keep text upright regardless of component rotation
  ctx.rotate(-parentAngle);
  ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
