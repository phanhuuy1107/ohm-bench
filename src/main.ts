import './style.css';
import { PUZZLE_LEVELS } from './game/levels';
import { ToolType } from './ui/boardTypes';
import { CircuitWorkbench } from './ui/workbench';

const TOOL_LABELS: Record<ToolType, string> = {
  select: 'Select',
  wire: 'Wire',
  battery: 'Battery 5V',
  'resistor-220': 'Resistor 220Ω',
  'resistor-1k': 'Resistor 1kΩ',
  'resistor-10k': 'Resistor 10kΩ',
  led: 'LED (2.0V)',
  switch: 'Switch',
  delete: 'Delete',
};

const canvas = document.getElementById('circuit-canvas') as HTMLCanvasElement;
const powerBtn = document.getElementById('btn-power') as HTMLButtonElement;
const voltagesChk = document.getElementById('chk-voltages') as HTMLInputElement;
const clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;
const rotateBtn = document.getElementById('btn-rotate') as HTMLButtonElement;
const rotLabel = document.getElementById('rot-label') as HTMLElement;
const activeToolPill = document.getElementById('active-tool-pill') as HTMLElement;
const inspectorEl = document.getElementById('inspector-content') as HTMLElement;
const levelsMenuPanel = document.getElementById('levels-menu-panel') as HTMLElement;

const toolButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-tool]'),
);
const presetButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-preset]'),
);
const dropdowns = Array.from(
  document.querySelectorAll<HTMLElement>('.menu-dropdown'),
);
const submenuItems = Array.from(
  document.querySelectorAll<HTMLElement>('.submenu-item'),
);

const closeAllMenus = (): void => {
  for (const dd of dropdowns) {
    dd.classList.remove('open');
    dd.querySelector('.menu-trigger')?.setAttribute('aria-expanded', 'false');
  }
  for (const sub of submenuItems) {
    sub.classList.remove('sub-open');
  }
};

// Toggle top-level dropdown menus on click
for (const dd of dropdowns) {
  const trigger = dd.querySelector<HTMLButtonElement>('.menu-trigger');
  trigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasOpen = dd.classList.contains('open');
    closeAllMenus();
    if (!wasOpen) {
      dd.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
}

// Support clicking submenu headers (in addition to hover)
for (const sub of submenuItems) {
  const btn = sub.querySelector<HTMLButtonElement>('.has-sub');
  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasOpen = sub.classList.contains('sub-open');
    for (const other of submenuItems) {
      other.classList.remove('sub-open');
    }
    if (!wasOpen) {
      sub.classList.add('sub-open');
    }
  });
}

// Close dropdowns when clicking outside or pressing Escape
document.addEventListener('click', () => closeAllMenus());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllMenus();
});

const renderLevelsMenu = (): void => {
  const itemsHtml = PUZZLE_LEVELS.map((lvl) => {
    const isActive = workbench.activeLevel?.id === lvl.id;
    const isDone = workbench.completedLevelIds.has(lvl.id);
    return `
      <button class="menu-item ${isActive ? 'active' : ''}" type="button" data-level="${lvl.id}">
        <span>${lvl.number}. ${lvl.title}</span>
        ${isDone ? '<span class="level-done-mark">✓</span>' : ''}
      </button>
    `;
  }).join('');

  levelsMenuPanel.innerHTML = `
    <div class="menu-group-label">Guided Puzzles (${workbench.completedLevelIds.size}/${PUZZLE_LEVELS.length})</div>
    ${itemsHtml}
    <div class="menu-divider"></div>
    <button class="menu-item ${workbench.activeLevel === null ? 'active' : ''}" type="button" data-sandbox="true">
      <span>Free Sandbox Mode</span>
    </button>
  `;

  for (const btn of levelsMenuPanel.querySelectorAll<HTMLButtonElement>('[data-level]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.level;
      if (id) {
        workbench.loadLevel(id);
        closeAllMenus();
      }
    });
  }

  const sandboxBtn = levelsMenuPanel.querySelector<HTMLButtonElement>('[data-sandbox]');
  sandboxBtn?.addEventListener('click', () => {
    workbench.clearBoard();
    closeAllMenus();
  });
};

const syncUi = (): void => {
  for (const btn of toolButtons) {
    btn.classList.toggle('active', btn.dataset.tool === workbench.activeTool);
  }
  rotLabel.textContent = `${workbench.rotation * 90}°`;
  activeToolPill.textContent = `Mode: ${TOOL_LABELS[workbench.activeTool]}`;
  powerBtn.textContent = workbench.powerOn ? 'Power: ON' : 'Power: OFF';
  powerBtn.classList.toggle('on', workbench.powerOn);

  renderLevelsMenu();
  inspectorEl.innerHTML = workbench.getInspectorHtml();

  document.getElementById('btn-delete-sel')?.addEventListener('click', () =>
    workbench.deleteSelected(),
  );
  document.getElementById('btn-toggle-sw')?.addEventListener('click', () =>
    workbench.toggleSelectedSwitch(),
  );
  document.getElementById('btn-level-hint')?.addEventListener('click', () =>
    workbench.toggleHint(),
  );
  document.getElementById('btn-level-reset')?.addEventListener('click', () =>
    workbench.resetLevel(),
  );
  document.getElementById('btn-level-next')?.addEventListener('click', () =>
    workbench.nextLevel(),
  );
};

const workbench = new CircuitWorkbench(canvas, { onStateChange: syncUi });
syncUi();

for (const btn of toolButtons) {
  btn.addEventListener('click', () => {
    const tool = btn.dataset.tool as ToolType | undefined;
    if (tool) {
      workbench.setTool(tool);
      closeAllMenus();
    }
  });
}

for (const btn of presetButtons) {
  btn.addEventListener('click', () => {
    const presetId = btn.dataset.preset;
    if (presetId) {
      workbench.loadPreset(presetId);
      closeAllMenus();
    }
  });
}

powerBtn.addEventListener('click', () => workbench.togglePower());
voltagesChk.addEventListener('change', () =>
  workbench.setShowVoltages(voltagesChk.checked),
);
clearBtn.addEventListener('click', () => {
  workbench.clearBoard();
  closeAllMenus();
});
rotateBtn.addEventListener('click', () => workbench.rotate());
