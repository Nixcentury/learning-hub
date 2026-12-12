import { readFileSync, writeFileSync } from 'node:fs';

const target = new URL('../../../../public/content/lower-science/atmosphere/', import.meta.url);
const css = readFileSync(new URL('./sheet.css', import.meta.url), 'utf8');
const bank = '../../../#lower-science/bank/b-3bab4b99982ceb89815c67d8';
const topic = ['ชั้นบรรยากาศของโลก', "Layers of Earth's Atmosphere"];
const source = {
  dltv: 'https://dltv.ac.th/utils/files/download/204612',
  nasa: 'https://svs.gsfc.nasa.gov/12960/',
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
  const task = (id, label, question, answer, height, show = false) =>
    `<article class="task" data-guide-anchor="${id}" data-print-keep><h3>${label}</h3>${p(question)}${show ? p(answer) : slot(id, answer, height)}</article>`;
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
  const worked = (show) => task('worked-balloon', t('ตัวอย่างพาทำ · บอลลูนที่ 25 กม.', 'Worked example · a balloon at 25 km'),
    t('บอลลูนตรวจอากาศลอยอยู่ที่ 25 กม. ตามแผนภาพ บอลลูนอยู่ชั้นใด และอุณหภูมิโดยรวมเปลี่ยนอย่างไรเมื่อสูงขึ้นในชั้นนั้น?',
      'A weather balloon is at 25 km. Use the profile to name the layer and describe how temperature generally changes with height there.'),
    t('25 กม. อยู่ระหว่าง 11–48 กม. จึงอยู่ในสตราโตสเฟียร์ เส้นอุณหภูมิจาก −52 °C ไป −3 °C แสดงแนวโน้มเพิ่มขึ้น',
      '25 km lies between 11 and 48 km, in the stratosphere. The curve rises in temperature from −52 °C to −3 °C.'), 14, show);

  const note = (show) =>
    section('temperature-profile', t('ยิ่งสูงยิ่งเย็นทุกช่วงไหม?', 'Does it get colder at every higher altitude?'),
      `<div class="profile" data-print-keep>${profile()}<div>${p(t('ไล่เส้นม่วงจากพื้นโลกขึ้นไป บอกว่าช่วงไหนอุณหภูมิลดหรือเพิ่ม แล้วชี้ตำแหน่งที่แนวโน้มเปลี่ยน',
        'Trace the purple curve upwards from the ground. Identify where temperature falls or rises and point out changes in trend.'))}
        ${p(t('นักวิทยาศาสตร์ใช้การเปลี่ยนแปลงอุณหภูมิตามความสูงเป็นเกณฑ์หลักเกณฑ์หนึ่งในการแบ่งชั้น รอยต่อที่เห็นเป็นค่าประมาณตามแผนภาพ',
          'Scientists use the change in temperature with altitude as one main criterion for dividing the atmosphere. The boundaries shown are approximate.'))}
        ${worked(show)}</div></div>`)
    + section('five-layers', t('ห้าชั้นจากพื้นโลกสู่อวกาศ', 'Five layers from the ground to space'), table())
    + section('criteria', t('เปลี่ยนเกณฑ์ ชื่อบริเวณก็เปลี่ยนได้', 'Different criteria give different regions'),
      p(t('<strong>องค์ประกอบของแก๊ส</strong> โฮโมสเฟียร์เป็นช่วงที่แก๊สหลักผสมกันดี เหนือขึ้นไปในเฮเทอโรสเฟียร์สัดส่วนแก๊สเปลี่ยนตามความสูงมากขึ้น สัดส่วนออกซิเจนใกล้เคียงเดิมก็อยู่ร่วมกับอากาศที่เบาบางลงได้',
        '<strong>Gas composition</strong> Major gases are well mixed in the homosphere. In the heterosphere above it, proportions vary more with altitude. Air can become less dense while the oxygen proportion stays nearly the same.')) +
      p(t('<strong>อนุภาคมีประจุ</strong> ไอโอโนสเฟียร์เป็นบริเวณที่มีไอออนและอิเล็กตรอนอิสระ จึงซ้อนทับชั้นที่แบ่งตามอุณหภูมิได้',
        '<strong>Charged particles</strong> The ionosphere contains ions and free electrons. It overlaps layers defined by temperature.')) +
      ionosphere() +
      p(link(source.ipst, t('สสวท. วิทยาศาสตร์ ม.1 เล่ม 2 · หน่วย 6', 'IPST Grade 7 Science, Book 2 · Unit 6'))));

  const reading = section('reading', t('ทวนคำก่อนอ่านข้อมูล', 'Recall terms before reading the data'),
    p(t('เรียงชื่อชั้นจากพื้นโลกขึ้นไป',
      'Put the layers in order from Earth’s surface upwards.')) +
    p('<strong>Word Bank</strong> · ' + [2, 4, 0, 3, 1].map(i => t(...layers[i][0])).join(' · ')) +
    slot('reading-fills', layers.map(([name]) => t(...name)).join(' → '), 12));
  const practice = section('practice', t('ใช้หลักฐานจากรูปและข้อมูล', 'Use evidence from figures and data'),
    `<div class="profile" data-print-keep>${profile()}<div>${task('practice-1', t('1. ช่วงไหนเย็นลง', '1. Where does the air cool?'),
      t('ระบุสองช่วงความสูงที่อุณหภูมิลดลงเมื่อสูงขึ้น พร้อมชื่อชั้น ใช้จุดกำกับในรูปเป็นหลักฐาน',
        'Identify two altitude intervals where temperature falls with height. Name both layers and use the labels as evidence.'),
      t('0–11 กม. คือโทรโพสเฟียร์ เส้นม่วงเคลื่อนไปทางอุณหภูมิต่ำลง ส่วน 48–95 กม. คือมีโซสเฟียร์ อุณหภูมิลดจาก −3 °C เป็น −93 °C',
        '0–11 km is the troposphere: the curve moves toward lower temperature. 48–95 km is the mesosphere: temperature falls from −3 °C to −93 °C.'), 20)}
    ${task('practice-2', t('2. เทียบหลักฐานสองช่วง', '2. Compare two intervals'),
      t('จรวดเก็บข้อมูลที่ 40 กม. และ 150 กม. ระบุชื่อชั้นทั้งสองตำแหน่ง แล้วอธิบายว่าทำไมข้อมูลว่า “อุณหภูมิเพิ่มเมื่อสูงขึ้น” อย่างเดียวจึงแยกตำแหน่งทั้งสองไม่ได้',
        'A rocket samples at 40 km and 150 km. Name each layer and explain why a rising temperature trend by itself cannot distinguish the two locations.'),
      t('40 กม. อยู่ระหว่าง 11–48 กม. เป็นสตราโตสเฟียร์ และ 150 กม. อยู่ระหว่าง 95–600 กม. เป็นเทอร์โมสเฟียร์ ทั้งสองชั้นมีแนวโน้มอุณหภูมิเพิ่ม จึงต้องใช้ความสูงประกอบ',
        '40 km lies within 11–48 km, in the stratosphere. 150 km lies within 95–600 km, in the thermosphere. Both have a rising temperature trend, so the altitude is needed.'), 21)}</div></div>`
    + task('practice-3', t('3. จุดเดียว สองเกณฑ์', '3. One location, two criteria'),
      t('เครื่องมือที่ 150 กม. ตรวจพบไอออนและอิเล็กตรอนอิสระจำนวนมาก ให้ใช้ข้อ 2 และข้อมูลนี้อธิบายว่าจุดเดียวอยู่ในเทอร์โมสเฟียร์และไอโอโนสเฟียร์พร้อมกันได้อย่างไร',
        'At 150 km, an instrument detects many ions and free electrons. Use Question 2 and this evidence to explain how the same location can be in the thermosphere and ionosphere.'),
      t('ตำแหน่ง 150 กม. อยู่ในเทอร์โมสเฟียร์ตามเกณฑ์อุณหภูมิ ส่วนการพบไอออนและอิเล็กตรอนอิสระบ่งชี้ไอโอโนสเฟียร์ตามเกณฑ์อนุภาคมีประจุ',
        'At 150 km the temperature-based layer is the thermosphere. Ions and free electrons identify the ionosphere by the charged-particle criterion.'), 17)
    + task('practice-4', t('4. สัดส่วนเท่ากัน แต่อากาศต่างกัน', '4. Same proportion, different air'),
      t('ตัวอย่างอากาศแห้งขนาด 1 ลิตรใกล้พื้นโลกและที่ 5 กม. มีออกซิเจนราว 21% ทั้งคู่ แต่ที่ 5 กม. อากาศเบาบางกว่า ตัวอย่างใดมีโมเลกุลออกซิเจนมากกว่า เพราะอะไร?',
        'One-litre dry-air samples near the ground and at 5 km both contain about 21% oxygen. The air at 5 km is less dense. Which sample contains more oxygen molecules and why?'),
      t('ตัวอย่างใกล้พื้นโลกมีโมเลกุลอากาศรวมมากกว่าในปริมาตรเท่ากัน สัดส่วนออกซิเจนใกล้กัน จึงมีโมเลกุลออกซิเจนมากกว่า',
        'The near-ground sample contains more total air molecules in the same volume. The oxygen proportions are similar, so it contains more oxygen molecules.'), 17));
  const recall = section('recall', 'Knowledge Recall',
    task('recall-1', t('ทวนจากความจำ', 'Recall from memory'),
      t('เลือกสองชั้น เขียนปรากฏการณ์หรือประโยชน์เด่นชั้นละหนึ่งอย่าง',
        'Choose two layers and write one feature or benefit for each.'),
      t('ตัวอย่าง โทรโพสเฟียร์มีลมฟ้าอากาศส่วนใหญ่ สตราโตสเฟียร์มีโอโซนดูดกลืน UV',
        'For example, most weather occurs in the troposphere. Ozone absorbs UV in the stratosphere.'), 13));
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
