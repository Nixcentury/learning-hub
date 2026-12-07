import { alignedMath } from '../aligned-math.mjs';

const r = String.raw;
const openstax = 'https://openstax.org/books/university-physics-volume-3/pages/';
const ipst = 'https://proj14.ipst.ac.th/m4-6-physics/m6-phys-book6/phys-m6b6-011/';
const comptonSource = openstax + '6-3-the-compton-effect';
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
  const step = (title, body) => '<div class="reading-step"><h3>' + title + '</h3>' + body + '</div>';
  const cues = items => '<ul class="reading-cues">' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>';
  const formula = (number, tex) => '<div class="formula">' +
    (notes ? eq(tex + r`\qquad\text{(` + number + ')}') :
      slot('formula-' + number, eq(tex + r`\qquad\text{(` + number + ')}'), 12,
        t('สมการ (' + number + ')','Equation (' + number + ')'))) + '</div>';

  const light = group('wave-and-photon', t('แสงแสดงสมบัติอะไรบ้าง','What properties does light show?'),
    p(t('ในสลิตคู่ แสงจากสองช่องซ้อนกันจนเกิดแถบสว่างสลับมืด ส่วนภาพสลิตเดี่ยวมีแถบสว่างกลางกว้างและแถบด้านข้างจางลง ลายทั้งสองเป็นหลักฐานว่าสมบัติคลื่นช่วยอธิบายสิ่งที่เห็นบนฉากได้',
        'In a double slit, light from the two openings overlaps and forms alternating bright and dark fringes. With a single slit, a broad bright central band is flanked by fainter bands. Both patterns show the wave behaviour of light.')) +
    '<div class="figure-grid optical-photos">' +
    figure('light-double-slit.jpg',t('สลิตคู่ · แถบจากการแทรกสอด','Double slit · interference fringes'),link(openstax + '7-1-wave-functions','OpenStax, Fig. 7.2(b)')) +
    figure('light-single-slit.jpg',t('สลิตเดี่ยว · แถบสว่างกลางกว้าง','Single slit · broad central maximum'),link(openstax + '4-2-intensity-in-single-slit-diffraction','OpenStax, Fig. 4.9(b)')) +
    '</div>');

  const compton = group('compton-experiment',t('การทดลองคอมป์ตัน · รังสีเอกซ์กระเจิงจากแกรไฟต์','Compton’s experiment · X-rays scatter from graphite'),
    step(t('จัดอุปกรณ์และวัดอะไร','The apparatus and what it measures'),
      '<div class="experiment-setup">' +
      figure('compton-apparatus.webp',
        t('ซ้ายไปขวา · แหล่งกำเนิดรังสีเอกซ์ ช่องบังคับลำรังสี แผ่นแกรไฟต์ และตัวตรวจจับที่เปลี่ยนมุมได้',
          'From left to right · X-ray source, collimating slits, graphite target and movable detector'),
        link(comptonSource,'OpenStax, Fig. 6.11'),
        t('ตัวตรวจจับเลื่อนไปตามแนวโค้ง มุม θ วัดจากแนวรังสีก่อนกระเจิงถึงแนวรังสีที่ไปยังตัวตรวจจับ',
          'The detector moves along an arc. Angle θ is measured from the incident beam direction to the scattered ray reaching the detector.')) +
      '<div>' +
      p(t('ยิงรังสีเอกซ์ที่ทราบความยาวคลื่นเดิม ' + math(r`\lambda`) + ' เข้าใส่แกรไฟต์ รังสีส่วนหนึ่งกระเจิงออกไปหลายทิศ ตัวตรวจจับเลื่อนไปอยู่ที่มุม ' + math(r`\theta`) + ' ต่าง ๆ โดยวัดมุมจากแนวลำรังสีเดิม',
          'A beam of X-rays with known wavelength ' + math(r`\lambda`) + ' hits graphite. Some X-rays scatter in different directions. The detector is moved to several angles ' + math(r`\theta`) + ' measured from the original beam direction.')) +
      p(t('ในแต่ละมุม เครื่องวัดว่ารังสีที่รับได้มีความเข้มเท่าไรที่แต่ละความยาวคลื่น ผลของหนึ่งมุมจึงออกมาเป็นกราฟหนึ่งรูป',
          'At each angle, the instrument measures the intensity of the received X-rays at each wavelength. The result is one graph for each angle.')) +
      '</div></div>') +
    step(t('อ่านกราฟจากสิ่งที่เครื่องวัดได้','Reading what the instrument measured'),
      p(t('แกนนอนคือความยาวคลื่นของรังสีเอกซ์ที่ตรวจพบ แกนตั้งคือความเข้มของรังสี ยอดกราฟจึงบอกว่าตรวจพบรังสีความยาวคลื่นนั้นมากเมื่อเทียบกับบริเวณใกล้เคียง',
          'The horizontal axis shows the wavelengths of the detected X-rays. The vertical axis shows their intensity. A peak marks a wavelength detected more strongly than those nearby.')) +
      '<div class="compton">' + figure('compton-spectra.png',
        t('กราฟซ้าย กลาง และขวา วัดที่มุม 0°, 45° และ 90° ตามลำดับ','Left, middle and right · spectra measured at 0°, 45° and 90°'),
        link(comptonSource,'OpenStax, Fig. 6.12')) + '</div>' +
      cues([
        t('<strong>0°</strong> เริ่มจากยอดเดียวที่ความยาวคลื่นเดิม ' + math(r`\lambda`),
          '<strong>0°</strong> Start with the single peak at the original wavelength ' + math(r`\lambda`) + '.'),
        t('<strong>45°</strong> มองหายอดเดิม แล้วดูยอดที่เพิ่มทางขวา ยอดใหม่นี้คือความยาวคลื่น ' + math(r`\lambda'`) + ' ที่ยาวขึ้น',
          '<strong>45°</strong> Find the original peak and look for the extra peak to its right, at a longer wavelength ' + math(r`\lambda'`) + '.'),
        t('<strong>90°</strong> ยอดใหม่อยู่ห่างจากยอดเดิมมากขึ้น ระยะตามแกนนอนระหว่างสองยอดคือ ' + math(r`\Delta\lambda=\lambda'-\lambda`),
          '<strong>90°</strong> The new peak is farther from the original peak. Their horizontal separation is ' + math(r`\Delta\lambda=\lambda'-\lambda`) + '.'),
      ])) +
    step(t('ทำไมจึงมียอดที่ความยาวคลื่นยาวขึ้น','Why a peak appears at a longer wavelength'),
      '<div class="experiment-setup collision-setup">' +
      figure('compton-collision.webp',
        t('ภาพจำลองก่อนและหลังชน · โฟตอนเบนทิศ ส่วนอิเล็กตรอนถอยออกจากจุดชน',
          'Model before and after the collision · the photon changes direction and the electron recoils'),
        link(collisionSource,'OpenStax, Fig. 29.15'),
        t('โฟตอนพุ่งมาจากซ้าย หลังชนโฟตอนไปทางขวาบน และอิเล็กตรอนเคลื่อนลงด้านล่าง',
          'A photon comes in from the left. After the collision, the photon goes up and right and the electron moves downward.')) +
      '<div>' +
      p(t('ลองมองการกระเจิงเป็นการชน โฟตอนขาเข้าถ่ายโอนพลังงานและโมเมนตัมให้อิเล็กตรอน อิเล็กตรอนจึงเคลื่อนออกไป ส่วนโฟตอนกระเจิงไปอีกทิศด้วยพลังงานลดลง',
          'Think of scattering as a collision. The incoming photon transfers energy and momentum to the electron. The electron recoils, and the scattered photon goes in a different direction with less energy.')) +
      p(t('จาก ' + math(r`E_\gamma=hc/\lambda`) + ' เมื่อพลังงานของโฟตอนลดลง ความยาวคลื่นจึงยาวขึ้น ยอดที่เลื่อนไปทางขวาสอดคล้องกับภาพการชน และเป็นหลักฐานว่าโฟตอนถ่ายโอนโมเมนตัมได้',
          'By ' + math(r`E_\gamma=hc/\lambda`) + ', a lower photon energy means a longer wavelength. The shifted peak agrees with the collision model and is evidence that photons can transfer momentum.')) +
      '</div></div>') +
    p(t('แสงทำให้เกิดลายแทรกสอดได้และถ่ายโอนโมเมนตัมในการชนได้ แล้วถ้าส่งอิเล็กตรอนผ่านสลิตคู่ เราจะเห็นลายแทรกสอดด้วยไหม?',
        'Light makes interference fringes and transfers momentum in a collision. Would electrons also make interference fringes if we sent them through a double slit?')));

  const electron = group('electron-evidence',t('จากจุดทีละจุดสู่ลายแทรกสอด','From individual hits to interference fringes'),
    p(t('ยิงอิเล็กตรอนทีละตัวไปยังแผ่นที่มีสลิตคู่ และใช้ฉากด้านหลังบันทึกตำแหน่งที่ตรวจพบ แต่ละครั้งเพิ่มหนึ่งจุด ภาพสองข้างแสดงผลสะสมจากการทดลองเดียวกัน',
        'Send electrons one at a time toward a double slit. A detector behind the slits records one position per electron. The two panels show accumulated detections from the same experiment.')) +
    electronPanels(kit) +
    p(t('ดูภาพซ้ายเมื่อสะสมได้ 2 จุด ยังบอกลายไม่ได้ พอดูภาพขวาที่สะสม 6,235 จุด จะเห็นแถบที่ตรวจพบถี่สลับกับแถบที่ตรวจพบเบาบาง ลายนี้คล้ายแถบสว่างสลับมืดจากสลิตคู่ของแสง',
        'The two hits on the left are too few to show a pattern. On the right, 6,235 hits have accumulated in alternating bands of frequent and infrequent detections. The pattern resembles the bright and dark fringes of light in a double-slit experiment.')) +
    takeaway('hits-and-fringes',t('จุดเดียวกับลายแถบบอกสมบัติอะไรของอิเล็กตรอน?', 'What does a single hit show, and what does the fringe pattern show?'),
      t('หนึ่งอิเล็กตรอนถูกตรวจพบในตำแหน่งเดียว การสะสมหลายเหตุการณ์เผยลายแทรกสอด จึงเป็นหลักฐานของสมบัติคลื่น', 'An electron is detected at one position. Many detections reveal interference fringes, which show wave behaviour.')));

  const hypothesis = group('derive-wavelength',t('จากโมเมนตัมของโฟตอนสู่สมมติฐานของเดอบรอยล์','From photon momentum to de Broglie’s hypothesis'),
    step(t('ทวนโมเมนตัมจากลูกบอลที่คุ้นเคย','Start with the momentum of a ball'),
      p(t('ลูกบอลมวล ' + math('m') + ' ที่เคลื่อนที่ด้วยอัตราเร็ว ' + math('v') + ' มีขนาดโมเมนตัม ' + math('p=mv') + ' โมเมนตัมชี้ไปในทิศเดียวกับความเร็ว เมื่อลูกบอลชนลูกที่อยู่นิ่ง ลูกที่ถูกชนเริ่มเคลื่อนที่เพราะได้รับโมเมนตัม สูตรนี้ใช้กับวัตถุมีมวลที่เคลื่อนที่ช้ากว่าแสงมาก',
          'A ball of mass ' + math('m') + ' moving at speed ' + math('v') + ' has momentum magnitude ' + math('p=mv') + '. Its momentum points in the direction of motion. If it hits a ball at rest, the second ball starts moving because it gains momentum. This formula applies to objects with mass moving much slower than light.'))) +
    step(t('โฟตอนมีโมเมนตัมได้อย่างไร','How can a photon have momentum?'),
      p(t('จากภาพการชน โฟตอนถ่ายโอนโมเมนตัมให้อิเล็กตรอนได้ แม้มวลนิ่งของโฟตอนเป็นศูนย์',
          'The collision model shows a photon transferring momentum to an electron even though the photon’s rest mass is zero.')) +
      '<div data-print-keep>' +
      p(t('เราหาโมเมนตัมของโฟตอนจากความสัมพันธ์ในทฤษฎีสัมพัทธภาพ โดย ' + math('E') + ' คือพลังงานรวม ' + math('p') + ' คือขนาดโมเมนตัม ' + math(r`m_0`) + ' คือมวลนิ่ง และ ' + math('c') + ' คืออัตราเร็วแสงในสุญญากาศ',
          'We find photon momentum from a relation in relativity. Here ' + math('E') + ' is total energy, ' + math('p') + ' is momentum magnitude, ' + math(r`m_0`) + ' is rest mass and ' + math('c') + ' is the speed of light in vacuum.')) +
      eq(r`E^2=(pc)^2+(m_0c^2)^2`) + '</div>' +
      '<div data-print-keep>' +
      p(t('แทนมวลนิ่งของโฟตอนเป็นศูนย์ แล้วถอดรากด้านบวก เพราะพลังงานและขนาดโมเมนตัมเป็นบวก',
          'Set the photon’s rest mass to zero and take the positive square root, since energy and momentum magnitude are positive.')) +
      alignedMath([
        r`E_\gamma^2 &=(p_\gamma c)^2`,
        r`E_\gamma &=p_\gamma c`,
        r`p_\gamma &=\frac{E_\gamma}{c}`,
      ]) + '</div>') +
    step(t('เขียนโมเมนตัมในรูปความยาวคลื่น','Write photon momentum in terms of wavelength'),
      p(t('พลังงานโฟตอนคือ ' + math(r`E_\gamma=hf`) + ' โดย ' + math('h') + ' คือค่าคงตัวของแพลงค์ เมื่อโฟตอนมีความยาวคลื่น ' + math(r`\lambda_\gamma`) + ' จะใช้ ' + math(r`c=f\lambda_\gamma`) + ' เพื่อแทนความถี่ แล้วนำพลังงานที่ได้กลับไปหาโมเมนตัม',
          'A photon’s energy is ' + math(r`E_\gamma=hf`) + ', where ' + math('h') + ' is the Planck constant. For a photon of wavelength ' + math(r`\lambda_\gamma`) + ', use ' + math(r`c=f\lambda_\gamma`) + ' to substitute for frequency. Then use that energy to find momentum.')) +
      alignedMath([
        r`E_\gamma &= hf=\frac{hc}{\lambda_\gamma}`,
        r`p_\gamma &= \frac{E_\gamma}{c}
                    =\frac{hc/\lambda_\gamma}{c}=\frac{h}{\lambda_\gamma}`,
        r`\lambda_\gamma &= \frac{h}{p_\gamma}`,
      ])) +
    p(t('ถึงตรงนี้เราได้ความสัมพันธ์ของโฟตอน เดอบรอยล์เสนอว่าอนุภาคของสสาร เช่น อิเล็กตรอน ควรมีความยาวคลื่นที่สัมพันธ์กับโมเมนตัมด้วยรูปเดียวกัน เรียก ' + math(r`\lambda`) + ' ว่าความยาวคลื่นเดอบรอยล์ ให้ ' + math('p') + ' เป็นขนาดโมเมนตัมของอนุภาค แล้วใช้การทดลองตรวจว่าค่าที่ทำนายได้ตรงกับที่วัดหรือไม่',
        'So far this relation is for photons. De Broglie proposed that matter particles such as electrons should have wavelengths related to their momentum in the same way. Call ' + math(r`\lambda`) + ' the de Broglie wavelength and let ' + math('p') + ' be the particle’s momentum magnitude. An experiment can test whether the predicted wavelength agrees with the measurement.')) +
    formula(1,r`\lambda=\frac{h}{p}`) +
    p(link(ipst,t('สสวท. Project 14 · หัวข้อ 19.3.1 (หนังสือหน้า 93–96)','IPST Project 14 · Section 19.3.1 (textbook pp. 93–96)')) + ' · ' +
      link('https://www.nobelprize.org/uploads/2016/04/broglie-lecture.pdf','de Broglie’s Nobel Lecture')));

  const nickel = group('nickel-and-scale',t('เดวิสสัน–เจอร์เมอร์ทดสอบสมมติฐานอย่างไร','How did Davisson and Germer test it?'),
    p(t('คลินตัน โจเซฟ เดวิสสัน และเลสเตอร์ ฮัลเบิร์ต เจอร์เมอร์ ใช้ความต่างศักย์เร่งอิเล็กตรอนให้พุ่งใส่ผลึกนิกเกิล การทดลองนี้ใช้ผลึกที่มีอะตอมเรียงตัวเป็นระเบียบ ตัวตรวจจับที่ปรับมุมได้วัดว่าลำอิเล็กตรอนกระเจิงออกไปในแต่ละทิศมากเพียงใด',
      'Clinton Joseph Davisson and Lester Halbert Germer accelerated electrons through a potential difference and aimed them at a nickel crystal. The atoms in the crystal are arranged regularly. A movable detector measured how strongly the electrons scattered in each direction.')) +
    '<div data-print-keep><div class="figure-grid nickel-figures">' +
    figure('davisson-germer-apparatus.png',t('หลอดอิเล็กตรอน ผลึกนิกเกิล และตัวตรวจจับที่ปรับมุมได้','Electron gun, nickel crystal and movable detector'),link(openstax + '6-5-de-broglies-matter-waves','OpenStax, Fig. 6.19')) +
    figure('davisson-germer-intensity.png',t('ความเข้มกับมุมกระเจิง · 54 V','Scattering intensity against angle · 54 V'),link(openstax + '6-5-de-broglies-matter-waves','OpenStax, Fig. 6.20')) +
    '</div>' +
    p(t('กราฟขวาเป็นผลเมื่อใช้ความต่างศักย์เร่ง 54 V แกนนอนคือมุมกระเจิง แกนตั้งคือความเข้มของลำอิเล็กตรอนที่ตัวตรวจจับรับได้ ไล่กราฟไปตามแกนนอน จะเห็นยอดเด่นใกล้ 50° แสดงว่าอิเล็กตรอนกระเจิงไปทางนี้มากกว่ามุมใกล้เคียง',
        'The graph on the right is for an accelerating potential of 54 V. The horizontal axis is the scattering angle and the vertical axis is the intensity of the scattered beam reaching the detector. Follow the horizontal axis to the peak near 50°, where more electrons are detected than at neighbouring angles.')) +
    '</div>' +
    p(t('ใช้มุมยอดร่วมกับระยะการเรียงตัวของอะตอมในผลึกเพื่ออนุมานความยาวคลื่น แล้วเทียบกับค่าที่ทำนายจากโมเมนตัมของอิเล็กตรอน',
        'Use the peak angle and the spacing of the atoms in the crystal to infer a wavelength. Then compare it with the prediction from the electron momentum.')) +
    table([t('ที่มาของค่า','Source'),t('ความยาวคลื่น','Wavelength')],[
      [t('อนุมานจากมุมยอดและแบบจำลองการเลี้ยวเบน','Inferred from the peak angle and a diffraction model'),'0.164 nm'],
      [t('คำนวณจากพลังงานของลำอิเล็กตรอนและสมการ (1)','Calculated from the beam energy and equation (1)'),'0.167 nm'],
    ]) +
    p(t('ค่าทั้งสองใกล้กัน จึงสนับสนุนสมมติฐานว่าลำอิเล็กตรอนมีสมบัติคลื่น ผลึกมีระยะระหว่างอะตอมใกล้ระดับความยาวคลื่นของอิเล็กตรอน จึงสังเกตการเลี้ยวเบนได้',
        'The two values agree closely, supporting wave behaviour in the beam. The distances between atoms in the crystal are of a similar scale to the electron wavelength, so diffraction can be observed.')) +
    takeaway('macroscopic-wavelength',t('เหตุใดเราจึงเห็นผลของการเลี้ยวเบนในอิเล็กตรอนได้ง่ายกว่าลูกบอลที่กำลังเคลื่อนที่?',
      'Why is diffraction easier to observe for electrons than for a moving ball?'),
      t('โมเมนตัมของลูกบอลทำให้ความยาวคลื่นเดอบรอยล์สั้นมากเมื่อเทียบกับสิ่งกีดขวางและช่องเปิดในชีวิตประจำวัน ตัวอย่าง 1 จะคำนวณให้เห็นความต่างของสเกล',
        'The ball’s momentum makes its de Broglie wavelength extremely short relative to everyday obstacles and openings. Example 1 quantifies the difference in scale.')));

  const momentum = group('choose-momentum',t('เลือกวิธีหาโมเมนตัมก่อนแทนสูตร','Choose a route to momentum before substituting'),
    p(t('ถ้าโจทย์ให้อัตราเร็วของอนุภาคที่เคลื่อนที่ช้ากว่าแสงมาก เราหาโมเมนตัมจาก ' + math('p=mv') + ' ได้เลย ถ้าโจทย์ให้พลังงานจลน์ ' + math('K') + ' มาแทน ให้เขียนอัตราเร็วเป็น ' + math('v=p/m') + ' แล้วแทนลงในสมการพลังงานจลน์',
      'If the particle is moving much slower than light and you know its speed, use ' + math('p=mv') + ' directly. If you are given kinetic energy ' + math('K') + ', write the speed as ' + math('v=p/m') + ' and substitute it into the kinetic-energy equation.')) +
    alignedMath([
      r`K&=\frac12mv^2=\frac12m\left(\frac p m\right)^2`,
      r`&=\frac{p^2}{2m}`,
      r`p^2&=2mK`,
    ]) + formula(2,r`p=\sqrt{2mK}`) +
    table([t('ข้อมูลตั้งต้น','Given information'),t('ลำดับคิด','Working route')],[
      [t('มวลและอัตราเร็ว','Mass and speed'), math('p=mv') + t(' แล้วใช้ (1)',' then (1)')],
      [t('มวลและพลังงานจลน์','Mass and kinetic energy'),t('ใช้ (2) หาโมเมนตัม แล้วใช้ (1)','Use (2) for momentum, then (1)')],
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

  return light + compton + electron + hypothesis + nickel + momentum + group('guided-examples',t('ตัวอย่างพาทำ','Guided examples'), constants(kit) + examples(kit));
}

function examples({t, task, worked}) {
  return [
    task('example-1',t('ตัวอย่าง 1 · อิเล็กตรอนกับลูกบอล','Example 1 · An electron and a ball'),
      t('ในหลอดสุญญากาศ อิเล็กตรอนเคลื่อนที่ด้วยอัตราเร็ว 4.00 × 10⁶ m/s นักเรียนโยนลูกบอลมวล 0.300 kg ด้วยอัตราเร็ว 12.0 m/s จงหาความยาวคลื่นเดอบรอยล์ของทั้งคู่และอธิบายว่าทำไมผลการเลี้ยวเบนของลูกบอลจึงสังเกตได้ยาก',
        'In a vacuum tube, an electron moves at 4.00 × 10⁶ m/s. A student throws a 0.300 kg ball at 12.0 m/s. Find both de Broglie wavelengths and explain why diffraction of the ball is hard to observe.'),
      worked(t('หาโมเมนตัมจากมวลกับอัตราเร็ว แล้วใช้สมการ (1) กับวัตถุแต่ละชนิด','Find momentum from mass and speed, then apply equation (1) to each object.'),[
        r`p_e &=m_ev_e=(9.11\times10^{-31}\,\mathrm{kg})(4.00\times10^6\,\mathrm{m/s})`,
        r`&=3.64\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`\lambda_e &=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{3.64\times10^{-24}\,\mathrm{kg\,m/s}}
              \approx1.82\times10^{-10}\,\mathrm m=0.182\,\mathrm{nm}`,
        r`p_{\mathrm{ball}} &=(0.300\,\mathrm{kg})(12.0\,\mathrm{m/s})=3.60\,\mathrm{kg\,m/s}`,
        r`\lambda_{\mathrm{ball}}&=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{3.60\,\mathrm{kg\,m/s}}
              =1.84\times10^{-34}\,\mathrm m`,
        r`\frac{\mathrm{J\,s}}{\mathrm{kg\,m/s}}&=\frac{(\mathrm{kg\,m^2/s^2})\,\mathrm s}{\mathrm{kg\,m/s}}=\mathrm m`,
      ],t('อิเล็กตรอนมีความยาวคลื่นในระดับระยะระหว่างอะตอม ส่วนความยาวคลื่นของลูกบอลสั้นมากเมื่อเทียบกับช่องเปิดหรือสิ่งกีดขวางใกล้ตัว',
        'The electron wavelength is on the scale of atomic spacings. The ball’s wavelength is extremely short compared with everyday openings or obstacles.')), {height:29}),
    task('example-2',t('ตัวอย่าง 2 · ความยาวคลื่นเท่ากัน','Example 2 · Equal wavelengths'),
      t('นักวิจัยให้ลำรังสีเอกซ์และลำอิเล็กตรอนมีความยาวคลื่นเท่ากันที่ 0.250 nm จงหาขนาดโมเมนตัมของโฟตอนและอิเล็กตรอน รวมทั้งพลังงานโฟตอนและพลังงานจลน์อิเล็กตรอนในหน่วย eV',
        'A researcher gives an X-ray beam and an electron beam the same wavelength, 0.250 nm. Find both momentum magnitudes, the photon energy and the electron kinetic energy in eV.'),
      worked(t('ความยาวคลื่นเท่ากันจึงใช้ค่า p เดียวกัน แล้วเลือกสมการพลังงานของแต่ละชนิด','The common wavelength gives a common momentum magnitude. Use the energy relation appropriate to each particle.'),[
        r`\lambda &=0.250\times10^{-9}\,\mathrm m`,
        r`p_\gamma=p_e&=\frac{6.626\times10^{-34}\,\mathrm{J\,s}}{0.250\times10^{-9}\,\mathrm m}
             =2.65\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`E_\gamma&=pc=(2.65\times10^{-24})(2.998\times10^8)\,\mathrm J
             \approx7.95\times10^{-16}\,\mathrm J`,
        r`E_\gamma&\approx\frac{7.95\times10^{-16}}{1.602\times10^{-19}}\,\mathrm{eV}
             =4.96\times10^3\,\mathrm{eV}`,
        r`K_e&=\frac{p^2}{2m_e}=\frac{(2.65\times10^{-24})^2}{2(9.11\times10^{-31})}\,\mathrm J
             \approx3.85\times10^{-18}\,\mathrm J`,
        r`K_e&\approx\frac{3.85\times10^{-18}}{1.602\times10^{-19}}\,\mathrm{eV}
             =24.1\,\mathrm{eV}`,
      ],t('ขนาดโมเมนตัมเท่ากัน โฟตอนมีพลังงานประมาณ 4.96 keV และอิเล็กตรอนมีพลังงานจลน์ประมาณ 24.1 eV',
        'The momentum magnitudes are equal. The photon energy is about 4.96 keV and the electron kinetic energy is about 24.1 eV.')), {height:31}),
    task('example-3',t('ตัวอย่าง 3 · เร่งอิเล็กตรอนและโปรตอน','Example 3 · Accelerating an electron and a proton'),
      t('อิเล็กตรอนและโปรตอนเริ่มจากหยุดนิ่งในคนละหลอด ทั้งคู่ถูกเร่งด้วยความต่างศักย์ขนาด 54.0 V โดยจัดขั้วให้แต่ละชนิดเร็วขึ้น จงหาความยาวคลื่นเดอบรอยล์ของทั้งคู่ และหาว่าของอิเล็กตรอนเป็นกี่เท่าของโปรตอน',
        'An electron and a proton start from rest in separate tubes. Both are accelerated through a potential difference of magnitude 54.0 V, with polarities chosen so each speeds up. Find both de Broglie wavelengths and their electron-to-proton ratio.'),
      worked(t('ขนาดประจุและขนาดความต่างศักย์เท่ากัน จึงได้พลังงานจลน์เท่ากัน ใช้ (2) หา p แล้วแทนใน (1)',
        'The charges have equal magnitudes and so do the accelerating potential differences. Both gain the same kinetic energy. Apply (2) for p and then (1).'),[
        r`K_e=K_p&=eU=(1.602\times10^{-19}\,\mathrm C)(54.0\,\mathrm V)`,
        r`&=8.65\times10^{-18}\,\mathrm J=54.0\,\mathrm{eV}`,
        r`p_e&=\sqrt{2(9.11\times10^{-31})(8.65\times10^{-18})}
             \approx3.97\times10^{-24}\,\mathrm{kg\,m/s}`,
        r`p_p&=\sqrt{2(1.67\times10^{-27})(8.65\times10^{-18})}
             \approx1.70\times10^{-22}\,\mathrm{kg\,m/s}`,
        r`\lambda_e&=\frac{h}{p_e}\approx0.167\,\mathrm{nm},\qquad
           \lambda_p=\frac{h}{p_p}\approx3.90\times10^{-3}\,\mathrm{nm}`,
        r`\frac{\lambda_e}{\lambda_p}&=\frac{p_p}{p_e}=\sqrt{\frac{m_p}{m_e}}\approx42.8`,
      ],t('อิเล็กตรอนมีความยาวคลื่นยาวกว่า ค่า 0.167 nm เชื่อมกับที่คำนวณเทียบการทดลองผลึกนิกเกิล',
        'The electron has the longer wavelength. The value 0.167 nm is the prediction used in the comparison with the nickel-crystal experiment.')), {height:31}),
    task('example-4',t('ตัวอย่าง 4 · จากแสงตกกระทบถึงโฟโตอิเล็กตรอน','Example 4 · From incident light to photoelectrons'),
      t('นักเรียนฉายแสงความยาวคลื่นประมาณ 413.3 nm ลงบนโลหะที่มีฟังก์ชันงาน 2.50 eV จงหาพลังงานจลน์สูงสุดและความยาวคลื่นเดอบรอยล์ของโฟโตอิเล็กตรอนที่มีพลังงานจลน์สูงสุด',
        'A student illuminates a metal with light of wavelength about 413.3 nm. Its work function is 2.50 eV. Find the maximum kinetic energy and the de Broglie wavelength of a photoelectron with that energy.'),
      worked(t('เริ่มจากความยาวคลื่นของแสง หักฟังก์ชันงาน แล้วใช้ (2) และ (1) กับอิเล็กตรอน',
        'Start with the wavelength of the light, subtract the work function, then apply (2) and (1) to the electron.'),[
        r`E_\gamma&=\frac{(6.626\times10^{-34}\,\mathrm{J\,s})(2.998\times10^8\,\mathrm{m/s})}
                         {413.3\times10^{-9}\,\mathrm m}
                  \approx4.81\times10^{-19}\,\mathrm J`,
        r`&\approx3.00\,\mathrm{eV}`,
        r`K_{\max}&=E_\gamma-W\approx(3.00-2.50)\,\mathrm{eV}=0.50\,\mathrm{eV}`,
        r`K_{\max}&\approx(0.50)(1.602\times10^{-19})\,\mathrm J
                   \approx8.0\times10^{-20}\,\mathrm J`,
        r`p_{\max}&=\sqrt{2m_eK_{\max}}\approx3.8\times10^{-25}\,\mathrm{kg\,m/s}`,
        r`\lambda_e&=\frac{h}{p_{\max}}\approx1.7\times10^{-9}\,\mathrm m=1.7\,\mathrm{nm}`,
      ],t('413.3 nm เป็นความยาวคลื่นของแสงที่ฉาย ส่วน 1.7 nm เป็นความยาวคลื่นเดอบรอยล์ของอิเล็กตรอนที่โจทย์ถาม',
        'The 413.3 nm value describes the incident light. The requested electron wavelength is 1.7 nm.')), {height:32}),
  ].join('');
}
