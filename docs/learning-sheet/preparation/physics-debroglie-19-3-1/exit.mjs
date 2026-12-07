import {constants, electronPanels, fieldDiagram} from './classroom.mjs';
const r = String.raw;

export function reading(kit) {
  const {t, notes, p, group, slot, math} = kit;
  const wordList = t(['พลังงานจลน์','แถบสลับเข้ม–จาง','ขนาดโมเมนตัม','จุดเดียว','วงโคจร'],
    ['kinetic energy','alternating dense and sparse bands','momentum magnitude','a single dot','an orbit']);
  const sentences = t([
    'ลายแถบที่เกิดขึ้นเป็นหลักฐานว่าอิเล็กตรอนแสดงสมบัติคลื่นได้',
    'เราจึงสังเกตการเลี้ยวเบนของลูกบอลได้ยากในชีวิตประจำวัน',
    'อิเล็กตรอนแต่ละตัวตกบนฉากเป็นแถบสว่างหนึ่งแถบ',
  ],[
    'The fringes are evidence that electrons can show wave behaviour.',
    'This makes diffraction of a ball hard to observe in everyday life.',
    'Each electron reaches the screen as one bright band.',
  ]);
  const gap = id => `<span class="gap" aria-label="${t('ช่อง','Blank')} ${id}">(${id}) _________</span>`;
  const sentenceGap = id => `<span class="gap gap-wide" aria-label="${t('ช่อง','Blank')} ${id}">(${id})</span>`;
  const passage = fills => (
    p(t('ในการทดลองคอมป์ตัน โฟตอนชนและส่งโมเมนตัมให้อิเล็กตรอน จึงเห็นสมบัติอนุภาคของแสง แล้วอิเล็กตรอนแสดงสมบัติคลื่นได้ไหม?',
      'In Compton scattering, a photon transfers momentum to an electron in a collision, showing the particle behaviour of light. Can electrons show wave behaviour?')) +
    p(t('เมื่อยิงอิเล็กตรอนผ่านสลิตคู่ทีละตัว ฉากบันทึก ' + fills.W1 + ' ต่อการตรวจพบหนึ่งครั้ง เมื่อสะสมหลายจุดจะเห็น ' + fills.W2 + ' ' + fills.S1,
      'Send electrons through a double slit one at a time. The screen records ' + fills.W1 + ' per detection. Many detections form ' + fills.W2 + '. ' + fills.S1)) +
    p(t('เดอบรอยล์ให้ ' + math(r`\lambda=h/p`) + ' โดย ' + math('p') + ' คือ ' + fills.W3 + ' อนุภาคที่มีโมเมนตัมมากมีความยาวคลื่นสั้น ลูกบอลมีความยาวคลื่นสั้นมากเมื่อเทียบกับช่องเปิดทั่วไป ' + fills.S2,
      'De Broglie gives ' + math(r`\lambda=h/p`) + ', where ' + math('p') + ' is the ' + fills.W3 + '. Greater momentum gives a shorter wavelength. A ball’s wavelength is tiny compared with everyday openings. ' + fills.S2))
  );
  const filled = passage({W1: '<strong>' + wordList[3] + '</strong>', W2: '<strong>' + wordList[1] + '</strong>',
    W3: '<strong>' + wordList[2] + '</strong>', S1: '<strong>' + sentences[0] + '</strong>',
    S2: '<strong>' + sentences[1] + '</strong>'});
  const blank = passage({W1:gap('W1'), W2:gap('W2'), W3:gap('W3'), S1:sentenceGap('S1'), S2:sentenceGap('S2')});
  const list = choices => '<ol>' + choices.map(item => '<li>' + item + '</li>').join('') + '</ol>';
  return group('reading',t('สรุปเติมคำ · จากภาพทดลองสู่สมการเดอบรอยล์','Review · From experiments to the de Broglie equation'),
    electronPanels(kit) +
    p(t('ใช้คำใน Word Bank เติม W1–W3 และใช้ประโยคใน Sentence Bank เติม S1–S2 แต่ละช่องใช้คำหรือประโยคที่เหมาะสมที่สุดหนึ่งรายการ',
      'Use the Word Bank for W1–W3 and the Sentence Bank for S1–S2. Choose the best item for each blank.')) +
    '<div class="banks" data-print-keep><section><h3>Word Bank</h3>' + list(wordList) +
    '</section><section><h3>Sentence Bank</h3>' + list(sentences) + '</section></div>' +
    (notes ? filled : '<div class="reading-passage" data-print-keep>' + slot('reading-fills',filled,0,blank) + '</div>'));
}

const ipst = 'https://www.scimath.org/ebook-physics/item/11559-6-6';
export function practice(kit) {
  const {t, task, worked, group, link, p} = kit;
  const reference = (th, en) => '<p class="source">' + link(ipst, t(th,en)) + '</p>';
  return group('practice',t('โจทย์ฝึกอิง สสวท.','Practice based on IPST skills'), constants(kit) +
    task('practice-1',t('ข้อ 1 · ย้อนหามวลและแปลงหน่วย','Question 1 · Finding mass and converting units'),
      t('แมลงตัวหนึ่งบินด้วยอัตราเร็ว 0.360 km/h แบบจำลองให้ความยาวคลื่นเดอบรอยล์ของแมลงเป็น 2.00 × 10⁻²⁷ m จงหามวลของแมลงเป็นมิลลิกรัม',
        'An insect flies at 0.360 km/h. Its modelled de Broglie wavelength is 2.00 × 10⁻²⁷ m. Find the insect’s mass in milligrams.'),
      worked(t('แปลงอัตราเร็วเป็น m/s ก่อน แล้วจัดสมการ (1) ร่วมกับ p = mv ให้เหลือมวล',
        'Convert the speed to m/s. Rearrange equation (1) using p = mv to isolate the mass.'),[
        r`v&=(0.360\,\mathrm{km/h})\frac{1000\,\mathrm m}{1\,\mathrm{km}}\frac{1\,\mathrm h}{3600\,\mathrm s}`,
        r`&=0.100\,\mathrm{m/s}`,
        r`\lambda&=\frac{h}{mv}`,
        r`m&=\frac{h}{\lambda v}`,
        r`&=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{(2.00\times10^{-27}\,\mathrm m)(0.100\,\mathrm{m/s})}`,
        r`&\approx3.31\times10^{-6}\,\mathrm{kg}`,
        r`&\approx(3.31\times10^{-6}\,\mathrm{kg})\frac{10^6\,\mathrm{mg}}{1\,\mathrm{kg}}`,
        r`&\approx3.31\,\mathrm{mg}`,
      ],t('แมลงมีมวล 3.31 มิลลิกรัม','The insect has a mass of 3.31 mg.')),
      {height:22, check:'3.31 mg',extra:reference('อิงแบบฝึกหัด 19.3 ข้อ 3 · หน้า 103','Based on Exercise 19.3, Q3 · p. 103')}) +
    task('practice-2',t('ข้อ 2 · ทิศสนามและอัตราส่วน','Question 2 · Field direction and wavelength ratio'),
      t('อิเล็กตรอนกำลังเคลื่อนไปทางขวาในสนามไฟฟ้าสม่ำเสมอที่ชี้ไปทางขวา จงระบุทิศแรงและอธิบายว่าความยาวคลื่นเดอบรอยล์เปลี่ยนอย่างไรขณะที่ยังเคลื่อนไปขวา ถ้าพลังงานจลน์เหลือหนึ่งในสี่ของค่าเริ่มต้น ความยาวคลื่นจะเป็นกี่เท่าของค่าเริ่มต้น?',
        'An electron moves right in a uniform electric field that also points right. State the force direction and explain how the de Broglie wavelength changes while the electron still moves right. What is the wavelength ratio if its kinetic energy falls to one quarter of its initial value?'),
      worked(t('แรงชี้ซ้ายเพราะอิเล็กตรอนมีประจุลบ ขณะที่ยังเคลื่อนไปขวา แรงจึงสวนการเคลื่อนที่และลดพลังงานจลน์',
        'The force points left because the electron has negative charge. While the electron still moves right, the force opposes its motion and reduces its kinetic energy.'),[
        r`\vec F &= -e\vec E`,
        r`\frac{p_f}{p_i}&=\frac{\sqrt{2m_eK_f}}{\sqrt{2m_eK_i}}`,
        r`&=\sqrt{\frac{K_f}{K_i}}`,
        r`&=\sqrt{\frac14}`,
        r`&=\frac12`,
        r`\frac{\lambda_f}{\lambda_i}&=\frac{h/p_f}{h/p_i}`,
        r`&=\frac{p_i}{p_f}`,
        r`&=2`,
      ],t('โมเมนตัมลดลงครึ่งหนึ่ง ความยาวคลื่นจึงเพิ่มเป็น 2 เท่า',
        'The momentum magnitude halves, so the wavelength doubles.')),
      {height:24, check:t('2 เท่าของค่าเริ่มต้น','2 times the initial value'),
        extra:fieldDiagram(kit) + reference('อิงคำถามท้ายบท 19 ข้อ 9 · หน้า 106','Based on Chapter 19 Questions, Q9 · p. 106')}) +
    task('practice-3',t('ข้อ 3 · ความยาวคลื่นเท่ากัน พลังงานเป็นเท่าไร','Question 3 · Comparing energy at equal wavelengths'),
      t('ในการทดลองหนึ่ง ลำโฟตอนและลำอิเล็กตรอนมีความยาวคลื่นเท่ากันที่ 0.300 nm จงหาขนาดโมเมนตัมของแต่ละชนิด แล้วหาพลังงานของโฟตอนและพลังงานจลน์ของอิเล็กตรอน',
        'A photon beam and an electron beam have the same wavelength, 0.300 nm. Find their momentum magnitudes, then the photon energy and the electron kinetic energy.'),
      worked(t('ความยาวคลื่นเท่ากันให้ p เท่ากัน จากนั้นใช้ความสัมพันธ์พลังงานของแต่ละชนิด',
        'Equal wavelengths give equal momentum magnitudes. Then apply the energy relation for each particle.'),[
        r`p&=\frac{h}{\lambda}`,
        r`&=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{0.300\times10^{-9}\,\mathrm m}`,
        r`&\approx2.21\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`E_\gamma&=pc`,
        r`&=\frac{hc}{\lambda}`,
        r`&=\frac{(6.626\times10^{-34}\,\mathrm{J\,s})(2.998\times10^8\,\mathrm{m/s})}{0.300\times10^{-9}\,\mathrm m}`,
        r`&\approx6.62\times10^{-16}\,\mathrm J`,
        r`&\approx\frac{6.62\times10^{-16}}{1.602\times10^{-19}}\,\mathrm{eV}`,
        r`&\approx4.13\times10^3\,\mathrm{eV}`,
        r`K_e&=\frac{p^2}{2m_e}`,
        r`&\approx\frac{(2.21\times10^{-24})^2}{2(9.11\times10^{-31})}\,\mathrm J`,
        r`&\approx2.68\times10^{-18}\,\mathrm J`,
        r`&\approx\frac{2.68\times10^{-18}}{1.602\times10^{-19}}\,\mathrm{eV}`,
        r`&\approx16.7\,\mathrm{eV}`,
      ],t('โฟตอนมีพลังงาน 4.13 keV และอิเล็กตรอนมีพลังงานจลน์ 16.7 eV',
        'The photon energy is 4.13 keV and the electron kinetic energy is 16.7 eV.')),
      {height:25, check:'2.21 × 10⁻²⁴ kg·m/s · 4.13 keV · 16.7 eV',
        extra:reference('อิงปัญหาท้ายบท 19 ข้อ 17 · หน้า 109','Based on Chapter 19 Problems, Q17 · p. 109')}) +
    task('practice-4',t('ข้อ 4 · ต่างมวลและต่างแรงดันเร่ง','Question 4 · Different masses and accelerating voltages'),
      t('ในหลอดสองหลอด นักเรียนเร่งอิเล็กตรอนจากหยุดนิ่งด้วยความต่างศักย์ขนาด 100 V และเร่งโปรตอนจากหยุดนิ่งด้วยความต่างศักย์ขนาด 200 V จงระบุว่าชนิดใดมีพลังงานจลน์สูงกว่า และหาว่าความยาวคลื่นเดอบรอยล์ของอิเล็กตรอนเป็นกี่เท่าของโปรตอน',
        'In separate tubes, a student accelerates an electron from rest through 100 V and a proton from rest through 200 V. Which particle has greater kinetic energy? Find the electron-to-proton de Broglie wavelength ratio.'),
      worked(t('ทั้งสองมีขนาดประจุเดียวกัน ใช้ K = eU และคำนวณอัตราส่วนโดยใช้สมการ (1) และ (2)',
        'Both charge magnitudes equal e. Use K = eU, then take the ratio using equations (1) and (2).'),[
        r`K_e&=100\,\mathrm{eV}`,
        r`K_p&=200\,\mathrm{eV}`,
        r`\frac{\lambda_e}{\lambda_p}&=\frac{p_p}{p_e}`,
        r`&=\sqrt{\frac{2m_pK_p}{2m_eK_e}}`,
        r`&=\sqrt{\frac{(1.67\times10^{-27}\,\mathrm{kg})(200\,\mathrm{eV})}
          {(9.11\times10^{-31}\,\mathrm{kg})(100\,\mathrm{eV})}}`,
        r`&\approx60.55`,
      ],t('โปรตอนมีพลังงานจลน์สูงกว่า ส่วนความยาวคลื่นของอิเล็กตรอนเป็นประมาณ 60.55 เท่าของโปรตอน',
        'The proton has greater kinetic energy. The electron wavelength is about 60.55 times the proton wavelength.')),
      {height:23, check:t('โปรตอน · อัตราส่วนประมาณ 60.55','Proton · ratio ≈ 60.55'),
        extra:reference('อิงปัญหาท้าทายท้ายบท 19 ข้อ 25 · หน้า 110','Based on Chapter 19 Challenge Problems, Q25 · p. 110')}));
}

export function exams({t, math, link, task, worked, group, p}) {
  const origin = (url, desc) => '<p class="source">' + link(url, desc) + '</p>';
  const choices = (items, stacked = false) => `<ol class="exam-choices${stacked ? ' stacked' : ''}">${items.map((item, i)=>`<li>${i + 1}. ${math(item)}</li>`).join('')}</ol>`;
  return group('a-level',t('ข้อสอบ A-Level ฟิสิกส์ย้อนหลัง','Past A-Level Physics questions'),
    t('แสดงวิธีทำก่อนตรวจเฉลย','Show your working before revealing the answer.') +
    task('a-level-2567-30','A-Level ' + t('2567 ข้อ 30 · ฉบับรวบรวม','2024 (2567) Q30 · compiled version'),
      t('จงหาอัตราส่วนความยาวคลื่นเดอบรอยล์ของนิวตรอนที่เคลื่อนที่ด้วยความเร็ว 3.0 × 10⁵ m/s ต่อความยาวคลื่นของนิวตรอนที่มีความเร็ว 1.2 × 10⁵ m/s',
        'Find the ratio of the de Broglie wavelength of a neutron moving at 3.0 × 10⁵ m/s to that of a neutron moving at 1.2 × 10⁵ m/s.'),
      worked(t('นิวตรอนทั้งสองมีมวลเท่ากัน ใช้สมการ (1) และ p = mv วางตัวเศษตามลำดับในคำถาม',
        'Both neutrons have the same mass. Use equation (1) and p = mv, keeping the numerator in the order asked.'),[
        r`\frac{\lambda_1}{\lambda_2}&=\frac{h/(mv_1)}{h/(mv_2)}=\frac{v_2}{v_1}
          =\frac{1.2\times10^5\,\mathrm{m/s}}{3.0\times10^5\,\mathrm{m/s}}=0.40`,
      ],t('ตอบ 0.40 อัตราส่วนต่ำกว่า 1 เพราะโจทย์ให้ความยาวคลื่นของนิวตรอนที่เร็วกว่าอยู่ในตัวเศษ',
        'The answer is 0.40. The numerator is the wavelength of the faster neutron, so the ratio is below 1.')),
      {height:17,extra:origin('https://www.physicsfarm.org/wp-content/uploads/2025/01/A-level-67-part-1-2.pdf#page=16',
        t('ฉบับรวบรวม · หน้า 16','Compiled version · p. 16'))}) +
    task('a-level-2568-23','A-Level ' + t('2568 ข้อ 23 · ชุด 1','2025 (2568) Q23 · Set 1'),
      t('อนุภาคมวล ' + math('m') + ' มีพลังงานจลน์ ' + math('K') + ' มีความยาวคลื่นเดอบรอยล์ ' + math(r`\lambda`) +
        ' ต่อมาอนุภาคมีพลังงานจลน์เพิ่มขึ้นเป็น ' + math('3K') + '<br><strong>คำถาม</strong> ความยาวคลื่นเดอบรอยล์ของอนุภาคนี้จะเป็นเท่าใด',
        'A particle of mass ' + math('m') + ' has kinetic energy ' + math('K') + ' and de Broglie wavelength ' + math(r`\lambda`) +
        '. Its kinetic energy then increases to ' + math('3K') + '. What is its new de Broglie wavelength?'),
      worked(t('อนุภาคเป็นตัวเดิมจึงตัดมวลได้เมื่อเทียบโมเมนตัมจากสมการ (2)',
        'The mass is the same in both states and cancels in the momentum ratio from equation (2).'),[
        r`\frac{p_f}{p_i}&=\frac{\sqrt{2m(3K)}}{\sqrt{2mK}}=\sqrt3`,
        r`\lambda_f&=\frac{h}{p_f}=\frac{1}{\sqrt3}\frac{h}{p_i}=\frac{\lambda}{\sqrt3}`,
      ],t('ตอบตัวเลือก 3 พลังงานจลน์เพิ่มเป็น 3 เท่า ขนาดโมเมนตัมเพิ่มเป็น √3 เท่า',
        'Choice 3 is correct. Tripling kinetic energy increases momentum magnitude by a factor of √3.')),
      {height:19,extra:choices([r`3\lambda`,r`\sqrt3\lambda`,r`\frac{\lambda}{\sqrt3}`,r`\frac{K\lambda}{m}`,r`\frac{3K\lambda}{m}`]) +
        origin('https://assets.mytcas.com/68/answer/tcas68-phy-a-level.pdf#page=19','MyTCAS · Set 1 · p. 19')}) +
    task('a-level-2566-24','A-Level ' + t('2566 ข้อ 24','2023 (2566) Q24'),
      t('อนุภาค A และ B กำลังเคลื่อนที่เป็นแนวตรง อนุภาค B มีมวลเป็นครึ่งหนึ่งของอนุภาค A และมีพลังงานจลน์เป็น 8 เท่าของอนุภาค A<br>อัตราส่วนระหว่างความยาวคลื่นเดอบรอยล์ของอนุภาค B ต่ออนุภาค A เป็นเท่าใด',
        'Particles A and B move in straight lines. B has half the mass of A and eight times its kinetic energy. What is the ratio of the de Broglie wavelength of B to that of A?'),
      worked(t('ทั้งมวลและพลังงานจลน์เปลี่ยน ให้เทียบผลคูณ mK ผ่านสมการ (2) ก่อน',
        'Both mass and kinetic energy change. Use equation (2) to compare their products mK first.'),[
        r`m_B&=\frac12m_A,\qquad K_B=8K_A`,
        r`\frac{p_B}{p_A}&=\sqrt{\frac{m_BK_B}{m_AK_A}}=\sqrt{\frac12(8)}=2`,
        r`\frac{\lambda_B}{\lambda_A}&=\frac{p_A}{p_B}=\frac12`,
      ],t('ตอบตัวเลือก 2 อนุภาค B มีโมเมนตัมสองเท่าและความยาวคลื่นครึ่งหนึ่งของ A',
        'Choice 2 is correct. B has twice the momentum magnitude of A and half its wavelength.')),
      {height:20,extra:choices([r`\frac14`,r`\frac12`,r`\frac11`,r`\frac21`,r`\frac41`]) +
        origin('https://upload.syntax-online.com/Physics/alevelphys66.pdf#page=25',
          t('ฉบับเผยแพร่สาธารณะ · ข้อ 24','Public copy · Q24'))}) +
    task('a-level-2569-24','A-Level ' + t('2569 ข้อ 24 · ชุด 1','2026 (2569) Q24 · Set 1'),
      t('เมื่อฉายแสงความยาวคลื่น ' + math(r`\lambda_0`) + ' ลงบนโลหะชนิดหนึ่งที่มีค่าฟังก์ชันงาน ' + math('W') +
        ' พบว่าเกิดโฟโตอิเล็กตรอนหลุดออกมาจากโลหะนี้ จงหาความยาวคลื่นเดอบรอยล์ของโฟโตอิเล็กตรอนที่มีพลังงานจลน์สูงสุด<br>(กำหนดให้อิเล็กตรอนมีมวล ' + math('m') + ' และเคลื่อนที่แบบไม่สัมพัทธภาพ)',
        'Light of wavelength ' + math(r`\lambda_0`) + ' illuminates a metal of work function ' + math('W') +
        ' and ejects photoelectrons. Find the de Broglie wavelength of the photoelectrons with maximum kinetic energy.<br>(The electron has mass ' + math('m') + ' and moves nonrelativistically.)'),
      worked(t('หา K สูงสุดจากพลังงานโฟตอนหลังหักฟังก์ชันงาน แล้วใช้ (2) และ (1) กับอิเล็กตรอน',
        'Subtract the work function from the photon energy to find maximum kinetic energy. Then apply (2) and (1) to the electron.'),[
        r`E_\gamma&=\frac{hc}{\lambda_0}`,
        r`K_{\max}&=E_\gamma-W=\frac{hc-\lambda_0 W}{\lambda_0}`,
        r`p_{\max}&=\sqrt{2mK_{\max}}=\sqrt{\frac{2m(hc-\lambda_0W)}{\lambda_0}}`,
        r`\lambda_e&=\frac h {p_{\max}}=h\sqrt{\frac{\lambda_0}{2m(hc-\lambda_0W)}}`,
      ],t('ตอบตัวเลือก 3 โดย λ₀ เป็นความยาวคลื่นของแสงตกกระทบ ส่วนผลที่หาได้เป็นความยาวคลื่นของโฟโตอิเล็กตรอน',
        'Choice 3 is correct. λ₀ is the wavelength of the incident light. The expression gives the photoelectron wavelength.')),
      {height:27,extra:choices([
        r`h\sqrt{\frac{\lambda_0}{2mhc}}`,
        r`h\sqrt{\frac{1}{2mW}}`,
        r`h\sqrt{\frac{\lambda_0}{2m(hc-\lambda_0W)}}`,
        r`h\sqrt{\frac{\lambda_0}{2m(hc+\lambda_0W)}}`,
        r`\lambda_0`],true) + origin('https://assets.mytcas.com/69/answer/tcas69-phy-a-level.pdf#page=22',
          'MyTCAS · Set 1 · printed p. 23')}) +
    p(t('ตรวจตัวเลือกปี 2568 และ 2569 กับเฉลยชุด 1 ในไฟล์ MyTCAS',
        'Choices for 2025 and 2026 were checked against the MyTCAS Set 1 keys.')));
}

export function recall(kit) {
  const {t,p,group,task,math} = kit;
  const questions = [
    [t('หลักฐานจากภาพ','Evidence from the image'),
     t('การตรวจพบอิเล็กตรอนทีละจุดกับลายแถบที่เห็นจากจุดสะสมบอกสมบัติอะไรคนละอย่าง?',
       'What does a single electron detection show, and what does the accumulated fringe pattern show?'),
     t('จุดเดียวแสดงการตรวจพบอิเล็กตรอนหนึ่งตัวที่ตำแหน่งหนึ่ง ส่วนลายแถบจากหลายจุดแสดงการแทรกสอด',
       'A single hit shows one electron detected at one position. The bands formed by many hits show interference.')],
    [t('สมการเดอบรอยล์','The de Broglie equation'),
     t('เขียนสมการความยาวคลื่นเดอบรอยล์ ระบุว่า p หมายถึงอะไร นิวตรอนที่กำลังเคลื่อนที่ใช้สมการนี้ได้หรือไม่ เพราะเหตุใด?',
       'Write the de Broglie wavelength equation and define p. Does it apply to a moving neutron? Explain.'),
     math(r`\lambda=h/p`) + t(' โดย p คือขนาดโมเมนตัม นิวตรอนที่เคลื่อนที่มีโมเมนตัมและใช้สมการได้ แม้ไม่มีประจุ',
       ' with p the momentum magnitude. A moving neutron has momentum and obeys the relation even though it is electrically neutral.')],
    [t('โมเมนตัมจากพลังงานจลน์','Momentum from kinetic energy'),
     t('เมื่อรู้มวล m และพลังงานจลน์ K ของอนุภาคไม่สัมพัทธภาพ จะหาขนาดโมเมนตัมจากสมการใด?',
       'What equation gives the momentum magnitude of a nonrelativistic particle when its mass m and kinetic energy K are known?'),
     math(r`p=\sqrt{2mK}`) + t(' จาก ', ' from ') + math('K=p^2/(2m)') + '.'],
    [t('อิเล็กตรอนเทียบกับโปรตอน','Electron versus proton'),
     t('เทียบทีละกรณี เมื่ออัตราเร็วเท่ากัน ขนาดโมเมนตัมเท่ากัน หรือพลังงานจลน์เท่ากัน กรณีใดให้ความยาวคลื่นเท่ากัน เพราะเหตุใด?',
       'Compare equal speed, equal momentum magnitude and equal kinetic energy. Which case gives equal wavelengths, and why?'),
     t('เมื่อขนาดโมเมนตัมเท่ากัน เพราะความยาวคลื่นขึ้นกับ h/p โดยตรง สำหรับอัตราเร็วหรือพลังงานจลน์เท่ากัน อิเล็กตรอนมีขนาดโมเมนตัมน้อยกว่า',
       'Equal momentum magnitudes give equal wavelengths because the relation is h/p. At equal speed or equal kinetic energy, the electron has the smaller momentum magnitude.')],
    [t('ทิศสนามไฟฟ้า','Electric field direction'),
     t('อิเล็กตรอนและสนามไฟฟ้าชี้ไปทางขวาตามรูป วาดทิศแรงไฟฟ้าบนอิเล็กตรอน แล้วอธิบายว่าความยาวคลื่นเปลี่ยนอย่างไรขณะที่ยังเคลื่อนไปขวา',
       'The electron’s velocity and the electric field point right as shown. Draw the force and explain how the wavelength changes while the electron still moves right.'),
     t('แรงชี้ซ้าย เพราะประจุเป็นลบ แรงจึงทำให้อัตราเร็วและโมเมนตัมลดลงก่อนกลับทิศ ความยาวคลื่นเพิ่มขึ้น',
       'The negative charge makes the force point left. Its speed and momentum magnitude fall before it turns, and its wavelength increases.'),fieldDiagram(kit)],
    [t('จากแสงถึงโฟโตอิเล็กตรอน','From light to a photoelectron'),
     t('เมื่อรู้ความยาวคลื่นแสงตกกระทบและฟังก์ชันงาน ให้เขียนลำดับปริมาณที่ต้องหาจนได้ความยาวคลื่นเดอบรอยล์ของโฟโตอิเล็กตรอนที่มีพลังงานจลน์สูงสุด',
       'Given the incident light wavelength and work function, list the quantities to find in sequence before obtaining the wavelength of the photoelectron with maximum kinetic energy.'),
     math(r`E_\gamma\rightarrow K_{\max}\rightarrow p_{\max}\rightarrow\lambda_e`) + t(' โดยหัก W จากพลังงานโฟตอนก่อนหา p', ' Subtract W from the photon energy before finding p.')],
    [t('ข้อพิเศษ · ทำไมเราไม่เห็นคนเป็นคลื่น?','Challenge · Why don’t we see people behaving like waves?'),
     t('ถ้าคนที่กำลังเดินมีความยาวคลื่นเดอบรอยล์ ทำไมเราจึงไม่เห็นคนเลี้ยวเบนหรือเกิดลายแทรกสอดในชีวิตประจำวัน? ใช้โมเมนตัมและสเกลของสิ่งกีดขวางอธิบาย',
       'A walking person has a de Broglie wavelength. Why don’t we see people diffract or produce interference fringes in everyday life? Explain using momentum and the scale of nearby obstacles.'),
     t('คนที่กำลังเดินมีโมเมนตัมมากในสเกลของการทดลองคลื่นสสาร ความยาวคลื่น h/p จึงสั้นมากเมื่อเทียบกับช่องเปิดหรือสิ่งกีดขวางใกล้ตัว ผลการเลี้ยวเบนจึงเล็กจนสังเกตไม่ได้ในชีวิตประจำวัน',
       'A walking person has a large momentum on the scale of matter-wave experiments. The wavelength h/p is then extremely short compared with nearby openings or obstacles, so the diffraction effect is too small to observe in everyday life.')],
  ];
  return group('knowledge-recall','Knowledge Recall',
    p(t('ลองเขียนจากความจำก่อนเปิด Revision Notes','Answer from memory before opening the Revision Notes.')) +
    questions.map(([title, prompt, answer, extra], i) =>
      task('recall-' + (i + 1), (i + 1) + ' · ' + title, prompt, p(answer), {extra, height: i === 6 ? 17 : 11})
    ).join(''));
}
