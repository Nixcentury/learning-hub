import { alignedMath } from '../aligned-math.mjs';

const r = String.raw;
const openstax = 'https://openstax.org/books/university-physics-volume-3/pages/';
const ipst = 'https://proj14.ipst.ac.th/m4-6-physics/m6-phys-book6/phys-m6b6-011/';
const collisionSource = 'https://openstax.org/books/college-physics-2e/pages/29-4-photon-momentum';

export function electronPanels({t, figure, link}) {
  return '<div class="panels">' + figure('electron-buildup.jpg',
    t('ซ้าย · สะสม 2 จุด     ขวา · สะสม 6,235 จุด ในการทดลองสลิตคู่อิเล็กตรอน',
      'Left · 2 detections     Right · 6,235 detections in an electron double-slit experiment'),
    link('https://commons.wikimedia.org/wiki/File:Roger_Bach_et_al_2013_New_J._Phys._15_033018_Figure_3.jpg',
      'Bach et al. (2013), Fig. 3(a), (e) · CC BY 3.0'),
    t('ด้านซ้ายมีจุดสองจุด ด้านขวาจุดจำนวนมากเรียงเป็นแถบแนวตั้ง','Two isolated points on the left and vertical bands of dense points on the right')) + '</div>';
}

export function constants({t, math}) {
  return '<p class="constants">' + t('ค่าคงที่ที่ใช้', 'Constants') + ' · ' +
    [r`h=6.626\times10^{-34}\ \mathrm{J\,s}`,r`c=2.998\times10^8\ \mathrm{m/s}`,
      r`e=1.602\times10^{-19}\ \mathrm C`,r`m_e=9.11\times10^{-31}\ \mathrm{kg}`,
      r`m_p=1.67\times10^{-27}\ \mathrm{kg}`,r`1\,\mathrm{eV}=1.602\times10^{-19}\,\mathrm J`].map(math).join(' · ') + '</p>';
}

export function fieldDiagram({t}) {
  return `<figure><div class="field" role="img" aria-label="${t('สนามไฟฟ้าและความเร็วเริ่มต้นชี้ไปทางขวา','The electric field and initial velocity both point to the right')}"><span>⊖ e⁻</span><span>${t('ความเร็ว','Velocity')} →</span><span>${t('สนามไฟฟ้า','Electric field')} →</span></div></figure>`;
}

export function classroom(kit) {
  const {t, notes, p, math, display, link, figure, group, table, worked, task, takeaway, slot} = kit;
  const eq = tex => '<p>' + display(tex) + '</p>';
  const formula = (number, tex) => '<div class="formula">' +
    (notes ? eq(tex + r`\qquad\text{(` + number + ')}') :
      slot('formula-' + number, eq(tex + r`\qquad\text{(` + number + ')}'), 12,
        t('สมการ (' + number + ')','Equation (' + number + ')'))) + '</div>';

  const light = group('wave-and-photon', t('แสงแสดงสมบัติคลื่น','Light shows wave behaviour'),
    p(t('สลิตคู่ให้แถบสว่างสลับมืดจากการแทรกสอด สลิตเดี่ยวให้แถบสว่างกลางกว้างจากการเลี้ยวเบน',
        'A double slit gives alternating bright and dark interference fringes. A single slit gives a broad, bright central diffraction band.')) +
    '<div class="figure-grid optical-photos" data-print-keep>' +
    figure('light-double-slit.jpg',t('สลิตคู่ · แถบจากการแทรกสอด','Double slit · interference fringes'),link(openstax + '7-1-wave-functions','OpenStax, Fig. 7.2(b)')) +
    figure('light-single-slit.jpg',t('สลิตเดี่ยว · แถบสว่างกลางกว้าง','Single slit · broad central maximum'),link(openstax + '4-2-intensity-in-single-slit-diffraction','OpenStax, Fig. 4.9(b)')) +
    '</div>');

  const compton = group('compton-experiment',t('คอมป์ตัน · แสงแสดงสมบัติอนุภาค','Compton scattering · light shows particle behaviour'),
    '<div class="collision-setup" data-print-keep>' +
    figure('compton-collision.webp',
      t('แบบจำลองการชน · โฟตอนกระเจิงขึ้น อิเล็กตรอนกระเด็นลง','Collision model · the photon scatters upward and the electron recoils downward'),
      link(collisionSource,'OpenStax, Fig. 29.15')) +
    '<div>' +
    p(t('เมื่อฉายรังสีเอกซ์ใส่แกรไฟต์ พบว่ารังสีที่กระเจิงส่วนหนึ่งมีความยาวคลื่นยาวขึ้น อธิบายได้ว่าโฟตอนชนและถ่ายโอนพลังงานกับโมเมนตัมให้อิเล็กตรอน ผลนี้เป็นหลักฐานว่าแสงแสดงสมบัติอนุภาคได้',
        'When X-rays hit graphite, some of the scattered X-rays have longer wavelengths. A photon collision can explain this result. The photon transfers energy and momentum to an electron, showing particle behaviour.')) +
    p(t('<strong>แล้วอิเล็กตรอนจะแสดงสมบัติคลื่นได้ไหม?</strong>',
        '<strong>Can an electron show wave behaviour?</strong>')) +
    '</div></div>');

  const electron = group('electron-evidence',t('ยิงทีละตัว สะสมจนเห็นแถบ','One electron at a time builds up fringes'),
    electronPanels(kit) +
    p(t('ส่งอิเล็กตรอนผ่านสลิตคู่ทีละตัว เครื่องตรวจจับบันทึกหนึ่งจุดต่อการตรวจพบ จาก 2 จุดในภาพซ้าย พอสะสมถึง 6,235 จุดในภาพขวา จึงเห็นแถบที่มีจุดหนาแน่นสลับกับแถบที่มีจุดเบาบาง คล้ายลายแทรกสอดของแสง',
        'Send electrons through a double slit one at a time. Each detection leaves one dot. The left image shows 2 dots. After 6,235 detections, the right image shows alternating dense and sparse bands, like the interference fringes of light.')) +
    takeaway('hits-and-fringes',t('จุดเดียวกับลายแถบบอกสมบัติอะไรของอิเล็กตรอน?', 'What does a single hit show, and what does the fringe pattern show?'),
      t('จุดเดียวบอกตำแหน่งที่ตรวจพบอิเล็กตรอนหนึ่งตัว ลายแถบจากหลายจุดแสดงการแทรกสอดซึ่งเป็นสมบัติคลื่น',
        'A single dot marks where one electron was detected. The pattern from many dots shows interference, a wave property.')));

  const nickel = group('nickel-and-scale',t('เดวิสสัน–เจอร์เมอร์ · อิเล็กตรอนเลี้ยวเบนได้','Davisson–Germer · electrons diffract'),
    '<div class="diffraction-comparison" data-print-keep>' +
    p(t('<strong>การทดลอง</strong> ยิงลำอิเล็กตรอนใส่ผลึกนิกเกิล แล้ววัดจำนวนอิเล็กตรอนที่กระเจิงออกไปในแต่ละทิศ',
        '<strong>Experiment</strong> They fired a beam of electrons at a nickel crystal and measured how many electrons scattered in each direction.')) +
    p(t('<strong>ผล</strong> ตรวจพบอิเล็กตรอนมากเป็นพิเศษในบางทิศ เป็นหลักฐานว่าอิเล็กตรอนเลี้ยวเบนได้เหมือนแสง',
        '<strong>Result</strong> More electrons reached the detector in certain directions, showing that electrons diffract like light.')) +
    figure('ipst-electron-light-diffraction.jpg',
      t('ภาพเปรียบเทียบวงเลี้ยวเบน · ซ้าย อิเล็กตรอน · ขวา แสง',
        'Diffraction rings · electrons on the left and light on the right'),
      link('https://www.scimath.org/ebook-physics/item/11559-6-6',
        t('สสวท. ฟิสิกส์ เล่ม 6 รูป 19.20','IPST Physics, Book 6, Fig. 19.20')),
      t('ลายวงสว่างสลับมืดจากการเลี้ยวเบนของอิเล็กตรอนทางซ้ายและของแสงทางขวา',
        'Alternating bright and dark diffraction rings from electrons on the left and light on the right')) +
    '</div>');

  const hypothesis = group('derive-wavelength',t('สมการเดอบรอยล์','The de Broglie equation'),
    p(t('โฟตอนมีพลังงาน ' + math(r`E_\gamma=hf`) + ' และตามสัมพัทธภาพมีโมเมนตัม ' + math(r`p_\gamma=E_\gamma/c`) + ' ใช้ ' + math(r`f=c/\lambda_\gamma`) + ' เพื่อเขียนโมเมนตัมในรูปความยาวคลื่น',
        'A photon has energy ' + math(r`E_\gamma=hf`) + ' and, by relativity, momentum ' + math(r`p_\gamma=E_\gamma/c`) + '. Use ' + math(r`f=c/\lambda_\gamma`) + ' to write its momentum in terms of wavelength.')) +
    alignedMath([
      r`p_\gamma &= \frac{hf}{c}`,
      r`          &= \frac{h}{\lambda_\gamma}`,
    ]) +
    p(t('เดอบรอยล์เสนอว่าอนุภาคอย่างอิเล็กตรอนก็ใช้ความสัมพันธ์รูปเดียวกัน ให้ ' + math(r`\lambda`) + ' เป็นความยาวคลื่นเดอบรอยล์ ' + math('p') + ' เป็นขนาดโมเมนตัม และ ' + math('h') + ' เป็นค่าคงตัวของแพลงค์',
        'De Broglie proposed the same relation for matter particles such as electrons. Here ' + math(r`\lambda`) + ' is the de Broglie wavelength, ' + math('p') + ' is the momentum magnitude, and ' + math('h') + ' is the Planck constant.')) +
    formula(1,r`\lambda=\frac{h}{p}`) +
    p(link(ipst,t('สสวท. Project 14 · หัวข้อ 19.3.1 (หนังสือหน้า 93–96)','IPST Project 14 · Section 19.3.1 (textbook pp. 93–96)'))) +
    takeaway('macroscopic-wavelength',t('เหตุใดเราจึงสังเกตการเลี้ยวเบนของลูกบอลได้ยาก?',
      'Why is diffraction of a ball hard to observe?'),
      t('ลูกบอลที่กำลังเคลื่อนที่มีโมเมนตัมมาก ความยาวคลื่นจึงสั้นมากเมื่อเทียบกับช่องเปิดหรือสิ่งกีดขวางรอบตัว ลองเทียบตัวเลขในตัวอย่าง 1',
        'A moving ball has a large momentum, so its wavelength is tiny compared with everyday openings and obstacles. Compare the numbers in Example 1.')));

  const momentum = group('choose-momentum',t('ทำโจทย์ · หาโมเมนตัมจากข้อมูลที่ให้','Solving problems · find momentum from the given data'),
    '<div data-print-keep>' +
    p(t('ให้ ' + math('K') + ' เป็นพลังงานจลน์ของอนุภาคที่เคลื่อนที่ช้ากว่าแสงมาก แทน ' + math('v=p/m') + ' ในสูตรพลังงานจลน์เพื่อหา ' + math('p') + ' ได้โดยตรง',
      'Let ' + math('K') + ' be the kinetic energy of a particle moving much slower than light. Substitute ' + math('v=p/m') + ' into the kinetic-energy equation to solve for ' + math('p') + '.')) +
    alignedMath([
      r`K&=\frac12mv^2`,
      r`&=\frac12m\left(\frac p m\right)^2`,
      r`&=\frac{p^2}{2m}`,
      r`p^2&=2mK`,
    ]) + formula(2,r`p=\sqrt{2mK}`) + '</div>' +
    table([t('ข้อมูลตั้งต้น','Given information'),t('ลำดับคิด','Working route')],[
      [t('มวลและอัตราเร็ว','Mass and speed'), math('p=mv') + t(' แล้วใช้ (1)',' then (1)')],
      [t('มวลและพลังงานจลน์','Mass and kinetic energy'),t('ใช้ (2) หาโมเมนตัม แล้วใช้ (1)','Use (2) for momentum, then (1)')],
      [t('ความยาวคลื่นของโฟตอน','Photon wavelength'),math(r`p_\gamma=h/\lambda_\gamma`) + t(' แล้วใช้ ',' then ') + math(r`E_\gamma=p_\gamma c`)],
      [t('ขนาดความต่างศักย์เร่ง','Magnitude of accelerating potential difference'),
        math(r`\Delta K=-q\Delta V`) + t(' เมื่อเริ่มจากหยุดนิ่งและถูกเร่งด้วยแรงไฟฟ้าอย่างเดียว ' , ' For acceleration from rest by the electric force alone, ') + math('K=|q|U') + t(' โดย U คือขนาดความต่างศักย์เร่ง',' with U the magnitude of the accelerating potential difference')],
      [t('แสงตกกระทบและฟังก์ชันงาน','Incident light and work function'),
        math(r`E_\gamma=hc/\lambda_0`) + ' → ' + math(r`K_{\max}=E_\gamma-W`) + ' → ' + math(r`p_{\max}`) + ' → ' + math(r`\lambda_e`)],
    ]) +
    takeaway('compare-particles',t('อิเล็กตรอนกับโปรตอนมีความยาวคลื่นเท่ากันหรือใครยาวกว่า เมื่อให้อัตราเร็ว ขนาดโมเมนตัม หรือพลังงานจลน์เท่ากันทีละกรณี?',
      'Compare an electron with a proton for equal speed, equal momentum magnitude and equal kinetic energy. Which has the longer wavelength, or are they equal?'),
      t('เมื่ออัตราเร็วเท่ากัน อิเล็กตรอนมีมวลน้อยจึงมี p น้อยและความยาวคลื่นยาวกว่า · เมื่อขนาดโมเมนตัมเท่ากัน ความยาวคลื่นเท่ากัน · เมื่อพลังงานจลน์เท่ากัน ใช้ (2) จะเห็นว่า อิเล็กตรอนมี p น้อย จึงมีความยาวคลื่นยาวกว่า',
        'At equal speed, the electron has less mass and less momentum, giving a longer wavelength. Equal momentum magnitudes give equal wavelengths. At equal kinetic energy, equation (2) gives the electron less momentum and a longer wavelength.'),18) +
    fieldDiagram(kit) +
    takeaway('field-force',t('วาดทิศแรงบนอิเล็กตรอน แล้วบอกว่าความยาวคลื่นเปลี่ยนอย่างไรขณะที่ยังเคลื่อนไปขวา',
      'Draw the force on the electron. How does its wavelength change while it still moves to the right?'),
      t('อิเล็กตรอนมีประจุลบ แรงจึงชี้ซ้ายสวนกับการเคลื่อนที่ อัตราเร็วและขนาดโมเมนตัมลดลง ความยาวคลื่นจึงเพิ่มขึ้น',
        'The electron has negative charge. The force points left, opposing its motion. Speed and momentum magnitude decrease, and wavelength increases.')));

  const [firstExample, ...otherExamples] = examples(kit);
  const guided = group('guided-examples',t('ตัวอย่างพาทำ','Guided examples'),
    '<div data-print-keep>' + constants(kit) + firstExample + '</div>' + otherExamples.join(''));
  return light + compton + electron + nickel + hypothesis + momentum + guided;
}

function examples({t, task, worked}) {
  return [
    task('example-1',t('ตัวอย่าง 1 · อิเล็กตรอนกับลูกบอล','Example 1 · An electron and a ball'),
      t('ในหลอดสุญญากาศ อิเล็กตรอนเคลื่อนที่ด้วยอัตราเร็ว 4.00 × 10⁶ m/s นักเรียนโยนลูกบอลมวล 0.300 kg ด้วยอัตราเร็ว 12.0 m/s จงหาความยาวคลื่นเดอบรอยล์ของทั้งคู่และอธิบายว่าทำไมผลการเลี้ยวเบนของลูกบอลจึงสังเกตได้ยาก',
        'In a vacuum tube, an electron moves at 4.00 × 10⁶ m/s. A student throws a 0.300 kg ball at 12.0 m/s. Find both de Broglie wavelengths and explain why diffraction of the ball is hard to observe.'),
      worked(t('หาโมเมนตัมจากมวลกับอัตราเร็ว แล้วใช้สมการ (1) กับวัตถุแต่ละชนิด','Find momentum from mass and speed, then apply equation (1) to each object.'),[
        r`p_e &=m_ev_e`,
        r`&=(9.11\times10^{-31}\,\mathrm{kg})(4.00\times10^6\,\mathrm{m/s})`,
        r`&\approx3.64\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`\lambda_e &=\frac{h}{p_e}`,
        r`&\approx\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{3.64\times10^{-24}\,\mathrm{kg\,m/s}}`,
        r`&\approx1.82\times10^{-10}\,\mathrm m`,
        r`&\approx0.182\,\mathrm{nm}`,
        r`p_{\mathrm{ball}}&=m_{\mathrm{ball}}v_{\mathrm{ball}}`,
        r`&=(0.300\,\mathrm{kg})(12.0\,\mathrm{m/s})`,
        r`&=3.60\,\mathrm{kg\,m/s}`,
        r`\lambda_{\mathrm{ball}}&=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{3.60\,\mathrm{kg\,m/s}}`,
        r`&\approx1.84\times10^{-34}\,\mathrm m`,
        r`\frac{\mathrm{J\,s}}{\mathrm{kg\,m/s}}&=\frac{(\mathrm{kg\,m^2/s^2})\,\mathrm s}{\mathrm{kg\,m/s}}`,
        r`&=\mathrm m`,
      ],t('อิเล็กตรอนมีความยาวคลื่นในระดับระยะระหว่างอะตอม ส่วนความยาวคลื่นของลูกบอลสั้นมากเมื่อเทียบกับช่องเปิดหรือสิ่งกีดขวางใกล้ตัว',
        'The electron wavelength is on the scale of atomic spacings. The ball’s wavelength is extremely short compared with everyday openings or obstacles.')), {height:29}),
    task('example-2',t('ตัวอย่าง 2 · ความยาวคลื่นเท่ากัน','Example 2 · Equal wavelengths'),
      t('นักวิจัยให้ลำรังสีเอกซ์และลำอิเล็กตรอนมีความยาวคลื่นเท่ากันที่ 0.250 nm จงหาขนาดโมเมนตัมของโฟตอนและอิเล็กตรอน รวมทั้งพลังงานโฟตอนและพลังงานจลน์อิเล็กตรอนในหน่วย eV',
        'A researcher gives an X-ray beam and an electron beam the same wavelength, 0.250 nm. Find both momentum magnitudes, the photon energy and the electron kinetic energy in eV.'),
      worked(t('ความยาวคลื่นเท่ากันจึงใช้ค่า p เดียวกัน แล้วเลือกสมการพลังงานของแต่ละชนิด','The common wavelength gives a common momentum magnitude. Use the energy relation appropriate to each particle.'),[
        r`\lambda &=0.250\times10^{-9}\,\mathrm m`,
        r`p&=\frac{h}{\lambda}`,
        r`&=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{0.250\times10^{-9}\,\mathrm m}`,
        r`&\approx2.65\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`E_\gamma&=pc`,
        r`&\approx(2.65\times10^{-24})(2.998\times10^8)\,\mathrm J`,
        r`&\approx7.95\times10^{-16}\,\mathrm J`,
        r`&\approx\frac{7.95\times10^{-16}}{1.602\times10^{-19}}\,\mathrm{eV}`,
        r`&\approx4.96\times10^3\,\mathrm{eV}`,
        r`K_e&=\frac{p^2}{2m_e}`,
        r`&\approx\frac{(2.65\times10^{-24})^2}{2(9.11\times10^{-31})}\,\mathrm J`,
        r`&\approx3.85\times10^{-18}\,\mathrm J`,
        r`&\approx\frac{3.85\times10^{-18}}{1.602\times10^{-19}}\,\mathrm{eV}`,
        r`&\approx24.1\,\mathrm{eV}`,
      ],t('ขนาดโมเมนตัมเท่ากัน โฟตอนมีพลังงานประมาณ 4.96 keV และอิเล็กตรอนมีพลังงานจลน์ประมาณ 24.1 eV',
        'The momentum magnitudes are equal. The photon energy is about 4.96 keV and the electron kinetic energy is about 24.1 eV.')), {height:31}),
    task('example-3',t('ตัวอย่าง 3 · เร่งอิเล็กตรอนและโปรตอน','Example 3 · Accelerating an electron and a proton'),
      t('อิเล็กตรอนและโปรตอนเริ่มจากหยุดนิ่งในคนละหลอด ทั้งคู่ถูกเร่งด้วยความต่างศักย์ขนาด 54.0 V โดยจัดขั้วให้แต่ละชนิดเร็วขึ้น จงหาความยาวคลื่นเดอบรอยล์ของทั้งคู่ และหาว่าของอิเล็กตรอนเป็นกี่เท่าของโปรตอน',
        'An electron and a proton start from rest in separate tubes. Both are accelerated through a potential difference of magnitude 54.0 V, with polarities chosen so each speeds up. Find both de Broglie wavelengths and their electron-to-proton ratio.'),
      worked(t('ขนาดประจุและขนาดความต่างศักย์เท่ากัน จึงได้พลังงานจลน์เท่ากัน ใช้ (2) หา p แล้วแทนใน (1)',
        'The charges have equal magnitudes and so do the accelerating potential differences. Both gain the same kinetic energy. Apply (2) for p and then (1).'),[
        r`K&=eU`,
        r`&=(1.602\times10^{-19}\,\mathrm C)(54.0\,\mathrm V)`,
        r`&\approx8.65\times10^{-18}\,\mathrm J`,
        r`&=54.0\,\mathrm{eV}`,
        r`p_e&=\sqrt{2m_eK}`,
        r`&\approx\sqrt{2(9.11\times10^{-31})(8.65\times10^{-18})}\,\mathrm{kg\,m/s}`,
        r`&\approx3.97\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`p_p&=\sqrt{2m_pK}`,
        r`&\approx\sqrt{2(1.67\times10^{-27})(8.65\times10^{-18})}\,\mathrm{kg\,m/s}`,
        r`&\approx1.70\times10^{-22}\,\mathrm{kg\,m/s}`,
        r`\lambda_e&=\frac{h}{p_e}`,
        r`&\approx0.167\,\mathrm{nm}`,
        r`\lambda_p&=\frac{h}{p_p}`,
        r`&\approx3.90\times10^{-3}\,\mathrm{nm}`,
        r`\frac{\lambda_e}{\lambda_p}&=\frac{p_p}{p_e}`,
        r`&=\sqrt{\frac{m_p}{m_e}}`,
        r`&\approx42.8`,
      ],t('อิเล็กตรอนมีความยาวคลื่นยาวกว่า ค่า 0.167 nm เชื่อมกับที่คำนวณเทียบการทดลองผลึกนิกเกิล',
        'The electron has the longer wavelength. The value 0.167 nm is the prediction used in the comparison with the nickel-crystal experiment.')), {height:31}),
    task('example-4',t('ตัวอย่าง 4 · จากแสงตกกระทบถึงโฟโตอิเล็กตรอน','Example 4 · From incident light to photoelectrons'),
      t('นักเรียนฉายแสงความยาวคลื่นประมาณ 413.3 nm ลงบนโลหะที่มีฟังก์ชันงาน 2.50 eV จงหาพลังงานจลน์สูงสุดและความยาวคลื่นเดอบรอยล์ของโฟโตอิเล็กตรอนที่มีพลังงานจลน์สูงสุด',
        'A student illuminates a metal with light of wavelength about 413.3 nm. Its work function is 2.50 eV. Find the maximum kinetic energy and the de Broglie wavelength of a photoelectron with that energy.'),
      worked(t('เริ่มจากความยาวคลื่นของแสง หักฟังก์ชันงาน แล้วใช้ (2) และ (1) กับอิเล็กตรอน',
        'Start with the wavelength of the light, subtract the work function, then apply (2) and (1) to the electron.'),[
        r`E_\gamma&=\frac{hc}{\lambda_0}`,
        r`&=\frac{(6.626\times10^{-34}\,\mathrm{J\,s})(2.998\times10^8\,\mathrm{m/s})}{413.3\times10^{-9}\,\mathrm m}`,
        r`&\approx4.81\times10^{-19}\,\mathrm J`,
        r`&\approx3.00\,\mathrm{eV}`,
        r`K_{\max}&=E_\gamma-W`,
        r`&\approx(3.00-2.50)\,\mathrm{eV}`,
        r`&\approx0.50\,\mathrm{eV}`,
        r`&\approx(0.50)(1.602\times10^{-19})\,\mathrm J`,
        r`&\approx8.0\times10^{-20}\,\mathrm J`,
        r`p_{\max}&=\sqrt{2m_eK_{\max}}`,
        r`&\approx3.8\times10^{-25}\,\mathrm{kg\,m/s}`,
        r`\lambda_e&=\frac{h}{p_{\max}}`,
        r`&\approx1.7\times10^{-9}\,\mathrm m`,
        r`&\approx1.7\,\mathrm{nm}`,
      ],t('413.3 nm เป็นความยาวคลื่นของแสงที่ฉาย ส่วน 1.7 nm เป็นความยาวคลื่นเดอบรอยล์ของอิเล็กตรอนที่โจทย์ถาม',
        'The 413.3 nm value describes the incident light. The requested electron wavelength is 1.7 nm.')), {height:32}),
  ];
}
