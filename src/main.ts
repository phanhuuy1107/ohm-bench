import './style.css';
import { PUZZLE_LEVELS } from './game/levels';
import { ToolType } from './ui/boardTypes';
import { Lang, TRANSLATIONS, Translations } from './ui/i18n';
import { CircuitWorkbench } from './ui/workbench';

const canvas = document.getElementById('circuit-canvas') as HTMLCanvasElement;
const powerBtn = document.getElementById('btn-power') as HTMLButtonElement;
const voltagesChk = document.getElementById('chk-voltages') as HTMLInputElement;
const clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;
const rotateBtn = document.getElementById('btn-rotate') as HTMLButtonElement;
const undoBtn = document.getElementById('btn-undo') as HTMLButtonElement;
const redoBtn = document.getElementById('btn-redo') as HTMLButtonElement;
const rotLabel = document.getElementById('rot-label') as HTMLElement;
const activeToolPill = document.getElementById('active-tool-pill') as HTMLElement;
const inspectorEl = document.getElementById('inspector-content') as HTMLElement;
const scopePanel = document.getElementById('scope-panel') as HTMLElement;
const scopeCanvas = document.getElementById('scope-canvas') as HTMLCanvasElement;
const dischargeBtn = document.getElementById('btn-discharge') as HTMLButtonElement;
const levelsMenuPanel = document.getElementById('levels-menu-panel') as HTMLElement;
const shortcutsList = document.getElementById('shortcuts-list') as HTMLElement;

const welcomeOverlay = document.getElementById('welcome-overlay') as HTMLElement;
const guideBtn = document.getElementById('btn-guide') as HTMLButtonElement;
const welcomeLevel1Btn = document.getElementById('btn-welcome-level1') as HTMLButtonElement;
const welcomeSandboxBtn = document.getElementById('btn-welcome-sandbox') as HTMLButtonElement;
const legendNodesEl = document.getElementById('legend-nodes') as HTMLElement;
const legendControlsEl = document.getElementById('legend-controls') as HTMLElement;
const legendPhysicsEl = document.getElementById('legend-physics') as HTMLElement;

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
const langButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-lang]'),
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

document.addEventListener('click', () => closeAllMenus());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllMenus();
    welcomeOverlay.classList.add('hidden');
  }
});

const applyStaticTranslations = (lang: Lang): void => {
  const t = TRANSLATIONS[lang];
  document.documentElement.lang = lang;

  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset.i18n as keyof Translations | undefined;
    if (key && typeof t[key] === 'string') {
      el.textContent = t[key] as string;
    }
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-tool-label]')) {
    const tool = el.dataset.toolLabel as ToolType | undefined;
    if (tool) {
      el.textContent = t.toolLabels[tool];
    }
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-preset-label]')) {
    const id = el.dataset.presetLabel;
    if (id && t.presetNames[id]) {
      el.textContent = t.presetNames[id];
    }
  }

  legendNodesEl.innerHTML = t.legendNodes;
  legendControlsEl.innerHTML = t.legendControls;
  legendPhysicsEl.innerHTML = t.legendPhysics;

  shortcutsList.innerHTML = `
    <li>${t.shortcutLine1}</li>
    <li>${t.shortcutLine2}</li>
    <li>${t.shortcutLine3}</li>
    <li>${t.shortcutLine4}</li>
  `;

  for (const btn of langButtons) {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  }
};

const renderLevelsMenu = (wb: CircuitWorkbench): void => {
  const t = TRANSLATIONS[wb.lang];
  const itemsHtml = PUZZLE_LEVELS.map((lvl) => {
    const isActive = wb.activeLevel?.id === lvl.id;
    const isDone = wb.completedLevelIds.has(lvl.id);
    const title = lvl.copy[wb.lang].title;
    return `
      <button class="menu-item ${isActive ? 'active' : ''}" type="button" data-level="${lvl.id}">
        <span>${lvl.number}. ${title}</span>
        ${isDone ? '<span class="level-done-mark">✓</span>' : ''}
      </button>
    `;
  }).join('');

  levelsMenuPanel.innerHTML = `
    <div class="menu-group-label">${t.guidedPuzzles} (${wb.completedLevelIds.size}/${PUZZLE_LEVELS.length})</div>
    ${itemsHtml}
    <div class="menu-divider"></div>
    <button class="menu-item ${wb.activeLevel === null ? 'active' : ''}" type="button" data-sandbox="true">
      <span>${t.freeSandbox}</span>
    </button>
  `;

  for (const btn of levelsMenuPanel.querySelectorAll<HTMLButtonElement>('[data-level]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.level;
      if (id) {
        welcomeOverlay.classList.add('hidden');
        wb.loadLevel(id);
        closeAllMenus();
      }
    });
  }

  const sandboxBtn = levelsMenuPanel.querySelector<HTMLButtonElement>('[data-sandbox]');
  sandboxBtn?.addEventListener('click', () => {
    welcomeOverlay.classList.add('hidden');
    wb.clearBoard();
    closeAllMenus();
  });
};

const syncUi = (wb: CircuitWorkbench): void => {
  const t = TRANSLATIONS[wb.lang];
  applyStaticTranslations(wb.lang);

  for (const btn of toolButtons) {
    btn.classList.toggle('active', btn.dataset.tool === wb.activeTool);
  }
  rotLabel.textContent = `${wb.rotation * 90}°`;
  activeToolPill.textContent = `${t.modePrefix}: ${t.toolLabels[wb.activeTool]}`;
  powerBtn.textContent = wb.powerOn ? t.powerOn : t.powerOff;
  powerBtn.classList.toggle('on', wb.powerOn);
  undoBtn.disabled = !wb.canUndo();
  redoBtn.disabled = !wb.canRedo();
  undoBtn.title = t.undoTitle;
  redoBtn.title = t.redoTitle;

  renderLevelsMenu(wb);
  inspectorEl.innerHTML = wb.getInspectorHtml();

  const showScope = wb.hasCapacitor();
  scopePanel.classList.toggle('hidden', !showScope);
  wb.setScopeCanvas(showScope ? scopeCanvas : null);

  document.getElementById('btn-delete-sel')?.addEventListener('click', () =>
    wb.deleteSelected(),
  );
  document.getElementById('btn-toggle-sw')?.addEventListener('click', () =>
    wb.toggleSelectedSwitch(),
  );
  document.getElementById('btn-flip-sel')?.addEventListener('click', () =>
    wb.flipSelectedPolarity(),
  );
  for (const btn of inspectorEl.querySelectorAll<HTMLButtonElement>('[data-set-voltage]')) {
    btn.addEventListener('click', () => {
      const v = Number(btn.dataset.setVoltage);
      if (Number.isFinite(v)) wb.setSelectedBatteryVoltage(v);
    });
  }
  for (const btn of inspectorEl.querySelectorAll<HTMLButtonElement>('[data-set-resistance]')) {
    btn.addEventListener('click', () => {
      const r = Number(btn.dataset.setResistance);
      if (Number.isFinite(r)) wb.setSelectedResistance(r);
    });
  }
  for (const btn of inspectorEl.querySelectorAll<HTMLButtonElement>('[data-set-capacitance]')) {
    btn.addEventListener('click', () => {
      const c = Number(btn.dataset.setCapacitance);
      if (Number.isFinite(c)) wb.setSelectedCapacitance(c);
    });
  }
  const rInput = document.getElementById('input-resistance') as HTMLInputElement | null;
  const applyResistance = (): void => {
    if (!rInput) return;
    const val = Number(rInput.value);
    if (Number.isFinite(val) && val >= 10) {
      wb.setSelectedResistance(val);
    }
  };
  document.getElementById('btn-apply-resistance')?.addEventListener('click', applyResistance);
  rInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applyResistance();
  });
  document.getElementById('btn-level-hint')?.addEventListener('click', () =>
    wb.toggleHint(),
  );
  document.getElementById('btn-level-reset')?.addEventListener('click', () =>
    wb.resetLevel(),
  );
  document.getElementById('btn-level-next')?.addEventListener('click', () =>
    wb.nextLevel(),
  );
};

const workbench = new CircuitWorkbench(canvas, { onStateChange: syncUi });
syncUi(workbench);

// Welcome overlay actions
welcomeLevel1Btn.addEventListener('click', () => {
  welcomeOverlay.classList.add('hidden');
  workbench.loadLevel(PUZZLE_LEVELS[0].id);
});

welcomeSandboxBtn.addEventListener('click', () => {
  welcomeOverlay.classList.add('hidden');
  workbench.loadPreset('safe-led');
});

guideBtn.addEventListener('click', () => {
  closeAllMenus();
  welcomeOverlay.classList.toggle('hidden');
});

for (const btn of langButtons) {
  btn.addEventListener('click', () => {
    const nextLang = btn.dataset.lang as Lang | undefined;
    if (nextLang) {
      workbench.setLang(nextLang);
    }
  });
}

for (const btn of toolButtons) {
  btn.addEventListener('click', () => {
    const tool = btn.dataset.tool as ToolType | undefined;
    if (tool) {
      welcomeOverlay.classList.add('hidden');
      workbench.setTool(tool);
      closeAllMenus();
    }
  });
}

for (const btn of presetButtons) {
  btn.addEventListener('click', () => {
    const presetId = btn.dataset.preset;
    if (presetId) {
      welcomeOverlay.classList.add('hidden');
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
  welcomeOverlay.classList.add('hidden');
  workbench.clearBoard();
  closeAllMenus();
});
rotateBtn.addEventListener('click', () => workbench.rotate());
undoBtn.addEventListener('click', () => workbench.undo());
redoBtn.addEventListener('click', () => workbench.redo());
dischargeBtn.addEventListener('click', () => workbench.dischargeCapacitors());
