import { solveCircuit } from '../core/circuitSolver';
import { SimulationResult } from '../core/types';
import { PlacedComponent, toCircuitComponent } from '../ui/boardTypes';
import { Lang } from '../ui/i18n';

export interface LevelCheck {
  label: string;
  ok: boolean;
}

export interface LevelEvaluation {
  passed: boolean;
  feedback: string;
  checks: LevelCheck[];
}

export interface LocalizedLevelCopy {
  title: string;
  topic: string;
  objective: string;
  hint: string;
}

export interface PuzzleLevel {
  id: string;
  number: number;
  copy: Record<Lang, LocalizedLevelCopy>;
  starterComponents: PlacedComponent[];
  evaluate: (
    components: PlacedComponent[],
    sim: SimulationResult,
    powerOn: boolean,
    lang?: Lang,
  ) => LevelEvaluation;
}

export const PUZZLE_LEVELS: PuzzleLevel[] = [
  {
    id: 'level-1-first-light',
    number: 1,
    copy: {
      vi: {
        title: 'Ánh Sáng Đầu Tiên',
        topic: 'Định luật Ohm & Hạn dòng LED',
        objective:
          'Đèn LED đang bị cháy vì nối thẳng vào nguồn 5V không có điện trở. Hãy xóa 1 đoạn dây phía trên và thay bằng Điện trở mắc nối tiếp để đèn sáng an toàn.',
        hint: 'Chọn Xóa (9) để xóa đoạn dây trên bên phải (x=10..12), sau đó vào Linh kiện ▾ → Thụ động chọn Điện trở 220Ω (4) và đặt vào đúng khoảng trống đó.',
      },
      en: {
        title: 'First Light',
        topic: "Ohm's Law & Current Limiting",
        objective:
          'The LED is burning because 5V is connected directly with no resistance. Delete one wire segment and place a Resistor in series so the LED lights up safely.',
        hint: 'Select Delete (9) to remove the top-right wire (x=10..12), then pick Resistor 220Ω (4) from Components → Passive and place it in that gap.',
      },
    },
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 6, y: 4 } },
      { id: 'sw-1', type: 'switch', closed: true, a: { x: 6, y: 4 }, b: { x: 8, y: 4 } },
      { id: 'w-2', type: 'wire', a: { x: 8, y: 4 }, b: { x: 10, y: 4 } },
      { id: 'w-gap', type: 'wire', a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
    evaluate: (components, sim, powerOn, lang: Lang = 'vi') => {
      const hasResistor = components.some((c) => c.type === 'resistor');
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const anyBurned = powerOn && leds.some((l) => l.ledStatus === 'BURNED');
      const anyLit = powerOn && leds.some((l) => l.ledStatus === 'LIT');

      const checks: LevelCheck[] =
        lang === 'vi'
          ? [
              { label: 'Nguồn đang BẬT & mạch hợp lệ', ok: powerOn && sim.converged },
              { label: 'Có điện trở hạn dòng mắc nối tiếp', ok: hasResistor },
              { label: 'Đèn LED sáng an toàn (2–30 mA)', ok: anyLit && !anyBurned },
            ]
          : [
              { label: 'Power ON & valid circuit', ok: powerOn && sim.converged },
              { label: 'Series current-limiting resistor present', ok: hasResistor },
              { label: 'LED is LIT safely (2–30 mA)', ok: anyLit && !anyBurned },
            ];

      const passed = checks.every((c) => c.ok);
      let feedback =
        lang === 'vi'
          ? 'Hãy thêm 1 điện trở mắc nối tiếp để giữ dòng qua LED dưới 30 mA.'
          : 'Add a resistor in series to limit current below 30 mA.';

      if (!powerOn) {
        feedback =
          lang === 'vi' ? 'Bật nguồn (Nguồn: BẬT) để kiểm tra mạch.' : 'Turn Power ON to test your circuit.';
      } else if (anyBurned) {
        feedback =
          lang === 'vi'
            ? 'LED vẫn bị quá dòng (>30 mA)! Hãy đảm bảo điện trở mắc nối tiếp chứ không bị dây dẫn nối tắt.'
            : 'LED is still overcurrent (>30 mA)! Make sure the resistor is in series, not bypassed.';
      } else if (passed) {
        feedback =
          lang === 'vi'
            ? 'Chính xác! Điện trở đã gánh phần điện áp dư và giữ dòng qua LED trong vùng an toàn.'
            : 'Well done! The resistor drops excess voltage and keeps LED current in the safe zone.';
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-2-safe-current',
    number: 2,
    copy: {
      vi: {
        title: 'Dòng Điện Mục Tiêu',
        topic: 'Tính chọn điện trở (10–20 mA)',
        objective:
          'Điện trở 10kΩ chỉ cho dòng 0.3 mA đi qua — quá yếu để đèn sáng. Hãy thay bằng điện trở phù hợp sao cho dòng qua LED đạt 10–20 mA.',
        hint: 'Theo Định luật Ohm: R = (5V - 2V) / 0.015A ≈ 200Ω. Xóa điện trở 10kΩ (phím 9) rồi đặt Điện trở 220Ω (phím 4) vào vị trí đó.',
      },
      en: {
        title: 'Target Current',
        topic: 'Resistor Sizing (10–20 mA)',
        objective:
          'A 10kΩ resistor limits current to only 0.3 mA—too dim to light the LED. Replace it with the right resistor so the LED runs between 10 mA and 20 mA.',
        hint: 'By Ohm’s Law: R = (5V - 2V) / 0.015A ≈ 200Ω. Delete the 10kΩ resistor (9) and place a 220Ω resistor (4) in its place.',
      },
    },
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 8, y: 4 } },
      { id: 'r-1', type: 'resistor', resistance: 10000, a: { x: 8, y: 4 }, b: { x: 10, y: 4 } },
      { id: 'w-2', type: 'wire', a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
    evaluate: (_components, sim, powerOn, lang: Lang = 'vi') => {
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const led = leds[0];
      const currentMa = powerOn && led ? led.current * 1000 : 0;
      const inRange = currentMa >= 10 && currentMa <= 20;
      const isLit = powerOn && led?.ledStatus === 'LIT';

      const checks: LevelCheck[] =
        lang === 'vi'
          ? [
              { label: 'Nguồn BẬT & đèn LED đang sáng', ok: isLit },
              {
                label: `Dòng qua LED trong dải 10–20 mA (hiện ${currentMa.toFixed(1)} mA)`,
                ok: inRange,
              },
            ]
          : [
              { label: 'Power ON & LED is LIT', ok: isLit },
              {
                label: `LED current in 10–20 mA (now ${currentMa.toFixed(1)} mA)`,
                ok: inRange,
              },
            ];

      const passed = checks.every((c) => c.ok);
      let feedback =
        lang === 'vi'
          ? 'Thay đổi giá trị điện trở để đưa dòng điện vào dải 10–20 mA.'
          : 'Adjust the resistor value to reach 10–20 mA.';

      if (passed) {
        feedback =
          lang === 'vi'
            ? `Quá chuẩn! Ở mức ${currentMa.toFixed(1)} mA, đèn LED sáng rõ và rất bền.`
            : `Spot on! At ${currentMa.toFixed(1)} mA, the LED shines brightly with plenty of safety margin.`;
      } else if (currentMa > 20) {
        feedback =
          lang === 'vi'
            ? `Dòng đang hơi cao (${currentMa.toFixed(1)} mA). Hãy tăng giá trị điện trở.`
            : `Current is too high (${currentMa.toFixed(1)} mA). Increase resistance.`;
      } else if (currentMa > 0 && currentMa < 10) {
        feedback =
          lang === 'vi'
            ? `Dòng mới đạt ${currentMa.toFixed(1)} mA. Hãy thử điện trở nhỏ hơn (220Ω).`
            : `Current is only ${currentMa.toFixed(1)} mA. Try a smaller resistor (220Ω).`;
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-3-parallel-leds',
    number: 3,
    copy: {
      vi: {
        title: 'Hai Đèn Song Song',
        topic: 'Mạch phân nhánh song song',
        objective:
          'Cấp nguồn cho đèn LED thứ 2 từ cùng nguồn 5V sao cho CẢ HAI đèn đều sáng an toàn với dòng ≥ 10 mA mỗi đèn.',
        hint: 'Tạo nhánh dọc thứ 2 song song: nối dây từ nhánh trên (x=8..12, y=3) → Điện trở 220Ω (bấm R xoay dọc) → nối xuống LED thứ 2 → nối dây về đường GND dưới.',
      },
      en: {
        title: 'Dual Lights',
        topic: 'Parallel Branches',
        objective:
          'Power a second LED from the same 5V battery so BOTH LEDs are lit safely with at least 10 mA each.',
        hint: 'Build a second vertical branch in parallel: connect top rail (x=12, y=3) → 220Ω resistor (rotate with R) → second LED → bottom GND rail.',
      },
    },
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 3 }, b: { x: 4, y: 9 } },
      { id: 'w-top1', type: 'wire', a: { x: 4, y: 3 }, b: { x: 8, y: 3 } },
      { id: 'r-1', type: 'resistor', resistance: 220, a: { x: 8, y: 3 }, b: { x: 8, y: 5 } },
      { id: 'w-mid1', type: 'wire', a: { x: 8, y: 5 }, b: { x: 8, y: 6 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 8, y: 6 }, b: { x: 8, y: 8 } },
      { id: 'w-bot1', type: 'wire', a: { x: 8, y: 8 }, b: { x: 8, y: 9 } },
      { id: 'w-gnd1', type: 'wire', a: { x: 8, y: 9 }, b: { x: 4, y: 9 } },
      { id: 'led-2', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 6 }, b: { x: 12, y: 8 } },
    ],
    evaluate: (_components, sim, powerOn, lang: Lang = 'vi') => {
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const burnedCount = powerOn ? leds.filter((l) => l.ledStatus === 'BURNED').length : 0;
      const brightLitCount = powerOn
        ? leds.filter((l) => l.ledStatus === 'LIT' && l.current >= 0.01).length
        : 0;

      const checks: LevelCheck[] =
        lang === 'vi'
          ? [
              { label: 'Có ít nhất 2 đèn LED trên bảng mạch', ok: leds.length >= 2 },
              { label: 'Không có đèn LED nào bị cháy', ok: burnedCount === 0 },
              { label: `Cả 2 LED sáng ở ≥10 mA (${brightLitCount}/2)`, ok: brightLitCount >= 2 },
            ]
          : [
              { label: 'At least 2 LEDs on workbench', ok: leds.length >= 2 },
              { label: 'No burned LEDs', ok: burnedCount === 0 },
              { label: `Both LEDs LIT at ≥10 mA (${brightLitCount}/2)`, ok: brightLitCount >= 2 },
            ];

      const passed = checks.every((c) => c.ok);
      let feedback =
        lang === 'vi'
          ? 'Nối LED thứ 2 thành nhánh song song với 1 điện trở 220Ω riêng.'
          : 'Connect the second LED in parallel with its own 220Ω resistor.';

      if (burnedCount > 0) {
        feedback =
          lang === 'vi'
            ? 'Một đèn LED vừa bị cháy! Mỗi nhánh LED song song cần có điện trở hạn dòng riêng.'
            : 'One of the LEDs burned! Each parallel LED branch needs its own current-limiting resistor.';
      } else if (passed) {
        feedback =
          lang === 'vi'
            ? 'Tuyệt vời! Hai nhánh song song cùng nhận áp 5V và mỗi điện trở tự điều tiết dòng cho đèn của mình.'
            : 'Great work! Parallel branches share the same 5V rail while each resistor regulates its own LED.';
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-4-and-gate',
    number: 4,
    copy: {
      vi: {
        title: 'Cổng Logic AND Bằng Công Tắc',
        topic: 'Logic số nền tảng (Testbench tự động)',
        objective:
          'Mắc 2 Công tắc nối tiếp với điện trở 220Ω và LED sao cho đèn CHỈ sáng khi CẢ HAI công tắc cùng đóng. Đóng cả 2 công tắc để chạy kiểm chứng bảng chân trị tự động.',
        hint: 'Đặt Công tắc thứ 2 (phím 8) vào khoảng trống (x=8..10, y=4), sau đó chuyển về Chọn (phím 1) và bấm vào cả 2 công tắc để đóng mạch.',
      },
      en: {
        title: 'Hardware AND Gate',
        topic: 'Switch Logic (Digital Foundations)',
        objective:
          'Wire two Switches in series with the 220Ω resistor and LED so the LED turns ON only when BOTH switches are closed. Close both switches to run the automatic logic testbench.',
        hint: 'Place a second Switch (8) in the gap between (x=8, y=4) and (x=10, y=4), then switch to Select (1) and click both switches to close them.',
      },
    },
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 4, y: 4 }, b: { x: 4, y: 8 } },
      { id: 'w-1', type: 'wire', a: { x: 4, y: 4 }, b: { x: 6, y: 4 } },
      { id: 'sw-1', type: 'switch', closed: false, a: { x: 6, y: 4 }, b: { x: 8, y: 4 } },
      { id: 'r-1', type: 'resistor', resistance: 220, a: { x: 10, y: 4 }, b: { x: 12, y: 4 } },
      { id: 'w-3', type: 'wire', a: { x: 12, y: 4 }, b: { x: 12, y: 5 } },
      { id: 'led-1', type: 'led', forwardVoltage: 2.0, a: { x: 12, y: 5 }, b: { x: 12, y: 7 } },
      { id: 'w-4', type: 'wire', a: { x: 12, y: 7 }, b: { x: 12, y: 8 } },
      { id: 'w-5', type: 'wire', a: { x: 12, y: 8 }, b: { x: 4, y: 8 } },
    ],
    evaluate: (components, sim, powerOn, lang: Lang = 'vi') => {
      const switches = components.filter((c) => c.type === 'switch');
      const hasTwoSwitches = switches.length >= 2;
      const bothClosed = hasTwoSwitches && switches[0].closed === true && switches[1].closed === true;
      const leds = Object.values(sim.components).filter((c) => c.type === 'led');
      const litWhenBothClosed =
        powerOn && bothClosed && leds.some((l) => l.ledStatus === 'LIT');

      let truthTableValid = false;
      if (hasTwoSwitches && litWhenBothClosed) {
        const testWithSwitchOpen = (swIndex: number): boolean => {
          const targetId = switches[swIndex].id;
          const modified = components.map((c) =>
            c.id === targetId ? { ...c, closed: false } : c,
          );
          const testSim = solveCircuit(modified.map(toCircuitComponent));
          const testLeds = Object.values(testSim.components).filter((c) => c.type === 'led');
          return testLeds.length > 0 && testLeds.every((l) => l.ledStatus === 'OFF');
        };
        truthTableValid = testWithSwitchOpen(0) && testWithSwitchOpen(1);
      }

      const checks: LevelCheck[] =
        lang === 'vi'
          ? [
              { label: 'Có ít nhất 2 công tắc trong mạch', ok: hasTwoSwitches },
              { label: 'Đóng cả 2 công tắc → đèn LED sáng', ok: litWhenBothClosed },
              { label: 'Testbench: ngắt 1 trong 2 công tắc → LED tắt', ok: truthTableValid },
            ]
          : [
              { label: 'At least 2 switches in circuit', ok: hasTwoSwitches },
              { label: 'Both switches closed → LED is LIT', ok: litWhenBothClosed },
              { label: 'Testbench: opening either switch turns LED OFF', ok: truthTableValid },
            ];

      const passed = checks.every((c) => c.ok);
      let feedback =
        lang === 'vi'
          ? 'Đặt thêm 1 công tắc nối tiếp và đóng cả 2 công tắc để kiểm chứng bảng chân trị AND.'
          : 'Place a second switch in series and close both switches to verify the AND truth table.';

      if (hasTwoSwitches && !bothClosed) {
        feedback =
          lang === 'vi'
            ? 'Ở chế độ Chọn (1), bấm vào cả 2 công tắc để đóng mạch và kích hoạt testbench.'
            : 'Click both switches in Select mode (1) to close them and trigger the testbench.';
      } else if (litWhenBothClosed && !truthTableValid) {
        feedback =
          lang === 'vi'
            ? 'Hai công tắc chưa cùng chặn nối tiếp trên nhánh LED — ngắt 1 công tắc đèn vẫn sáng.'
            : 'The switches are not both gating the LED in series—opening one still leaves the LED lit.';
      } else if (passed) {
        feedback =
          lang === 'vi'
            ? 'Đã xác nhận cổng AND! Cả 2 ngõ vào phải ở mức 1 (đóng) thì dòng điện mới tới được LED.'
            : 'AND Gate verified! Both switches must be HIGH (closed) for current to reach the LED.';
      }

      return { passed, feedback, checks };
    },
  },

  {
    id: 'level-5-voltage-divider',
    number: 5,
    copy: {
      vi: {
        title: 'Cầu Phân Áp (2.5V)',
        topic: 'Đọc cảm biến & Định luật Kirchhoff',
        objective:
          'Nhiều vi điều khiển và cảm biến cần mức áp tham chiếu một nửa nguồn. Hãy tạo cầu phân áp từ nguồn 5V sao cho có 1 nút đạt 2.50V (±0.15V) và dòng nguồn ≤ 10 mA.',
        hint: 'Mắc nối tiếp 2 điện trở 1kΩ (phím 5, bấm R xoay dọc) từ đường 5V (x=10, y=3) xuống (x=10, y=7), rồi nối dây từ (10,7) xuống đường GND (10,9). Điểm giữa sẽ đạt đúng 2.50V.',
      },
      en: {
        title: 'Voltage Divider (2.5V)',
        topic: 'Sensor Interfacing & KVL',
        objective:
          'Many microcontrollers and sensors need a half-voltage reference. Build a resistive voltage divider from the 5V rail so a junction node outputs 2.50V (±0.15V) while keeping battery current ≤ 10 mA.',
        hint: 'Connect two equal 1kΩ resistors (5) in series vertically from the top 5V rail (x=10, y=3) down to (x=10, y=7), then wire (10,7) to GND (10,9). The midpoint will read 2.5V at 2.5 mA.',
      },
    },
    starterComponents: [
      { id: 'bat-1', type: 'battery', voltage: 5, a: { x: 5, y: 3 }, b: { x: 5, y: 9 } },
      { id: 'w-top', type: 'wire', a: { x: 5, y: 3 }, b: { x: 10, y: 3 } },
      { id: 'w-bot', type: 'wire', a: { x: 10, y: 9 }, b: { x: 5, y: 9 } },
    ],
    evaluate: (components, sim, powerOn, lang: Lang = 'vi') => {
      const resistors = components.filter((c) => c.type === 'resistor');
      const voltages = powerOn ? Object.values(sim.terminalVoltages) : [];
      const hasMidVoltage = voltages.some((v) => Math.abs(v - 2.5) <= 0.15);

      const batteries = Object.values(sim.components).filter((c) => c.type === 'battery');
      const totalCurrentMa = powerOn && batteries[0] ? Math.abs(batteries[0].current) * 1000 : 0;
      const lowPowerFlow = totalCurrentMa >= 0.1 && totalCurrentMa <= 10;

      const checks: LevelCheck[] =
        lang === 'vi'
          ? [
              { label: 'Có ít nhất 2 điện trở mắc nối tiếp', ok: resistors.length >= 2 },
              { label: 'Nút giữa đạt 2.50V ± 0.15V', ok: hasMidVoltage },
              {
                label: `Dòng tiêu thụ thấp 0.1–10 mA (hiện ${totalCurrentMa.toFixed(2)} mA)`,
                ok: lowPowerFlow,
              },
            ]
          : [
              { label: 'At least 2 resistors in series', ok: resistors.length >= 2 },
              { label: 'Midpoint node reads 2.50V ± 0.15V', ok: hasMidVoltage },
              {
                label: `Low-power current (0.1–10 mA; now ${totalCurrentMa.toFixed(2)} mA)`,
                ok: lowPowerFlow,
              },
            ];

      const passed = checks.every((c) => c.ok);
      let feedback =
        lang === 'vi'
          ? 'Mắc nối tiếp 2 điện trở bằng nhau (vd. 1kΩ + 1kΩ) giữa đường 5V và GND.'
          : 'Connect two equal resistors (e.g. 1kΩ + 1kΩ) in series between 5V and GND.';

      if (passed) {
        feedback =
          lang === 'vi'
            ? `Xuất sắc! Vout = 5V × R2/(R1+R2) = 2.50V và chỉ tiêu thụ ${totalCurrentMa.toFixed(2)} mA.`
            : `Excellent! Vout = 5V × R2/(R1+R2) = 2.50V with only ${totalCurrentMa.toFixed(2)} mA draw.`;
      } else if (hasMidVoltage && totalCurrentMa > 10) {
        feedback =
          lang === 'vi'
            ? `Áp đạt 2.5V nhưng dòng (${totalCurrentMa.toFixed(1)} mA) hao phí lớn. Hãy dùng điện trở lớn hơn như 1kΩ.`
            : `Voltage is 2.5V, but current (${totalCurrentMa.toFixed(1)} mA) wastes too much power. Use larger resistors like 1kΩ.`;
      }

      return { passed, feedback, checks };
    },
  },
];
