import { readFileSync, writeFileSync } from 'node:fs';

const target = new URL('../../../../public/content/lower-science/atmosphere/', import.meta.url);
const css = readFileSync(new URL('./sheet.css', import.meta.url), 'utf8');
const bank = '../../../#lower-science/bank/b-3bab4b99982ceb89815c67d8';
const topic = ['ชั้นบรรยากาศของโลก', "Layers of Earth's Atmosphere"];
const source = {
  dltv: 'https://dltv.ac.th/utils/files/download/204612',
  nasa: 'https://svs.gsfc.nasa.gov/12960/',
  composition: 'https://ntrs.nasa.gov/citations/19720023737',
  boundaryLayer: 'https://www.weather.gov/source/zhu/ZHU_Training_Page/clouds/planetary_boundary_layer/PBL.html',
  ipst: 'https://proj14.ipst.ac.th/m1/m1-sci-book2/',
};
const p = text => `<p>${text}</p>`;
const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;
const section = (id, heading, body) => `<section class="lesson" data-guide-anchor="${id}"><h2>${heading}</h2>${body}</section>`;
const figure = (file, alt, credit) => `<figure><img src="assets/${file}" alt="${alt}"><figcaption>${credit}</figcaption></figure>`;

const layers = [
  [['โทรโพสเฟียร์', 'Troposphere'], '0–11', ['ลดลง', 'Falls'], ['เมฆ ฝน และลมฟ้าอากาศส่วนใหญ่เกิดที่นี่', 'Most clouds, rain and weather occur here.']],
  [['สตราโตสเฟียร์', 'Stratosphere'], '11–48', ['เพิ่มขึ้น', 'Rises'], ['โอโซนดูดกลืนรังสีอัลตราไวโอเลต (UV)', 'Ozone absorbs ultraviolet radiation (UV).']],
  [['มีโซสเฟียร์', 'Mesosphere'], '48–95', ['ลดลง', 'Falls'], ['วัตถุจากอวกาศที่เห็นเป็นดาวตกส่วนใหญ่สลายตัวในบริเวณนี้', 'Most meteors burn up in this region.']],
  [['เทอร์โมสเฟียร์', 'Thermosphere'], '95–600', ['เพิ่มขึ้น', 'Rises'], ['อากาศเบาบางมาก และพบแสงออโรราได้', 'The air is very thin, and auroras can occur here.']],
  [['เอกโซสเฟียร์', 'Exosphere'], '>600', ['ตามรูปเหนือช่วงเส้นกราฟ', 'Above the plotted curve'], ['ชั้นนอกสุด อนุภาคเบาบางมากและค่อย ๆ เชื่อมสู่อวกาศ', 'The outermost layer gradually merges into space.']],
];

function sheet(lang, isExit) {
  const t = (th, en) => lang === 'th' ? th : en;
  const title = isExit ? 'Exit Ticket Revision' : 'Classroom Note';
  const slot = (id, answer, height) => `<div data-sheet-slot="${id}" data-sheet-layout="block" data-sheet-size="small"
    data-sheet-label-th="เปิดเฉลย" data-sheet-label-en="Reveal answer" style="--sheet-print-height:${height}mm">
    <div data-sheet-answer>${p(answer)}</div></div>`;
  const task = (id, label, question, answer, height, { before = '', show = false } = {}) =>
    `<article class="task" data-guide-anchor="${id}" data-print-keep><h3>${label}</h3>${before}${p(question)}${show ? p(answer) : slot(id, answer, height)}</article>`;
  const jot = (id, prompt, answer, show) => `<aside class="jot" data-print-keep>
    ${p(`<strong>${t('จดพร้อมครู', 'Notes with your teacher')}</strong> · ${prompt}`)}
    ${show ? p(answer) : slot(id, answer, 9)}</aside>`;
  const dataTable = (caption, headings, rows) => `<table class="data-table" data-print-keep><caption>${caption}</caption>
    <thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label, ...values]) => `<tr><th scope="row">${label}</th>${values.map(value => `<td>${value.replaceAll('<', '&lt;')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const profile = () => figure('dltv-temperature-profile.jpg',
    t('แผนภาพอุณหภูมิตามความสูง มีจุดกำกับที่ 11, 48, 95 และ 600 กิโลเมตร',
      'Temperature profile with points marked at 11, 48, 95 and 600 kilometres'),
    t('เส้นม่วงแสดงอุณหภูมิ แกนตั้งแสดงความสูง (กม.) ช่วงความสูงในภาพมีสเกลต่างกัน',
      'The purple curve shows temperature. The vertical axis shows altitude (km), with uneven spacing.') +
      ' · ' + link(source.dltv, t('DLTV ภาพที่ 1', 'DLTV Figure 1')));
  const ionosphere = () => figure('nasa-ionosphere.jpg',
    t('ภาพ NASA แสดงไอโอโนสเฟียร์ซ้อนทับชั้นบรรยากาศด้านบน', 'NASA illustration showing the ionosphere overlapping the upper atmospheric layers'),
    t('แถบสีเหลืองคือไอโอโนสเฟียร์ แกนความสูงของภาพนี้ใช้ไมล์',
      'The yellow band marks the ionosphere. Altitude in this image is in miles.') +
    ' · ' + link(source.nasa, 'NASA Goddard / Mary Pat Hrybyk-Keith'));
  const table = () => `<table><thead><tr><th scope="col">${t('ชั้น', 'Layer')}</th><th scope="col">${t('ช่วงตามรูป (กม.)', 'Range in figure (km)')}</th>
    <th scope="col">${t('อุณหภูมิเมื่อสูงขึ้น', 'Temperature with height')}</th><th scope="col">${t('ลักษณะเด่น', 'Key feature')}</th></tr></thead>
    <tbody>${layers.map(([name, range, trend, feature]) => `<tr><th scope="row">${t(...name)}</th><td>${range.replace('>', '&gt;')}</td><td>${t(...trend)}</td><td>${t(...feature)}</td></tr>`).join('')}</tbody></table>`;
  const sampleTable = (practice = false) => dataTable(
    t('ข้อมูลจำลอง · ตัวอย่างอากาศแห้งปริมาตรเท่ากัน', 'Model data · equal-volume samples of dry air'),
    [t('ความสูง (กม.)', 'Altitude (km)'), t('จำนวนอนุภาคแก๊สเทียบกับใกล้พื้น', 'Relative number of gas particles'), t('สัดส่วน O₂', 'O₂ proportion'), t('สัดส่วนออกซิเจนอะตอมเดี่ยว (O)', 'Atomic oxygen (O) proportion')],
    practice
      ? [[t('ใกล้พื้น', 'Near ground'), '100', '21%', '<1%'], ['10', '33', '21%', '<1%'], ['240', '<1', '3%', '62%']]
      : [[t('ใกล้พื้น', 'Near ground'), '100', '21%', '<1%'], ['5', '60', '21%', '<1%']]);

  const note = (show) =>
    section('temperature-profile', t('ทำไมต้องแบ่งบรรยากาศเป็นชั้น?', 'Why divide the atmosphere into layers?'),
      p(t('ถ้าจะตามหาเมฆฝน เรามักมองอากาศใกล้พื้นโลก แต่ถ้าจะอธิบายผลต่อคลื่นวิทยุบางย่าน เราต้องมองขึ้นไปสูงกว่านั้นมาก การแบ่งชั้นช่วยให้เรารู้ว่าควรไปดูบริเวณไหนและควรวัดอะไร เพราะสมบัติของอากาศเปลี่ยนไปตามความสูง',
        'Rain clouds form close to the ground. Some radio-wave effects happen much higher up. Air properties change with altitude, so layers help us decide where to look and what to measure.')) +
      `<div class="profile" data-print-keep>${profile()}<div>${p(t('เริ่มจากสิ่งที่บอลลูนตรวจอากาศวัดได้ คือ <strong>อุณหภูมิ</strong> ลองไล่เส้นม่วงจากพื้นขึ้นไป ช่วงแรกอุณหภูมิลดลง พอเลยราว 11 กม. ก็เปลี่ยนเป็นเพิ่มขึ้น เมื่อแนวโน้มเปลี่ยนอีก เราจึงกำหนดรอยต่อถัดไป ส่วนเอกโซสเฟียร์อยู่เหนือปลายเส้นกราฟในรูปนี้',
        'A weather balloon measures <strong>temperature</strong>. Follow the purple curve. Temperature first falls, then rises above about 11 km. Further changes mark more boundaries. The exosphere lies above the curve.'))}
        ${jot('jot-temperature', t('จากพื้นถึง 11 กม. และจาก 11 ถึง 48 กม. อุณหภูมิเปลี่ยนทางไหน?', 'How does temperature change from the surface to 11 km, and from 11 to 48 km?'),
          t('พื้นถึง 11 กม. ลดลง · 11–48 กม. เพิ่มขึ้น', 'Falls from the surface to 11 km and rises from 11 to 48 km.'), show)}
        ${section('five-layers', t('ห้าชั้นเมื่อดูจากอุณหภูมิ', 'Five layers based on temperature'), table())}</div></div>` +
      p(t('ขอบเขตในตารางเป็นค่าประมาณตามรูป โอโซนส่วนใหญ่อยู่ในสตราโตสเฟียร์ เราเรียกช่วงที่มีโอโซนมากว่า <strong>ชั้นโอโซน</strong> โดยใช้ปริมาณโอโซนเป็นข้อมูล',
        'The boundaries are approximate and follow the figure. Most atmospheric ozone is in the stratosphere. The <strong>ozone layer</strong> is the region where ozone is concentrated, identified using ozone abundance.')))
    + section('criteria', t('ถ้าสนใจแก๊สในอากาศ เราจะวัดอะไร?', 'Which measurements describe the gases in the air?'),
      p(t('เทียบอากาศแห้งใกล้พื้นกับที่ 5 กม. ในปริมาตรเท่ากัน ตารางกำหนดให้จำนวนโมเลกุลใกล้พื้นเป็น 100 เพื่อเทียบกัน ทั้งสองตัวอย่างมี O₂ ราว 21% แต่ที่ 5 กม. มีโมเลกุลอากาศรวมน้อยกว่า จึงมีโมเลกุล O₂ น้อยกว่าด้วย',
        'Compare equal volumes of dry air. The near-ground count is set to 100. Oxygen makes up about 21% in both samples. At 5 km there are fewer molecules overall, so there are fewer O₂ molecules.')) + sampleTable() +
      p(t('อากาศในบริเวณล่างผสมกันดี สัดส่วนแก๊สหลักในอากาศแห้งจึงใกล้เคียงกัน เรียกว่า <strong>โฮโมสเฟียร์</strong> แถว ๆ 90–100 กม. เป็นช่วงเปลี่ยนผ่าน เมื่อสูงขึ้นไปการผสมทั่วถึงน้อยลง แก๊สที่มีมวลต่างกันจึงกระจายต่างกันมากขึ้น เรียกว่า <strong>เฮเทอโรสเฟียร์</strong>',
        'Mixing keeps the main gases in dry air in nearly constant proportions in the <strong>homosphere</strong>. Above the transition around 90–100 km, mixing is weaker. Gases of different masses spread differently with height in this <strong>heterosphere</strong>.')) +
      jot('jot-composition', t('สัดส่วน O₂ กับจำนวนโมเลกุล O₂ ในปริมาตรเท่ากัน ดูข้อมูลต่างกันอย่างไร?', 'What determines the O₂ count in equal volumes?'),
        t('ร้อยละบอกส่วนแบ่งของ O₂ ส่วนจำนวนโมเลกุล O₂ ขึ้นกับทั้งสัดส่วนและจำนวนโมเลกุลอากาศรวม', 'The O₂ count depends on its proportion and the total molecule count.'), show))
    + section('charged-particles', t('ถ้าสนใจคลื่นวิทยุ เราจะดูบริเวณไหน?', 'Where should we look to explain radio effects?'),
      `<div class="profile ionosphere" data-print-keep>${ionosphere()}<div>
      ${p(t('รังสีจากดวงอาทิตย์ทำให้อะตอมหรือโมเลกุลของแก๊สบางส่วนเสียอิเล็กตรอน เหลือไอออนบวกและอิเล็กตรอนอิสระ บริเวณที่พบอนุภาคมีประจุเหล่านี้มากเรียกว่า <strong>ไอโอโนสเฟียร์</strong> ซึ่งส่งผลต่อการเดินทางของคลื่นวิทยุบางย่าน ปริมาณอนุภาคมีประจุเปลี่ยนได้ตามกลางวันและกลางคืน',
        'Solar radiation removes electrons from gas atoms or molecules. This leaves positive ions and free electrons. The <strong>ionosphere</strong> contains many of these particles, affects some radio waves and changes between day and night.'))}
      ${p(t('มองที่แถบสีเหลืองในภาพ จะเห็นว่าพาดผ่านบางส่วนของมีโซสเฟียร์และเทอร์โมสเฟียร์ ชื่อจากเกณฑ์อุณหภูมิกับชื่อจากเกณฑ์อนุภาคมีประจุจึงใช้บอกบริเวณเดียวกันได้',
        'The yellow band crosses parts of the mesosphere and thermosphere. Temperature and charged particles can give two names to one place.'))}
      ${jot('jot-charge', t('ถ้าได้ยินชื่อเทอร์โมสเฟียร์กับไอโอโนสเฟียร์ แต่ละชื่อให้เรานึกถึงข้อมูลอะไร?', 'What evidence should the names thermosphere and ionosphere bring to mind?'),
        t('เทอร์โมสเฟียร์ดูแนวโน้มอุณหภูมิกับความสูง · ไอโอโนสเฟียร์ดูไอออนและอิเล็กตรอนอิสระ', 'Thermosphere: temperature trend with altitude. Ionosphere: ions and free electrons.'), show)}</div></div>`)
    + section('surface-influence', t('ถ้าสนใจลมใกล้พื้น พื้นโลกมีผลอย่างไร?', 'How does the surface affect the air near it?'),
      p(t('ตอนแดดออก พื้นดินอุ่นขึ้นและถ่ายเทความร้อนให้อากาศที่อยู่ติดพื้น อากาศอุ่นลอยขึ้นและผสมกับอากาศรอบ ๆ ขณะเดียวกันสิ่งกีดขวางที่พื้นมีผลต่อลม บริเวณล่างของโทรโพสเฟียร์ที่พื้นโลกมีอิทธิพลโดยตรงเรียกว่า <strong>ชั้นขอบเขตบรรยากาศ</strong> ความหนาเปลี่ยนได้ตามเวลาและสภาพอากาศ',
        'Sunshine warms the ground, which heats the air next to it. Warm air rises and mixes, while obstacles at the surface affect wind. This directly affected part of the troposphere is the <strong>atmospheric boundary layer</strong>. Its depth changes with time and weather.')) +
      jot('jot-surface', t('ยกตัวอย่างหนึ่งอย่างที่พื้นโลกเปลี่ยนอากาศใกล้พื้น', 'Give one way the surface changes the air near the ground.'),
        t('เช่น พื้นดินอุ่นทำให้อากาศติดพื้นอุ่นขึ้นและลอยขึ้นไปผสมกับอากาศรอบ ๆ', 'For example, warm ground heats the air next to it. The warmed air rises and mixes with nearby air.'), show))
    + task('worked-balloon', t('ตัวอย่างพาทำ · ที่ระดับ 150 กม. เรียกได้สองชื่ออย่างไร?', 'Worked example · Why can one place at 150 km have two names?'),
      t('เครื่องมือที่ 150 กม. ตรวจพบไอออนและอิเล็กตรอนอิสระจำนวนมาก ใช้ข้อมูลนี้กับกราฟอุณหภูมิ ระบุชื่อบริเวณตามสองเกณฑ์และบอกหลักฐานของแต่ละชื่อ',
        'At 150 km, an instrument detects many ions and free electrons. Use this evidence and the temperature profile to name the region under both criteria and explain each name.'),
      t('จากกราฟ 150 กม. อยู่ในช่วงประมาณ 95–600 กม. ที่อุณหภูมิมีแนวโน้มเพิ่มขึ้น จึงอยู่ใน <strong>เทอร์โมสเฟียร์</strong> การตรวจพบไอออนและอิเล็กตรอนอิสระจำนวนมากบอกว่าจุดเดียวกันอยู่ใน <strong>ไอโอโนสเฟียร์</strong> ด้วย',
        'On the graph, 150 km lies in the approximately 95–600 km interval, where temperature tends to rise. It is in the <strong>thermosphere</strong>. The instrument also detects many ions and free electrons, so the same point is in the <strong>ionosphere</strong>.'), 18, { show })
    + p([link(source.ipst, t('สสวท. วิทยาศาสตร์ ม.1 เล่ม 2 · หน่วย 6', 'IPST Grade 7 Science, Book 2 · Unit 6')),
      link(source.composition, t('NASA · องค์ประกอบของแก๊ส', 'NASA · Gas composition')),
      link(source.boundaryLayer, t('NOAA · ชั้นขอบเขตบรรยากาศ', 'NOAA · Boundary layer'))].join(' · '));

  const reading = section('reading', t('อ่านก่อนเขียนตอบ', 'Read before writing'),
    p(t('สถานีสองแห่งศึกษาบรรยากาศ สถานีแรกส่งบอลลูนวัดอุณหภูมิ สถานีที่สองนับอิเล็กตรอนอิสระ เมื่อนำผลมาเขียนแผนภาพ เส้นแบ่งบริเวณที่ได้จึงอาจต่างกัน แม้ศึกษาบรรยากาศของโลกเดียวกัน',
      'Two stations study the atmosphere. One sends a balloon to measure temperature. The other counts free electrons. When their results are mapped, the boundaries may differ even though both stations study Earth’s atmosphere.')) +
    p('<strong>Word Bank</strong> · ' + t('แนวโน้มอุณหภูมิ · สัดส่วนแก๊ส · ไอออน · อิเล็กตรอนอิสระ',
      'temperature trend · gas proportion · ion · free electron')) +
    p('<strong>Sentence Bank</strong> · ' + t('หลักฐานที่ใช้คือ… จึงบอกได้ว่า…', 'The evidence is …, which shows that …')) +
    p(t('อธิบายสั้น ๆ ว่าทำไมเส้นแบ่งของสองสถานีจึงอาจอยู่คนละระดับ', 'Briefly explain why the stations might place their boundaries at different altitudes.')) +
    slot('reading-fills', t('สถานีทั้งสองวัดคนละสมบัติ จุดที่อุณหภูมิเปลี่ยนแนวโน้มกับบริเวณที่พบอิเล็กตรอนอิสระมากจึงอาจอยู่คนละระดับ',
      'They measure different properties. A change in temperature trend and a region rich in free electrons can occur at different heights.'), 11));

  const chargeTable = () => dataTable(t('ข้อมูลจำลองจากเครื่องมือที่จุดสำรวจเดียวกัน', 'Model measurements from one survey site'),
    [t('ความสูง (กม.)', 'Altitude (km)'), t('อุณหภูมิ (°C)', 'Temperature (°C)'), t('ดัชนีอิเล็กตรอนอิสระต่อปริมาตร', 'Free-electron index per volume')],
    [[t('ใกล้พื้น (ใช้อ้างอิง)', 'Near ground (reference)'), '—', '<1'], ['140', '480', '18'], ['160', '630', '42'], ['180', '740', '66']]);
  const practice = section('practice', t('เขียนคำตอบโดยใช้หลักฐาน', 'Write answers using evidence'),
    `<div class="profile" data-guide-anchor="practice-temperature" data-print-keep>${profile()}<div>${task('practice-1', t('1. บอลลูนกำลังผ่านชั้นไหน?', '1. Which layer is the balloon crossing?'),
      t('บอลลูนส่งข้อมูลขณะไต่จาก 15 ถึง 35 กม. ใช้กราฟระบุชื่อชั้น บอกแนวโน้มอุณหภูมิ และอธิบายบทบาทสำคัญของโอโซนในชั้นนี้',
        'A balloon measures air as it climbs from 15 to 35 km. Use the graph to name the layer, describe the temperature trend and explain the role of ozone in this layer.'),
      t('15–35 กม. อยู่ในช่วง 11–48 กม. จึงเป็น <strong>สตราโตสเฟียร์</strong> เส้นกราฟในชั้นนี้แสดงอุณหภูมิเพิ่มเมื่อสูงขึ้น และโอโซนช่วยดูดกลืนรังสีอัลตราไวโอเลตจากดวงอาทิตย์ ทำให้รังสีส่วนหนึ่งไปไม่ถึงพื้นโลก',
        '15–35 km falls within 11–48 km, in the <strong>stratosphere</strong>. The curve shows temperature rising with height. Ozone absorbs ultraviolet radiation from the Sun, reducing the amount that reaches the ground.'), 25)}</div></div>`
    + task('practice-2', t('2. สัดส่วนเท่ากัน ได้แก๊สเท่ากันไหม?', '2. Do equal proportions give equal amounts of gas?'),
      t('ในปริมาตรเท่ากัน ใกล้พื้นหรือที่ 10 กม. มีโมเลกุล O₂ มากกว่า เพราะอะไร? จากนั้นเปรียบเทียบองค์ประกอบที่ 10 กับ 240 กม. บอกว่าตัวอย่างใดแสดงลักษณะของเฮเทอโรสเฟียร์ พร้อมข้อมูลที่ใช้ตัดสิน',
        'Which equal-volume sample has more O₂ molecules, near the ground or at 10 km? Explain. Then compare 10 and 240 km. Which shows the heterosphere? Use data from the table.'),
      t('ใกล้พื้นมีโมเลกุล O₂ มากกว่า เพราะโมเลกุลอากาศรวมมากกว่า (100 เทียบกับ 33) ขณะที่สัดส่วน O₂ เท่ากันที่ 21% ส่วนที่ <strong>240 กม.</strong> เป็นตัวอย่างของเฮเทอโรสเฟียร์ เห็นได้จากสัดส่วน O₂ ลดจาก 21% เหลือ 3% และออกซิเจนอะตอมเดี่ยวเพิ่มจากน้อยกว่า 1% เป็น 62%',
        'Both samples have 21% O₂. The sample near the ground has more molecules overall (100 versus 33), so it has more O₂ molecules. At <strong>240 km</strong> the O₂ proportion drops from 21% to 3% and atomic oxygen rises from under 1% to 62%, illustrating the heterosphere.'), 25, { before: sampleTable(true) })
    + task('practice-3', t('3. ที่ 160 กม. ใช้สองเกณฑ์แล้วตอบอย่างไร?', '3. What do two criteria tell us at 160 km?'),
      t('ใช้กราฟในข้อ 1 และตารางนี้ เขียนอธิบายว่าทำไมตำแหน่ง 160 กม. จึงเป็นเทอร์โมสเฟียร์และอยู่ในไอโอโนสเฟียร์ด้วย อ้างข้อมูลอย่างน้อยหนึ่งอย่างสำหรับแต่ละชื่อ ในตาราง ค่าดัชนียิ่งสูงหมายถึงพบอิเล็กตรอนอิสระยิ่งมาก',
        'Use the graph in Question 1 and this table to explain why 160 km is in both the thermosphere and the ionosphere. Cite evidence for each. A higher index means more free electrons per volume.'),
      t('กราฟให้ 160 กม. อยู่ในช่วง 95–600 กม. ที่อุณหภูมิเพิ่มขึ้นเมื่อสูงขึ้น และตารางแสดงแนวโน้มเดียวกันจาก 480 เป็น 740 °C จึงเป็น <strong>เทอร์โมสเฟียร์</strong> ณ จุดเดียวกัน ดัชนีอิเล็กตรอนอิสระเป็น 42 สูงกว่าค่าใกล้พื้นซึ่งต่ำกว่า 1 มาก จึงอยู่ใน <strong>ไอโอโนสเฟียร์</strong> ด้วย',
        '160 km lies in the 95–600 km interval where temperature rises, from 480 to 740 °C in the table. This places it in the <strong>thermosphere</strong>. Its free-electron index is 42, far above the near-ground value of less than 1, so it is in the <strong>ionosphere</strong> too.'), 23, { before: chargeTable() })
    + task('practice-4', t('4. พื้นดินอุ่นแล้วอากาศข้างบนเปลี่ยนอย่างไร?', '4. What happens to the air above warming ground?'),
      t('ช่วงสายหลังแดดออก นักเรียนวัดว่าอากาศติดพื้นอุ่นขึ้นและเห็นควันลอยขึ้นไปปะปนกับอากาศด้านบน เขียนอธิบายตั้งแต่พื้นรับความร้อนจนถึงการผสมของอากาศ ระบุชื่อบริเวณที่พื้นมีผลโดยตรง',
        'In the morning the ground warms and smoke rises into the air above. Explain how heating the ground causes the air to mix. Name the region directly affected by the surface.'),
      t('พื้นดินรับพลังงานจากแสงอาทิตย์แล้วถ่ายเทความร้อนให้อากาศติดพื้น อากาศอุ่นลอยขึ้น พาควันไปผสมกับอากาศด้านบน บริเวณล่างของโทรโพสเฟียร์ที่พื้นดินมีอิทธิพลโดยตรงเรียกว่า <strong>ชั้นขอบเขตบรรยากาศ</strong>',
        'Sunlight warms the ground, which heats the air next to it. Warm air rises and carries smoke into the air above, where it mixes. This occurs in the <strong>atmospheric boundary layer</strong>.'), 20));

  const recall = section('recall', 'Knowledge Recall',
    task('recall-1', t('ทวนจากความจำด้วยคำของตัวเอง', 'Write from memory in your own words'),
      t('ถ้าจะแบ่งบรรยากาศตามอุณหภูมิ องค์ประกอบของแก๊ส และสมบัติทางไฟฟ้า แต่ละเกณฑ์ต้องดูข้อมูลอะไร? สำหรับเกณฑ์อุณหภูมิ ให้ยกตัวอย่างสองช่วงที่อุณหภูมิเปลี่ยนคนละทาง แล้วอธิบายสั้น ๆ ว่าทำไมตำแหน่งเดียวจึงมีชื่อได้มากกว่าหนึ่งชื่อ',
        'Which evidence is used to classify the atmosphere by temperature, gas composition and electrical properties? Give two examples of layers with opposite temperature trends. Then explain why one location can have more than one name.'),
      t('เกณฑ์อุณหภูมิดูแนวโน้มอุณหภูมิเมื่อสูงขึ้น เช่น โทรโพสเฟียร์ลดลงและสตราโตสเฟียร์เพิ่มขึ้น เกณฑ์องค์ประกอบดูสัดส่วนแก๊สหลัก ส่วนเกณฑ์ทางไฟฟ้าดูการพบไอออนและอิเล็กตรอนอิสระ ตำแหน่งเดียวมีข้อมูลครบหลายสมบัติ จึงจัดอยู่ในบริเวณที่ซ้อนกันได้',
        'The temperature criterion uses temperature trends with height, such as falling in the troposphere and rising in the stratosphere. Composition uses the proportions of the major gases. Electrical properties use the presence of ions and free electrons. One location can meet criteria for overlapping regions.'), 30)
    + task('recall-2', t('จากพื้นโลกถึงอากาศด้านบน', 'From the ground to the air above'),
      t('ยกตัวอย่างหนึ่งอย่างว่าพื้นโลกมีผลต่ออากาศใกล้พื้นอย่างไร แล้วเขียนชื่อบริเวณที่ได้รับอิทธิพลโดยตรง',
        'Give one example of how the surface affects nearby air, then name the region directly influenced by the surface.'),
      t('เช่น พื้นที่อุ่นจากแดดถ่ายเทความร้อนให้อากาศติดพื้น อากาศอุ่นลอยขึ้นและผสมกับอากาศรอบ ๆ ในชั้นขอบเขตบรรยากาศ',
        'For example, sun-warmed ground transfers heat to nearby air. Warm air rises and mixes with surrounding air in the atmospheric boundary layer.'), 18));
  return `<div lang="${lang}" data-content-lang="${lang}"${lang === 'en' ? ' hidden' : ''}>
    <header><h1>${title} · ${t(...topic)}</h1><p class="identity">${t('ชื่อ', 'Name')} <span></span> ${t('ห้อง', 'Class')} <span></span></p>
    <nav data-no-print>${link(bank, t('กลับหัวข้อ', 'Back to topic'))} · ${link(bank + '/' + (isExit ? 'classroom-note' : 'exit-ticket-revision'), isExit ? 'Classroom Note' : 'Exit Ticket Revision')}
    ${isExit ? ` · <a href="#${lang}-notes">Revision Notes</a> · <a href="#${lang}-recall">Knowledge Recall</a>` : ''}</nav></header>
    ${isExit
      ? `<div data-print-zone="problem">${reading + practice}</div>
         <div id="${lang}-notes" data-print-zone="learning"><h2>Revision Notes</h2>${note(true)}</div>
         <div id="${lang}-recall" data-print-zone="recall">${recall}</div>`
      : note(false)}
    </div>`;
}

for (const kind of ['classroom-note', 'exit-ticket-revision']) {
  const isExit = kind === 'exit-ticket-revision';
  const title = isExit ? 'Exit Ticket Revision' : 'Classroom Note';
  writeFileSync(new URL(`layers-${kind}.html`, target), `<!doctype html>
<html lang="th" data-learning-html data-learning-sheet="1" data-sheet-answer-toolbar="window"
  data-print-blank-sizing="preset" data-print-page-style="paired-worksheet" data-print-section="6.1"
  data-print-subject-th="วิทยาศาสตร์ ม.1" data-print-subject-en="Grade 7 Science"
  data-print-chapter-th="กระบวนการเปลี่ยนแปลงลมฟ้าอากาศ" data-print-chapter-en="Changes in Weather"
  data-print-topic-th="${topic[0]}" data-print-topic-en="${topic[1]}" data-print-work-th="${title}" data-print-work-en="${title}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ${topic.join(' | ')}</title>
<link rel="stylesheet" href="../../../shared/learning-sheet.css">
<style>${css}</style>
</head>
<body><main>${sheet('th', isExit)}${sheet('en', isExit)}</main></body>
</html>
`);
}
