import { ToolType } from './boardTypes';

export type Lang = 'vi' | 'en';

export interface Translations {
  // Topbar menus
  menuLevels: string;
  menuComponents: string;
  menuCircuits: string;
  subPower: string;
  subPassive: string;
  subSemi: string;
  subControl: string;
  groupBasic: string;
  groupNetwork: string;
  clearBoard: string;
  guidedPuzzles: string;
  freeSandbox: string;
  // Quick tools
  toolLabels: Record<ToolType, string>;
  rotate: string;
  modePrefix: string;
  voltages: string;
  powerOn: string;
  powerOff: string;
  guideBtn: string;
  // Presets
  presetNames: Record<string, string>;
  presetDescriptions: Record<string, string>;
  sandboxNote: string;
  sandboxCleared: string;
  // Inspector & Telemetry
  telemetryHeader: string;
  shortcutsHeader: string;
  shortcutLine1: string;
  shortcutLine2: string;
  shortcutLine3: string;
  shortcutLine4: string;
  statusPowerOff: string;
  statusShortCircuit: string;
  statusOvercurrent: string;
  statusHealthy: (litCount: number) => string;
  statusIdle: string;
  inspectorHint: string;
  voltageDrop: string;
  current: string;
  power: string;
  toggleSwitch: string;
  flipPolarity: string;
  deleteBtn: string;
  voltageSetting: string;
  resistanceSetting: string;
  capacitanceSetting: string;
  dischargeBtn: string;
  scopeTitle: string;
  undoTitle: string;
  redoTitle: string;
  idealWire: string;
  switchClosed: string;
  switchOpen: string;
  // Mission card
  levelBadge: (num: number, total: number) => string;
  showHint: string;
  hideHint: string;
  hintLabel: string;
  resetBtn: string;
  nextLevelBtn: string;
  // Welcome overlay
  welcomeSubtitle: string;
  welcomeDesc: string;
  legendTitle: string;
  legendNodes: string;
  legendControls: string;
  legendPhysics: string;
  startLevel1: string;
  openSandbox: string;
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  vi: {
    menuLevels: 'Màn chơi',
    menuComponents: 'Linh kiện',
    menuCircuits: 'Mạch mẫu',
    subPower: 'Nguồn điện',
    subPassive: 'Thụ động (Điện trở)',
    subSemi: 'Bán dẫn',
    subControl: 'Điều khiển & Dây dẫn',
    groupBasic: 'Bài học cơ bản',
    groupNetwork: 'Phân tích mạch',
    clearBoard: 'Xóa trắng bảng mạch',
    guidedPuzzles: 'Màn chơi hướng dẫn',
    freeSandbox: 'Chế độ Tự do (Sandbox)',
    toolLabels: {
      select: 'Chọn',
      wire: 'Dây dẫn',
      battery: 'Nguồn 5V',
      'resistor-220': 'Điện trở 220Ω',
      'resistor-1k': 'Điện trở 1kΩ',
      'resistor-10k': 'Điện trở 10kΩ',
      capacitor: 'Tụ điện 1000µF',
      led: 'Đèn LED (2.0V)',
      switch: 'Công tắc',
      delete: 'Xóa',
    },
    rotate: 'Xoay',
    modePrefix: 'Chế độ',
    voltages: 'Điện áp',
    powerOn: 'Nguồn: BẬT',
    powerOff: 'Nguồn: TẮT',
    guideBtn: 'Hướng dẫn',
    presetNames: {
      'safe-led': 'LED an toàn (220Ω)',
      'burn-led': 'LED quá dòng (Cháy!)',
      'voltage-divider': 'Cầu phân áp (2.5V)',
      'parallel-leds': 'Hai LED song song',
      'rc-charging': 'Mạch nạp tụ RC (τ = 1.0s)',
    },
    presetDescriptions: {
      'safe-led':
        'Nguồn 5V + Công tắc + Điện trở 220Ω + LED (~13.6 mA an toàn). Bấm vào công tắc để đóng/ngắt.',
      'burn-led':
        'Không có điện trở hạn dòng! Hãy bấm đóng công tắc để thấy vì sao nguồn 5V làm cháy đèn LED.',
      'voltage-divider':
        'Hai điện trở 1kΩ mắc nối tiếp chia đều nguồn 5V thành đúng 2.50V tại điểm giữa.',
      'parallel-leds':
        'Hai nhánh (220Ω + LED) mắc song song độc lập, mỗi nhánh nhận dòng ~13.6 mA.',
      'rc-charging':
        'Nguồn 5V + Công tắc + 1kΩ + Tụ 1000µF (τ = R·C = 1.0s). Quan sát đường cong nạp áp Vc(t) trên đồ thị sóng bên phải!',
    },
    sandboxNote: 'Ghi chú:',
    sandboxCleared:
      'Bảng mạch trống (Chế độ Tự do). Chọn linh kiện trong menu "Linh kiện ▾" và nối bằng Dây dẫn.',
    telemetryHeader: 'Đo kiểm & Chẩn đoán',
    shortcutsHeader: 'Phím tắt nhanh',
    shortcutLine1: '<kbd>1</kbd> Chọn / Công tắc &nbsp;<kbd>2</kbd> Dây dẫn',
    shortcutLine2: '<kbd>3</kbd> Nguồn 5V &nbsp;<kbd>4</kbd>–<kbd>6</kbd> Điện trở',
    shortcutLine3: '<kbd>7</kbd> LED &nbsp;<kbd>8</kbd> Công tắc &nbsp;<kbd>9</kbd> Xóa',
    shortcutLine4: '<kbd>R</kbd> Xoay 90&deg; &nbsp;<kbd>Esc</kbd> Hủy lệnh',
    statusPowerOff: 'Nguồn đang TẮT. Bấm <strong>Nguồn: BẬT</strong> để chạy mô phỏng.',
    statusShortCircuit: '<strong>Ngắn mạch!</strong> Kiểm tra lại vòng nối trực tiếp hai cực nguồn.',
    statusOvercurrent:
      '<strong>LED quá dòng (&gt;30 mA)!</strong><br/>LED gần như không có điện trở nội khi dẫn. Hãy mắc nối tiếp điện trở hạn dòng (vd. 220Ω):<br/><code>R = (5V - 2V) / 0.015A ≈ 200Ω</code>',
    statusHealthy: (n) =>
      `<strong>Mạch hoạt động tốt!</strong> ${n} đèn LED đang sáng trong dải dòng an toàn (2–30 mA).`,
    statusIdle:
      'Mạch đã giải hợp lệ. Đóng công tắc hoặc nối kín vòng mạch để dòng điện chạy qua.',
    inspectorHint:
      'Ở chế độ <strong>Chọn</strong>, bấm vào linh kiện bất kỳ để xem Điện áp, Dòng điện &amp; Công suất, hoặc bấm vào <strong>Công tắc</strong> để bật/tắt.',
    voltageDrop: 'Sụt áp (V)',
    current: 'Dòng điện (I)',
    power: 'Công suất (P)',
    toggleSwitch: 'Đóng / Ngắt',
    flipPolarity: 'Đảo cực (+/-)',
    deleteBtn: 'Xóa',
    voltageSetting: 'Chọn điện áp nguồn:',
    resistanceSetting: 'Giá trị điện trở (Ω):',
    capacitanceSetting: 'Điện dung tụ (µF):',
    dischargeBtn: 'Xả tụ (0V)',
    scopeTitle: 'Đồ thị điện áp tụ Vc(t)',
    undoTitle: 'Hoàn tác (Ctrl+Z)',
    redoTitle: 'Làm lại (Ctrl+Y)',
    idealWire: 'Dây dẫn lý tưởng (0.1 mΩ)',
    switchClosed: 'ĐÓNG (BẬT)',
    switchOpen: 'NGẮT (TẮT)',
    levelBadge: (num, total) => `Màn ${num} / ${total}`,
    showHint: 'Gợi ý',
    hideHint: 'Ẩn gợi ý',
    hintLabel: 'Gợi ý:',
    resetBtn: 'Làm lại',
    nextLevelBtn: 'Màn tiếp theo →',
    welcomeSubtitle: 'Bàn thí nghiệm mô phỏng mạch điện tử DC tương tác',
    welcomeDesc:
      'Học bản chất Định luật Ohm, Kirchhoff, hạn dòng LED và cầu phân áp thông qua 5 bài thực hành nhỏ hoặc tự lắp mạch tự do.',
    legendTitle: 'Chú thích nhanh trước khi bắt đầu',
    legendNodes:
      '<strong>Màu nút điện áp:</strong> <span class="dot-gnd">●</span> <code>0V</code> (GND) · <span class="dot-mid">●</span> <code>~2.5V</code> (Trung gian) · <span class="dot-vcc">●</span> <code>5V</code> (Nguồn dương).',
    legendControls:
      '<strong>Cách lắp mạch:</strong> Mở menu <code>Linh kiện ▾</code> để lấy linh kiện, bấm <code>R</code> để xoay 90°, dùng <code>Dây dẫn</code> nối 2 điểm lưới, bấm <code>Chọn</code> để bật/tắt công tắc.',
    legendPhysics:
      '<strong>Mô phỏng vật lý thật (MNA):</strong> Đèn LED sáng đẹp ở <code>2–30 mA</code> và sẽ <strong>cháy (BURNED)</strong> nếu không có điện trở hạn dòng.',
    startLevel1: 'Bắt đầu Màn 1',
    openSandbox: 'Mở chế độ Tự do',
  },

  en: {
    menuLevels: 'Levels',
    menuComponents: 'Components',
    menuCircuits: 'Circuits',
    subPower: 'Power Sources',
    subPassive: 'Passive (Resistors)',
    subSemi: 'Semiconductors',
    subControl: 'Control & Wiring',
    groupBasic: 'Basic Lessons',
    groupNetwork: 'Network Analysis',
    clearBoard: 'Clear Workbench',
    guidedPuzzles: 'Guided Puzzles',
    freeSandbox: 'Free Sandbox Mode',
    toolLabels: {
      select: 'Select',
      wire: 'Wire',
      battery: 'Battery 5V',
      'resistor-220': 'Resistor 220Ω',
      'resistor-1k': 'Resistor 1kΩ',
      'resistor-10k': 'Resistor 10kΩ',
      capacitor: 'Capacitor 1000µF',
      led: 'LED (2.0V)',
      switch: 'Switch',
      delete: 'Delete',
    },
    rotate: 'Rotate',
    modePrefix: 'Mode',
    voltages: 'Voltages',
    powerOn: 'Power: ON',
    powerOff: 'Power: OFF',
    guideBtn: 'Guide',
    presetNames: {
      'safe-led': 'Safe LED (220Ω)',
      'burn-led': 'LED Overcurrent (Burn)',
      'voltage-divider': 'Voltage Divider (2.5V)',
      'parallel-leds': 'Parallel LEDs',
      'rc-charging': 'RC Charging (τ = 1.0s)',
    },
    presetDescriptions: {
      'safe-led':
        '5V battery + Switch + 220Ω resistor + LED (~13.6 mA safe current). Click the switch to toggle.',
      'burn-led':
        'No resistor! Close the switch to see why a 5V source burns an unprotected LED.',
      'voltage-divider':
        'Two 1kΩ resistors divide 5V evenly into 2.50V at the midpoint.',
      'parallel-leds':
        'Two independent 220Ω + LED branches in parallel, each receiving ~13.6 mA.',
      'rc-charging':
        '5V + Switch + 1kΩ Resistor + 1000µF Capacitor (τ = R·C = 1.0s). Watch Vc(t) rise exponentially on the Mini Oscilloscope!',
    },
    sandboxNote: 'Note:',
    sandboxCleared:
      'Blank workbench (Sandbox Mode). Pick components from "Components ▾" and connect them with Wires.',
    telemetryHeader: 'Telemetry & Diagnostics',
    shortcutsHeader: 'Keyboard Shortcuts',
    shortcutLine1: '<kbd>1</kbd> Select / Toggle &nbsp;<kbd>2</kbd> Wire',
    shortcutLine2: '<kbd>3</kbd> Battery &nbsp;<kbd>4</kbd>–<kbd>6</kbd> Resistors',
    shortcutLine3: '<kbd>7</kbd> LED &nbsp;<kbd>8</kbd> Switch &nbsp;<kbd>9</kbd> Delete',
    shortcutLine4: '<kbd>R</kbd> Rotate 90&deg; &nbsp;<kbd>Esc</kbd> Cancel',
    statusPowerOff: 'Power is OFF. Click <strong>Power: ON</strong> to simulate.',
    statusShortCircuit: '<strong>Short Circuit!</strong> Check for a direct loop across the power source.',
    statusOvercurrent:
      '<strong>LED Overcurrent (&gt;30 mA)!</strong><br/>An LED has almost no internal resistance once conducting. Add a series resistor (e.g. 220Ω):<br/><code>R = (5V - 2V) / 0.015A ≈ 200Ω</code>',
    statusHealthy: (n) =>
      `<strong>Circuit Healthy!</strong> ${n} LED(s) operating in safe current range (2–30 mA).`,
    statusIdle:
      'Circuit solved cleanly. Close a switch or complete a loop to drive current.',
    inspectorHint:
      'Click any component in <strong>Select</strong> mode to inspect live Voltage, Current &amp; Power, or click a <strong>Switch</strong> to toggle it.',
    voltageDrop: 'Voltage Drop',
    current: 'Current (I)',
    power: 'Power (P)',
    toggleSwitch: 'Toggle Switch',
    flipPolarity: 'Flip (+/-)',
    deleteBtn: 'Delete',
    voltageSetting: 'Battery Voltage:',
    resistanceSetting: 'Resistance (Ω):',
    capacitanceSetting: 'Capacitance (µF):',
    dischargeBtn: 'Discharge (0V)',
    scopeTitle: 'Capacitor Voltage Vc(t)',
    undoTitle: 'Undo (Ctrl+Z)',
    redoTitle: 'Redo (Ctrl+Y)',
    idealWire: 'Ideal Conductor (0.1 mΩ)',
    switchClosed: 'CLOSED (ON)',
    switchOpen: 'OPEN (OFF)',
    levelBadge: (num, total) => `Level ${num} / ${total}`,
    showHint: 'Hint',
    hideHint: 'Hide Hint',
    hintLabel: 'Hint:',
    resetBtn: 'Reset',
    nextLevelBtn: 'Next Level →',
    welcomeSubtitle: 'Interactive DC Electronic Circuit Workbench',
    welcomeDesc:
      "Learn Ohm's Law, Kirchhoff's Laws, LED current limiting, and voltage dividers through 5 guided puzzles or an open sandbox.",
    legendTitle: 'Quick Legend & Controls',
    legendNodes:
      '<strong>Node Voltages:</strong> <span class="dot-gnd">●</span> <code>0V</code> (GND) · <span class="dot-mid">●</span> <code>~2.5V</code> (Mid) · <span class="dot-vcc">●</span> <code>5V</code> (High rail).',
    legendControls:
      '<strong>How to build:</strong> Pick parts from <code>Components ▾</code>, press <code>R</code> to rotate 90°, connect pins with <code>Wire</code>, and use <code>Select</code> to toggle switches.',
    legendPhysics:
      '<strong>Real MNA Physics:</strong> LEDs light safely between <code>2–30 mA</code> and will <strong>burn</strong> without a current-limiting resistor.',
    startLevel1: 'Start Level 1',
    openSandbox: 'Open Free Sandbox',
  },
};
