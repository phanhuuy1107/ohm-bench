import { solveCircuit } from '../core/circuitSolver';
import { SimulationResult } from '../core/types';
import {
  LevelEvaluation,
  PUZZLE_LEVELS,
  PuzzleLevel,
} from '../game/levels';
import {
  formatCapacitance,
  formatCurrent,
  formatResistance,
  getSecondPoint,
  GridPoint,
  PlacedComponent,
  Rotation,
  toCircuitComponent,
  ToolType,
} from './boardTypes';
import {
  gridToPixel,
  pixelToGrid,
  renderBoard,
} from './canvasRenderer';
import { Lang, TRANSLATIONS } from './i18n';
import { renderOscilloscope } from './oscilloscope';
import { PRESETS } from './presets';

export interface WorkbenchCallbacks {
  onStateChange: (workbench: CircuitWorkbench) => void;
}

export class CircuitWorkbench {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly callbacks: WorkbenchCallbacks;

  components: PlacedComponent[] = [];
  simulation: SimulationResult;
  activeTool: ToolType = 'select';
  rotation: Rotation = 0;
  selectedId: string | null = null;
  hoveredId: string | null = null;
  hoverGrid: GridPoint | null = null;
  wireStart: GridPoint | null = null;
  powerOn = true;
  showVoltages = true;
  activePresetId: string | null = null;
  activeLevel: PuzzleLevel | null = null;
  levelEval: LevelEvaluation | null = null;
  showHint = false;
  completedLevelIds = new Set<string>();
  lang: Lang = 'vi';

  private readonly storageKey = 'ohm-bench:completed-levels';
  private readonly langKey = 'ohm-bench:lang';
  private readonly maxHistory = 50;
  private undoStack: PlacedComponent[][] = [];
  private redoStack: PlacedComponent[][] = [];
  private capacitorVoltages: Record<string, number> = {};
  private scopeHistory: number[] = [];
  private scopeCanvas: HTMLCanvasElement | null = null;
  private lastFrameMs = 0;
  private idCounter = 100;
  private animFrameId = 0;
  private width = 800;
  private height = 560;

  constructor(canvas: HTMLCanvasElement, callbacks: WorkbenchCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.loadPreferences();
    this.simulation = solveCircuit([]);
    // Start with a calm, safe LED circuit in the background behind the Welcome screen
    this.loadPreset(PRESETS[0].id);
    this.bindEvents();
    this.resize();
    this.startLoop();
  }

  private loadPreferences(): void {
    try {
      const savedLang = window.localStorage.getItem(this.langKey);
      if (savedLang === 'vi' || savedLang === 'en') {
        this.lang = savedLang;
      }
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === 'string') this.completedLevelIds.add(id);
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  setLang(lang: Lang): void {
    this.lang = lang;
    try {
      window.localStorage.setItem(this.langKey, lang);
    } catch {
      // Ignore storage errors
    }
    this.recompute();
  }

  private saveProgress(): void {
    try {
      window.localStorage.setItem(
        this.storageKey,
        JSON.stringify([...this.completedLevelIds]),
      );
    } catch {
      // Ignore storage errors
    }
  }

  private cloneComponents(list: PlacedComponent[]): PlacedComponent[] {
    return list.map((c) => ({ ...c, a: { ...c.a }, b: { ...c.b } }));
  }

  private pushHistory(): void {
    this.undoStack.push(this.cloneComponents(this.components));
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  setScopeCanvas(canvas: HTMLCanvasElement | null): void {
    this.scopeCanvas = canvas;
  }

  hasCapacitor(): boolean {
    return this.components.some((c) => c.type === 'capacitor');
  }

  getActiveCapacitor(): PlacedComponent | null {
    const selected = this.components.find(
      (c) => c.id === this.selectedId && c.type === 'capacitor',
    );
    if (selected) return selected;
    return this.components.find((c) => c.type === 'capacitor') ?? null;
  }

  dischargeCapacitors(): void {
    this.capacitorVoltages = {};
    this.scopeHistory = [];
    this.recompute();
  }

  setSelectedCapacitance(farads: number): void {
    if (!this.selectedId) return;
    const comp = this.components.find((c) => c.id === this.selectedId);
    if (comp && comp.type === 'capacitor' && Number.isFinite(farads) && farads > 0) {
      this.pushHistory();
      comp.capacitance = farads;
      this.recompute();
    }
  }

  private clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.capacitorVoltages = {};
    this.scopeHistory = [];
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): void {
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(this.cloneComponents(this.components));
    this.components = prev;
    if (this.selectedId && !this.components.some((c) => c.id === this.selectedId)) {
      this.selectedId = null;
    }
    this.wireStart = null;
    this.recompute();
  }

  redo(): void {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(this.cloneComponents(this.components));
    this.components = next;
    if (this.selectedId && !this.components.some((c) => c.id === this.selectedId)) {
      this.selectedId = null;
    }
    this.wireStart = null;
    this.recompute();
  }

  loadLevel(levelId: string): void {
    const level = PUZZLE_LEVELS.find((l) => l.id === levelId);
    if (!level) return;
    this.activeLevel = level;
    this.activePresetId = null;
    this.showHint = false;
    this.components = this.cloneComponents(level.starterComponents);
    this.clearHistory();
    this.selectedId = null;
    this.wireStart = null;
    this.powerOn = true;
    this.recompute();
  }

  resetLevel(): void {
    if (this.activeLevel) {
      this.loadLevel(this.activeLevel.id);
    }
  }

  nextLevel(): void {
    if (!this.activeLevel) return;
    const idx = PUZZLE_LEVELS.findIndex((l) => l.id === this.activeLevel!.id);
    const next = PUZZLE_LEVELS[idx + 1];
    if (next) {
      this.loadLevel(next.id);
    }
  }

  toggleHint(): void {
    this.showHint = !this.showHint;
    this.callbacks.onStateChange(this);
  }

  loadPreset(presetId: string): void {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.activeLevel = null;
    this.activePresetId = preset.id;
    this.levelEval = null;
    this.showHint = false;
    this.components = this.cloneComponents(preset.components);
    this.clearHistory();
    this.selectedId = null;
    this.wireStart = null;
    this.powerOn = true;
    this.recompute();
  }

  clearBoard(): void {
    if (this.components.length > 0) {
      this.pushHistory();
    }
    this.activeLevel = null;
    this.activePresetId = null;
    this.levelEval = null;
    this.showHint = false;
    this.components = [];
    this.selectedId = null;
    this.wireStart = null;
    this.recompute();
  }

  setTool(tool: ToolType): void {
    this.activeTool = tool;
    this.wireStart = null;
    if (tool !== 'select') {
      this.selectedId = null;
    }
    this.callbacks.onStateChange(this);
  }

  rotate(): void {
    this.rotation = ((this.rotation + 1) % 4) as Rotation;
    this.callbacks.onStateChange(this);
  }

  togglePower(): void {
    this.powerOn = !this.powerOn;
    this.recompute();
  }

  setShowVoltages(show: boolean): void {
    this.showVoltages = show;
    this.callbacks.onStateChange(this);
  }

  deleteSelected(): void {
    if (!this.selectedId) return;
    this.pushHistory();
    this.components = this.components.filter((c) => c.id !== this.selectedId);
    this.selectedId = null;
    this.recompute();
  }

  toggleSelectedSwitch(): void {
    if (!this.selectedId) return;
    const comp = this.components.find((c) => c.id === this.selectedId);
    if (comp && comp.type === 'switch') {
      this.pushHistory();
      comp.closed = !comp.closed;
      this.recompute();
    }
  }

  flipSelectedPolarity(): void {
    if (!this.selectedId) return;
    const comp = this.components.find((c) => c.id === this.selectedId);
    if (comp && (comp.type === 'battery' || comp.type === 'led')) {
      this.pushHistory();
      const tmp = comp.a;
      comp.a = comp.b;
      comp.b = tmp;
      this.recompute();
    }
  }

  setSelectedBatteryVoltage(volts: number): void {
    if (!this.selectedId) return;
    const comp = this.components.find((c) => c.id === this.selectedId);
    if (comp && comp.type === 'battery' && Number.isFinite(volts) && volts > 0) {
      this.pushHistory();
      comp.voltage = Math.min(24, Math.max(1, volts));
      this.recompute();
    }
  }

  setSelectedResistance(ohms: number): void {
    if (!this.selectedId) return;
    const comp = this.components.find((c) => c.id === this.selectedId);
    if (comp && comp.type === 'resistor' && Number.isFinite(ohms) && ohms >= 10) {
      this.pushHistory();
      comp.resistance = Math.min(100000, Math.round(ohms));
      this.recompute();
    }
  }

  recompute(): void {
    const coreComponents = this.components.map(toCircuitComponent);
    const hasCap = this.hasCapacitor();
    this.simulation = solveCircuit(
      coreComponents,
      hasCap ? { dt: 1 / 60, capacitorVoltages: this.capacitorVoltages } : undefined,
    );

    if (this.activeLevel) {
      this.levelEval = this.activeLevel.evaluate(
        this.components,
        this.simulation,
        this.powerOn,
        this.lang,
      );
      if (this.levelEval.passed && !this.completedLevelIds.has(this.activeLevel.id)) {
        this.completedLevelIds.add(this.activeLevel.id);
        this.saveProgress();
      }
    } else {
      this.levelEval = null;
    }

    this.callbacks.onStateChange(this);
  }

  private stepTransient(dt: number): void {
    const coreComponents = this.components.map(toCircuitComponent);
    this.simulation = solveCircuit(coreComponents, {
      dt,
      capacitorVoltages: this.capacitorVoltages,
    });

    for (const comp of this.components) {
      if (comp.type === 'capacitor') {
        const res = this.simulation.components[comp.id];
        this.capacitorVoltages[comp.id] = res ? res.voltageDrop : 0;
      }
    }

    const activeCap = this.getActiveCapacitor();
    if (activeCap) {
      const vNow = this.capacitorVoltages[activeCap.id] ?? 0;
      this.scopeHistory.push(vNow);
      if (this.scopeHistory.length > 240) {
        this.scopeHistory.shift();
      }
      if (this.scopeCanvas) {
        const maxBat = Math.max(
          5,
          ...this.components
            .filter((c) => c.type === 'battery')
            .map((c) => c.voltage ?? 5),
        );
        renderOscilloscope(this.scopeCanvas, this.scopeHistory, maxBat);
      }
    }
  }

  resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (!rect) return;
    const dpr = window.devicePixelRatio || 1;
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private startLoop(): void {
    const frame = (nowMs: number): void => {
      const dt =
        this.lastFrameMs > 0
          ? Math.min(0.033, Math.max(0.004, (nowMs - this.lastFrameMs) / 1000))
          : 1 / 60;
      this.lastFrameMs = nowMs;

      if (this.powerOn && this.hasCapacitor()) {
        this.stepTransient(dt);
      }

      renderBoard(this.ctx, this.width, this.height, {
        components: this.components,
        simulation: this.simulation,
        selectedId: this.selectedId,
        hoveredId: this.hoveredId,
        ghost: this.buildGhostComponent(),
        hoverGrid: this.hoverGrid,
        wireStart: this.wireStart,
        powerOn: this.powerOn,
        showVoltages: this.showVoltages,
        timeSec: nowMs / 1000,
      });
      this.animFrameId = requestAnimationFrame(frame);
    };
    this.animFrameId = requestAnimationFrame(frame);
  }

  destroy(): void {
    cancelAnimationFrame(this.animFrameId);
  }

  private buildGhostComponent(): PlacedComponent | null {
    if (!this.hoverGrid) return null;
    if (this.activeTool === 'select' || this.activeTool === 'delete') {
      return null;
    }

    if (this.activeTool === 'wire') {
      if (!this.wireStart) return null;
      if (this.wireStart.x === this.hoverGrid.x && this.wireStart.y === this.hoverGrid.y) {
        return null;
      }
      return {
        id: 'ghost',
        type: 'wire',
        a: this.wireStart,
        b: this.hoverGrid,
      };
    }

    const b = getSecondPoint(this.hoverGrid, this.rotation, 2);
    return this.createComponentForTool(this.activeTool, 'ghost', this.hoverGrid, b);
  }

  private createComponentForTool(
    tool: ToolType,
    id: string,
    a: GridPoint,
    b: GridPoint,
  ): PlacedComponent | null {
    switch (tool) {
      case 'battery':
        return { id, type: 'battery', voltage: 5, a, b };
      case 'resistor-220':
        return { id, type: 'resistor', resistance: 220, a, b };
      case 'resistor-1k':
        return { id, type: 'resistor', resistance: 1000, a, b };
      case 'resistor-10k':
        return { id, type: 'resistor', resistance: 10000, a, b };
      case 'capacitor':
        return { id, type: 'capacitor', capacitance: 0.001, a, b };
      case 'led':
        return { id, type: 'led', forwardVoltage: 2.0, a, b };
      case 'switch':
        return { id, type: 'switch', closed: false, a, b };
      case 'wire':
        return { id, type: 'wire', a, b };
      default:
        return null;
    }
  }

  private bindEvents(): void {
    this.canvas.addEventListener('mousemove', (e) => {
      const { px, py } = this.getCanvasCoords(e);
      this.hoverGrid = pixelToGrid(px, py);
      const hit = this.hitTestComponent(px, py);
      this.hoveredId = hit ? hit.id : null;
      this.updateCursor();
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoverGrid = null;
      this.hoveredId = null;
    });

    this.canvas.addEventListener('click', (e) => {
      const { px, py } = this.getCanvasCoords(e);
      const gridPt = pixelToGrid(px, py);
      const hit = this.hitTestComponent(px, py);

      if (this.activeTool === 'select') {
        if (hit) {
          this.selectedId = hit.id;
          if (hit.type === 'switch') {
            this.pushHistory();
            hit.closed = !hit.closed;
            this.recompute();
            return;
          }
        } else {
          this.selectedId = null;
        }
        this.callbacks.onStateChange(this);
        return;
      }

      if (this.activeTool === 'delete') {
        if (hit) {
          this.pushHistory();
          this.components = this.components.filter((c) => c.id !== hit.id);
          if (this.selectedId === hit.id) this.selectedId = null;
          this.recompute();
        }
        return;
      }

      if (this.activeTool === 'wire') {
        if (!this.wireStart) {
          this.wireStart = gridPt;
        } else {
          if (this.wireStart.x !== gridPt.x || this.wireStart.y !== gridPt.y) {
            this.pushHistory();
            const wire: PlacedComponent = {
              id: `w-${++this.idCounter}`,
              type: 'wire',
              a: { ...this.wireStart },
              b: { ...gridPt },
            };
            this.components.push(wire);
            this.recompute();
          }
          this.wireStart = null;
        }
        this.callbacks.onStateChange(this);
        return;
      }

      // Placing a 2-terminal component
      const b = getSecondPoint(gridPt, this.rotation, 2);
      const newComp = this.createComponentForTool(
        this.activeTool,
        `${this.activeTool}-${++this.idCounter}`,
        gridPt,
        b,
      );
      if (newComp) {
        this.pushHistory();
        this.components.push(newComp);
        this.selectedId = newComp.id;
        this.recompute();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        this.undo();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        this.redo();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        this.rotate();
      } else if (e.key === 'Escape') {
        this.wireStart = null;
        this.setTool('select');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        this.deleteSelected();
      } else if (e.key === '1') {
        this.setTool('select');
      } else if (e.key === '2') {
        this.setTool('wire');
      } else if (e.key === '3') {
        this.setTool('battery');
      } else if (e.key === '4') {
        this.setTool('resistor-220');
      } else if (e.key === '5') {
        this.setTool('resistor-1k');
      } else if (e.key === '6') {
        this.setTool('resistor-10k');
      } else if (e.key === '7') {
        this.setTool('led');
      } else if (e.key === '8') {
        this.setTool('switch');
      } else if (e.key === '9') {
        this.setTool('delete');
      } else if (e.key === '0') {
        this.setTool('capacitor');
      }
    });

    const observer = new ResizeObserver(() => this.resize());
    if (this.canvas.parentElement) {
      observer.observe(this.canvas.parentElement);
    }
  }

  private updateCursor(): void {
    if (this.activeTool === 'delete') {
      this.canvas.style.cursor = this.hoveredId ? 'pointer' : 'not-allowed';
    } else if (this.activeTool === 'select') {
      this.canvas.style.cursor = this.hoveredId ? 'pointer' : 'default';
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  private getCanvasCoords(e: MouseEvent): { px: number; py: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      px: e.clientX - rect.left,
      py: e.clientY - rect.top,
    };
  }

  private hitTestComponent(px: number, py: number): PlacedComponent | null {
    const threshold = 14;
    let best: PlacedComponent | null = null;
    let bestDist = threshold;

    for (const comp of this.components) {
      const pA = gridToPixel(comp.a);
      const pB = gridToPixel(comp.b);
      const dist = distanceToSegment(px, py, pA.x, pA.y, pB.x, pB.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = comp;
      }
    }
    return best;
  }

  getMissionHtml(): string {
    if (!this.activeLevel || !this.levelEval) return '';

    const t = TRANSLATIONS[this.lang];
    const lvl = this.activeLevel;
    const copy = lvl.copy[this.lang];
    const ev = this.levelEval;
    const hasNext =
      PUZZLE_LEVELS.findIndex((l) => l.id === lvl.id) < PUZZLE_LEVELS.length - 1;

    const checksHtml = ev.checks
      .map(
        (chk) =>
          `<li class="${chk.ok ? 'check-ok' : 'check-pending'}"><span>${chk.ok ? '✓' : '○'}</span>${chk.label}</li>`,
      )
      .join('');

    return `
      <div class="mission-card ${ev.passed ? 'passed' : ''}">
        <div class="mission-header">
          <span class="mission-badge">${t.levelBadge(lvl.number, PUZZLE_LEVELS.length)}</span>
          <span class="mission-topic">${copy.topic}</span>
        </div>
        <h2 class="mission-title">${copy.title}</h2>
        <p class="mission-objective">${copy.objective}</p>
        <ul class="mission-checks">${checksHtml}</ul>
        <div class="mission-feedback ${ev.passed ? 'ok' : ''}">${ev.feedback}</div>
        ${this.showHint ? `<div class="mission-hint"><strong>${t.hintLabel}</strong> ${copy.hint}</div>` : ''}
        <div class="mission-actions">
          <button id="btn-level-hint" class="btn-secondary" type="button">${this.showHint ? t.hideHint : t.showHint}</button>
          <button id="btn-level-reset" class="btn-secondary" type="button">${t.resetBtn}</button>
          ${ev.passed && hasNext ? `<button id="btn-level-next" class="btn-primary" type="button">${t.nextLevelBtn}</button>` : ''}
        </div>
      </div>
    `;
  }

  getInspectorHtml(): string {
    const t = TRANSLATIONS[this.lang];
    const missionHtml = this.getMissionHtml();
    const burnedLeds = Object.values(this.simulation.components).filter(
      (c) => c.type === 'led' && c.ledStatus === 'BURNED',
    );
    const litLeds = Object.values(this.simulation.components).filter(
      (c) => c.type === 'led' && c.ledStatus === 'LIT',
    );

    let statusBanner = '';
    if (!this.powerOn) {
      statusBanner = `<div class="status-box muted">${t.statusPowerOff}</div>`;
    } else if (!this.simulation.converged) {
      statusBanner = `<div class="status-box danger">${t.statusShortCircuit}</div>`;
    } else if (burnedLeds.length > 0) {
      statusBanner = `<div class="status-box danger">${t.statusOvercurrent}</div>`;
    } else if (litLeds.length > 0) {
      statusBanner = `<div class="status-box success">${t.statusHealthy(litLeds.length)}</div>`;
    } else {
      statusBanner = `<div class="status-box info">${t.statusIdle}</div>`;
    }

    const selected = this.components.find((c) => c.id === this.selectedId);
    if (!selected) {
      const presetDesc = this.activePresetId
        ? t.presetDescriptions[this.activePresetId] ?? ''
        : t.sandboxCleared;
      const noteHtml = this.activeLevel
        ? ''
        : `<p><strong>${t.sandboxNote}</strong> ${presetDesc}</p>`;
      return `
        ${missionHtml}
        ${statusBanner}
        <div class="inspector-empty">
          ${noteHtml}
          <p class="hint">${t.inspectorHint}</p>
        </div>
      `;
    }

    const res = this.powerOn ? this.simulation.components[selected.id] : undefined;
    const vDrop = res ? `${res.voltageDrop.toFixed(2)} V` : '0.00 V';
    const curr = res ? formatCurrent(res.current) : '0.00 mA';
    const power = res ? `${(res.power * 1000).toFixed(1)} mW` : '0.0 mW';

    let spec = '';
    if (selected.type === 'battery') spec = `${selected.voltage ?? 5} V DC`;
    if (selected.type === 'resistor') spec = formatResistance(selected.resistance ?? 220);
    if (selected.type === 'capacitor') spec = formatCapacitance(selected.capacitance ?? 0.001);
    if (selected.type === 'led') spec = `Vf = ${selected.forwardVoltage ?? 2.0} V · ${res?.ledStatus ?? 'OFF'}`;
    if (selected.type === 'switch') spec = selected.closed ? t.switchClosed : t.switchOpen;
    if (selected.type === 'wire') spec = t.idealWire;

    let editorHtml = '';
    if (selected.type === 'battery') {
      const currentV = selected.voltage ?? 5;
      const voltageChoices = [3, 5, 9, 12];
      editorHtml = `
        <div class="param-editor">
          <div class="param-label">${t.voltageSetting}</div>
          <div class="param-pills">
            ${voltageChoices
              .map(
                (v) =>
                  `<button type="button" class="pill-btn ${currentV === v ? 'active' : ''}" data-set-voltage="${v}">${v}V</button>`,
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (selected.type === 'resistor') {
      const currentR = selected.resistance ?? 220;
      const rChoices = [100, 220, 470, 1000, 4700, 10000];
      editorHtml = `
        <div class="param-editor">
          <div class="param-label">${t.resistanceSetting}</div>
          <div class="param-pills">
            ${rChoices
              .map(
                (r) =>
                  `<button type="button" class="pill-btn ${currentR === r ? 'active' : ''}" data-set-resistance="${r}">${formatResistance(r)}</button>`,
              )
              .join('')}
          </div>
          <div class="param-input-row">
            <input id="input-resistance" type="number" min="10" max="100000" step="10" value="${currentR}" />
            <button id="btn-apply-resistance" type="button" class="btn-secondary">Ω</button>
          </div>
        </div>
      `;
    } else if (selected.type === 'capacitor') {
      const currentC = selected.capacitance ?? 0.001;
      const cChoices = [0.0001, 0.00047, 0.001, 0.0022];
      editorHtml = `
        <div class="param-editor">
          <div class="param-label">${t.capacitanceSetting}</div>
          <div class="param-pills">
            ${cChoices
              .map(
                (c) =>
                  `<button type="button" class="pill-btn ${Math.abs(currentC - c) < 1e-6 ? 'active' : ''}" data-set-capacitance="${c}">${formatCapacitance(c)}</button>`,
              )
              .join('')}
          </div>
        </div>
      `;
    }

    const canFlip = selected.type === 'battery' || selected.type === 'led';

    return `
      ${missionHtml}
      ${statusBanner}
      <div class="telemetry-card">
        <div class="telemetry-title">${selected.type.toUpperCase()} <span>#${selected.id}</span></div>
        <div class="telemetry-spec">${spec}</div>
        <dl class="telemetry-grid">
          <dt>${t.voltageDrop}</dt><dd>${vDrop}</dd>
          <dt>${t.current}</dt><dd>${curr}</dd>
          <dt>${t.power}</dt><dd>${power}</dd>
        </dl>
        ${editorHtml}
        <div class="telemetry-actions">
          ${selected.type === 'switch' ? `<button id="btn-toggle-sw" class="btn-secondary" type="button">${t.toggleSwitch}</button>` : ''}
          ${canFlip ? `<button id="btn-flip-sel" class="btn-secondary" type="button">${t.flipPolarity}</button>` : ''}
          <button id="btn-delete-sel" class="btn-danger" type="button">${t.deleteBtn}</button>
        </div>
      </div>
    `;
  }
}

function distanceToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
