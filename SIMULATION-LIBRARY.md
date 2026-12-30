# ทำเนียบแบบจำลอง Learning Hub

[ทะเบียนกลางทุกวิชา](public/shared/simulation-catalog.js) เป็นแหล่งอ้างอิง ID ชื่อไฟล์ และชุดค่าเริ่มต้น ค้นชื่อเรื่องหรือ ID ในไฟล์นี้ก่อนสร้างปุ่ม ทุกปุ่มเปิดผ่านหน้าต่างลอยของ Hub ใช้การย่อ ขยาย ลาก และแบ่งจอร่วมกับงานอื่นได้

## การเลือก ID

| เรื่อง | ID ที่ใช้ในปุ่ม |
|---|---|
| การแทรกสอดของคลื่นน้ำ 9.4.3 ปรับค่าอิสระ ไม่มีแบบทดสอบ | `water-interference` |
| ทบทวนสมบัติคลื่น 10.1 มีภารกิจ | `physics-ipst-wave-optics-10-1-mini-sim` |
| แล็บสลิตคู่ 10.2 | `physics-ipst-wave-optics-10-2-double-slit-lab` |
| ศูนย์ถ่วง | `physics-ipst-equilibrium-4-2-cg-lab` |
| สมดุลต่อการเลื่อนที่ | `physics-ipst-equilibrium-4-3-sim` |
| โฟโตอิเล็กทริก | `physics-photoelectric-lab` |
| อนุภาคตัวกลางและคลื่นเสียง | `phys-sound-12-1-1-particle-sim` |
| คู่มือแล็บกรด–เบส | `chemistry-acid-base-lab-guide` |

รายการเดิมยังใช้หน้าตาและการเก็บความคืบหน้าของตัวเอง รุ่นแรกที่รองรับชุดค่าเริ่มต้นคือคลื่นน้ำ

## เพิ่มปุ่มใน Quiz

เติมแอตทริบิวต์ลงในแท็กเปิดที่มี `data-question` ของข้อนั้น เก็บ ID คำตอบ และข้อมูลเดิมของข้อไว้ ตัวอย่างจาก [ข้อ 2 ของ Y12 ชุด B](public/content/physics/kru-nix/y12-ay26-t2-01/quiz.html)

```html
data-sim-id="water-interference" data-sim-preset="y12-q5"
```

ใช้เฉพาะ `data-sim-id` เมื่อต้องการเปิดอิสระ ใส่ได้หนึ่งซิมต่อข้อ Quiz Player ใน Hub จะสร้างปุ่มข้างยืนยันคำตอบหลังตัวเลือกเฉพาะตอนแสดงข้อนั้น หากไม่มีแถบยืนยัน ปุ่มซิมยังอยู่หลังตัวเลือก ปุ่มไม่ได้อยู่ในเอกสารพิมพ์ คะแนนและคำตอบยังเป็นของ Quiz

## เพิ่มปุ่มในงาน HTML เช่น Classroom Note หรือ Exit Ticket

```html
<button type="button" data-hub-simulation data-sim-id="water-interference"
        data-th="เปิดแบบจำลอง" data-en="Open simulation">เปิดแบบจำลอง</button>
```

เพิ่ม `data-sim-preset="y12-q5"` เมื่อจะใช้ชุดค่าเดียวกับข้อ 2 ของ Y12 ชุด B ปุ่มต้องอยู่ในเอกสารที่เปิดด้วย Hub เพื่อให้หน้าต่างหลักจัดการคลิก โดยไม่ต้องเขียน JavaScript ในบทเรียน ID ที่ไม่พบหรือ preset ผิดจะไม่เปิดไฟล์อื่นแทน

สำหรับเมนูหัวข้อ ใช้ [เมนู 9.4.3](public/content/bank/physics/b-f9be360f5072708150e89e0f.html) เป็นตัวอย่าง เมนูต้องมี `data-tool-kind="simulation"` พร้อม `data-content-id` ตรงกับทะเบียน และ `href` แบบสัมพัทธ์ไปยังไฟล์จริง เพื่อให้ระบบสร้างเส้นทางของ Hub ตรวจสอบได้

## ปรับค่าคลื่นน้ำ

| คีย์ใน preset | ช่วงหรือความหมาย |
|---|---|
| `wavelength` | 1–5 cm ต่อความยาวคลื่น |
| `separation` | 2–15 cm ระหว่าง S₁ กับ S₂ |
| `phase` | 0 หรือ 180 องศา |
| `amplitude` | 0.1–1.5 เท่า ใช้เท่ากันทั้งสองแหล่ง |
| `s1`, `s2`, `running` | true หรือ false เปิดแหล่งกำเนิดและเริ่มเล่น |
| `speed` | 0.25, 0.5 หรือ 1 เท่า เป็นความเร็วเล่นภาพ |
| `probe` | P มุมมองใกล้ หรือ Q มุมมองไกล |
| `pathWavelengths` | [r₁/λ, r₂/λ] ใช้ตั้ง P จากระยะทางสองเส้น ต้องสร้างสามเหลี่ยมกับ d ได้ |
| `layers` | รายการจาก probe, paths, lengths, angle, delta, axis, nodes, antinodes, labels, fronts ใส่ probe ด้วยเมื่อเปิดค่าที่จุดวัด |

เพิ่มชื่อชุดค่าใน `presets` ของซิม เช่น `same-phase` โดยใช้โครงเดิมของ `y12-q5` แล้วใส่ชื่อที่ปุ่ม หลีกเลี่ยงการเปลี่ยนความหมายของ preset ที่ข้ออื่นใช้อยู่ ปุ่มเดิมเรียกหน้าต่างที่เปิดอยู่กลับมาโดยคงค่าล่าสุด ปุ่มเริ่มใหม่คืนค่าตาม preset การเปิดอิสระและต่าง preset แยกหน้าต่างกัน

- ตัวอย่าง Y12 ชุด B ข้อ 2 (รหัสเดิม `q5` และ preset `y12-q5`) กำหนดสเกลจำลอง λ = 2.5 cm และ d = 10 cm เพื่อให้ d = 4λ ตามรูป แหล่งกำเนิดซ้ายเริ่มที่สัน ขวาเริ่มที่ท้อง หยุดภาพไว้ก่อน P เริ่มที่ 3λ และ 4.5λ จากสองแหล่ง Q เริ่มที่ 30° โดยเลือก L = 12d เพื่อแสดงบริเวณไกล ตัวเลขหน่วย cm เป็นสเกลของแบบจำลอง
- แตะหรือลากเพื่อเปลี่ยนจุด ใช้ลูกศรได้ เปิดเส้นทาง มุม และผลต่างทีละชั้น แผงสูตรจะสลับเงื่อนไขตามเฟส ความยาววัดจากเรขาคณิตจริง ส่วน d|sin θ| เป็นค่าประมาณเมื่ออยู่ไกล
- สมมติคลื่นวงกลมแอมพลิจูดเท่ากัน ไม่มีการลดทอนหรือการสะท้อนจากขอบ ภาพแสงเงาเป็นการจำลองเพื่อสังเกตลวดลาย ใช้เส้น N/A และค่าที่วัดได้ตรวจตำแหน่งบัพและปฏิบัพ การเปิดแหล่งเดียวจะซ่อนแนวแทรกสอด
- WebGL2 ใช้ความลาดเอียงและความโค้งผิวน้ำทำแสงเงา อุปกรณ์ที่ไม่มี WebGL2 ใช้ Canvas 2D แบบลดรายละเอียด

## แม่แบบสมการสำหรับซิมใหม่ · MathJax / LaTeX

ใช้ [ซิมคลื่นน้ำ](public/content/simulations/water-interference/index.html) เป็นต้นแบบทุกครั้งที่ซิมมีสูตร ใช้ [ตัวแสดงสมการ](public/shared/simulation-math.js) และ [รูปแบบกลาง](public/shared/simulation-math.css) ร่วมกัน ตัวอย่างสำหรับไฟล์ `public/content/simulations/<id>/index.html` กับโมดูลที่อยู่ในโฟลเดอร์เดียวกัน

```html
<!-- ใน head -->
<link rel="stylesheet" href="../../../shared/simulation-math.css" />

<!-- ใน main แปลหัวข้อและคำอธิบายตามภาษา Hub โดยคงสมการชุดเดียว -->
<details id="formulas">
  <summary>สูตรที่เกี่ยวข้อง</summary>
  <div class="sim-formulas">
    <section class="sim-formula-card">
      <h3>คาบของคลื่น</h3>
      <p>f คือความถี่ในหน่วยเฮิรตซ์ โดย f มากกว่า 0</p>
      <div class="sim-equation" data-tex="T = \frac{1}{f}">T = 1/f</div>
      <div class="sim-measure">
        <span data-tex="T">T</span><span id="period"></span>
      </div>
    </section>
  </div>
</details>
```

```js
import { typesetSimulationMath } from '../../../shared/simulation-math.js';

const panel = document.getElementById('formulas');
panel.addEventListener('toggle', () => {
  if (panel.open) typesetSimulationMath(panel);
});
if (panel.open) typesetSimulationMath(panel);

// เรียกเมื่อเริ่มต้นและเมื่อปรับความถี่ อัปเดตเฉพาะตัวเลข
function updatePeriod(f) {
  const seconds = 1 / f;
  const label = seconds.toFixed(2);
  const sign = Number(label) === seconds ? '=' : '≈';
  document.getElementById('period').textContent = sign + ' ' + label + ' s';
}
```

- เขียน LaTeX ใน `data-tex` โดยไม่ต้องใส่ตัวครอบ ใช้ `sim-equation` สำหรับสูตรแยกบรรทัด และใช้ `span` สำหรับตัวแปรในแถวค่าที่วัด ใส่ข้อความที่อ่านได้ในแท็กเสมอเพื่อเป็นคำอ่านและใช้แทนเมื่อโหลด MathJax ไม่สำเร็จ
- ให้หนึ่งบรรทัดมีความสัมพันธ์เดียว ใช้เศษส่วนซ้อน ตัวห้อย ราก และหน่วยให้ถูกต้อง เช่น `r_1`, `\frac{1}{2}`, `\sqrt{L^2+x^2}`, `\mathrm{cm}` ระบุความหมายตัวแปร เงื่อนไข และอันดับเริ่มต้น แยกค่าจริงออกจากค่าประมาณด้วย `=` และ `\approx`
- ใช้ `sim-formula-grid` ครอบหลายการ์ดเมื่อต้องเปรียบเทียบกัน เรียกตัวแสดงสมการครั้งแรกที่เปิดแผง ส่วนค่าที่แสดงตั้งแต่ต้นให้เรียกเมื่อสร้างแถวเสร็จ ใช้ MathJax ที่มากับ Hub เพียงชุดเดียวต่อซิม
- เมื่อลากจุด ปรับสไลเดอร์ สลับภาษา หรือสลับเฟส ให้เปลี่ยนตัวเลข หัวข้อ หรือซ่อนและแสดงสูตรที่เตรียมไว้ คงโหนดสมการเดิมและค่าที่ผู้ใช้ตั้งไว้ หลีกเลี่ยงการแปลง LaTeX ในลูปวาดภาพ
- ก่อนส่ง PR ตรวจเศษส่วนและรากบนจอแคบ สูตรไม่ซ้ำ ไม่ล้น ไม่มีข้อความ LaTeX ดิบ ทดสอบเมื่อปิดเครือข่ายภายนอกและเมื่อสลับ TH / EN / ไทย + EN

## เพิ่มซิมเรื่องต่อไป

1. ถ้ามีสมการ ให้ใช้แม่แบบ MathJax ด้านบน เพิ่มหน้า HTML ใต้ `public/content/` พร้อม `data-learning-simulation` และ `data-activity-id` บน html ใช้รหัสคงที่ตัวพิมพ์เล็ก a–z ตัวเลขและขีดกลาง สงวนขีดกลางคู่ไว้แยก preset
2. เพิ่มรายการเดียวในทะเบียน ระบุ id, subject, th, en และ path จากราก Hub เช่น `content/simulations/water-interference/index.html` แยกไฟล์แบบจำลองจากตัว Quiz
3. หากรองรับชุดค่า ให้รับข้อความ `learning-hub-context` จาก parent ที่ origin เดียวกัน อ่าน `content.contentId` รูปแบบ `id--preset` และใช้ resolveSimulation เฉพาะค่าในทะเบียน ดู [ตัวอย่าง](public/content/simulations/water-interference/tank.js) อย่าล้างค่าที่ปรับไว้เมื่อสลับภาษา
4. ทดสอบด้วย `node --test scripts/content-tool.test.mjs` และ `node scripts/build-route-catalog.mjs` แล้วทดสอบผ่าน Hub ตรวจการสลับภาษา เปิดซ้ำ กลับสู่ Quiz และพิมพ์ ตรวจหน้าจอแคบกับการแตะบนอุปกรณ์จริงด้วย
