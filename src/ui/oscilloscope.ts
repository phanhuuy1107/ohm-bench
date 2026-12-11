/**
 * Minimalist white-paper Mini Oscilloscope for plotting Capacitor voltage Vc(t).
 */
export function renderOscilloscope(
  canvas: HTMLCanvasElement,
  samples: number[],
  maxVoltage = 5,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 240;
  const cssH = canvas.clientHeight || 110;
  if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const padL = 28;
  const padR = 8;
  const padT = 10;
  const padB = 14;
  const plotW = cssW - padL - padR;
  const plotH = cssH - padT - padB;

  // Clean paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cssW, cssH);

  // Horizontal voltage grid lines (0V, mid, maxV)
  const scaleMax = Math.max(5, maxVoltage);
  const ticks = [0, scaleMax / 2, scaleMax];
  ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (const val of ticks) {
    const y = padT + plotH * (1 - val / scaleMax);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(cssW - padR, y);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.fillText(`${val.toFixed(1)}V`, padL - 4, y);
  }

  // Plot border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(padL, padT, plotW, plotH);

  if (samples.length < 2) return;

  // Waveform curve
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.8;
  ctx.beginPath();

  const maxPoints = 240;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(0, Math.min(scaleMax, Math.abs(samples[i])));
    const x = padL + (i / (maxPoints - 1)) * plotW;
    const y = padT + plotH * (1 - v / scaleMax);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Current value dot at latest sample
  const lastIdx = samples.length - 1;
  const lastV = Math.max(0, Math.min(scaleMax, Math.abs(samples[lastIdx])));
  const lastX = padL + (lastIdx / (maxPoints - 1)) * plotW;
  const lastY = padT + plotH * (1 - lastV / scaleMax);

  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
  ctx.fill();
}
