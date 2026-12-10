import './style.css';
import { ToolType } from './ui/boardTypes';
import { PRESETS } from './ui/presets';
import { CircuitWorkbench } from './ui/workbench';

const canvas = document.getElementById('circuit-canvas') as HTMLCanvasElement;
const presetSelect = document.getElementById('preset-select') as HTMLSelectElement;
const powerBtn = document.getElementById('btn-power') as HTMLButtonElement;
const voltagesChk = document.getElementById('chk-voltages') as HTMLInputElement;
const clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;
const rotateBtn = document.getElementById('btn-rotate') as HTMLButtonElement;
const rotLabel = document.getElementById('rot-label') as HTMLElement;
const inspectorEl = document.getElementById('inspector-content') as HTMLElement;
const toolButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-tool]'),
);

// Populate preset dropdown
for (const preset of PRESETS) {
  const opt = document.createElement('option');
  opt.value = preset.id;
  opt.textContent = preset.name;
  presetSelect.appendChild(opt);
}

const syncUi = (): void => {
  for (const btn of toolButtons) {
    btn.classList.toggle('active', btn.dataset.tool === workbench.activeTool);
  }
  rotLabel.textContent = `${workbench.rotation * 90}°`;
  powerBtn.textContent = workbench.powerOn ? 'Power: ON' : 'Power: OFF';
  powerBtn.classList.toggle('on', workbench.powerOn);

  inspectorEl.innerHTML = workbench.getInspectorHtml();

  const delBtn = document.getElementById('btn-delete-sel');
  if (delBtn) {
    delBtn.addEventListener('click', () => workbench.deleteSelected());
  }
  const swBtn = document.getElementById('btn-toggle-sw');
  if (swBtn) {
    swBtn.addEventListener('click', () => workbench.toggleSelectedSwitch());
  }
};

const workbench = new CircuitWorkbench(canvas, { onStateChange: syncUi });
syncUi();

presetSelect.addEventListener('change', () => {
  workbench.loadPreset(presetSelect.value);
});

powerBtn.addEventListener('click', () => workbench.togglePower());
voltagesChk.addEventListener('change', () =>
  workbench.setShowVoltages(voltagesChk.checked),
);
clearBtn.addEventListener('click', () => workbench.clearBoard());
rotateBtn.addEventListener('click', () => workbench.rotate());

for (const btn of toolButtons) {
  btn.addEventListener('click', () => {
    const tool = btn.dataset.tool as ToolType | undefined;
    if (tool) workbench.setTool(tool);
  });
}
