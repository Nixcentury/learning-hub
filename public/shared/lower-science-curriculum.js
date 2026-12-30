// IPST Basic Science and Technology, lower secondary, revised 2560.
// Source: printed tables of contents (preview page 8), book IDs below.
// Codes are permanent notebook and link identities. Keep page numbers and translations separate.
const levels = [];
let level, unit;
function year(n) {
  level = { id: 'm' + n, th: 'ม.' + n, en: 'Year ' + (n + 7), chapters: [] };
  levels.push(level);
}
function section(book, number, th, en) {
  unit = { book, number, th, en };
}
function chapter(n, th, en, rows) {
  const code = `${level.id}-b${unit.book}-u${String(unit.number).padStart(2, '0')}-${n ? 'c0' + n : 'intro'}`;
  const titleTh = `ม.${level.id.slice(1)} เล่ม ${unit.book} หน่วย ${unit.number} ${unit.th}`;
  const titleEn = `${level.en} Book ${unit.book} Unit ${unit.number} ${unit.en}`;
  const topics = rows.map(([id, page, thai, english]) => {
    const activity = id === 'activity';
    const key = typeof id === 'number' ? 't0' + id : id;
    const prefixTh = activity ? 'กิจกรรมท้ายบท · ' : n ? 'เรื่องที่ ' + id + ' ' : '';
    const prefixEn = activity ? 'Chapter activity · ' : n ? 'Topic ' + id + ' ' : '';
    return [key, prefixTh + thai, prefixEn + english, page];
  });
  level.chapters.push([code, n, n ? titleTh + ' › บทที่ ' + n + ' ' + th : titleTh,
    n ? titleEn + ' › Chapter ' + n + ' ' + en : titleEn, topics, unit]);
}
function intro(th, en, rows = [['overview', 1, th, en]]) {
  section(1, 1, th, en);
  chapter(0, '', '', rows);
}

// M1 • 5522840165978 / 5522840165985
year(1);
intro('เรียนรู้วิทยาศาสตร์อย่างไร', 'How we learn science', [
  ['importance', 2, 'ความสำคัญและความหมายของวิทยาศาสตร์', 'What science means and why it matters'],
  ['method', 4, 'กระบวนการทำงานของนักวิทยาศาสตร์', 'How scientists work'],
  ['skills', 8, 'ทักษะกระบวนการทางวิทยาศาสตร์', 'Science process skills'],
]);
section(1, 2, 'สารบริสุทธิ์', 'Pure substances');
chapter(1, 'สมบัติของสารบริสุทธิ์', 'Properties of pure substances', [
  [1, 15, 'จุดเดือดและจุดหลอมเหลว', 'Boiling and melting points'],
  [2, 23, 'ความหนาแน่น', 'Density'],
  ['activity', 31, 'ทราบประเภทของพลาสติกได้อย่างไร', 'How can we identify types of plastic?'],
]);
chapter(2, 'การจำแนกและองค์ประกอบของสารบริสุทธิ์', 'Classification and composition of pure substances', [
  [1, 39, 'การจำแนกสารบริสุทธิ์', 'Classifying pure substances'],
  [2, 49, 'โครงสร้างอะตอม', 'Atomic structure'],
  [3, 53, 'การจำแนกธาตุและการใช้ประโยชน์', 'Classification and uses of elements'],
  ['activity', 60, 'การนำธาตุไปใช้มีผลอย่างไรบ้าง', 'What are the effects of using elements?'],
]);
section(1, 3, 'หน่วยพื้นฐานของสิ่งมีชีวิต', 'The basic unit of life');
chapter(1, 'เซลล์', 'Cells', [
  [1, 77, 'การศึกษาเซลล์ด้วยกล้องจุลทรรศน์', 'Studying cells under a microscope'],
  [2, 88, 'โครงสร้างและหน้าที่ของเซลล์', 'Cell structure and function'],
  ['activity', 100, 'แบบจำลองของเซลล์เป็นอย่างไร', 'What does a cell model look like?'],
]);
chapter(2, 'การลำเลียงสารเข้าออกเซลล์', 'Transport across cell membranes', [
  [1, 109, 'การแพร่', 'Diffusion'],
  [2, 115, 'ออสโมซิส', 'Osmosis'],
  ['activity', 123, 'เพราะเหตุใดน้ำหนักของไข่ไก่จึงเปลี่ยนแปลง', 'Why does the weight of an egg change?'],
]);
section(1, 4, 'การดำรงชีวิตของพืช', 'Plant life processes');
chapter(1, 'การสืบพันธุ์และการขยายพันธุ์พืชดอก', 'Reproduction and propagation of flowering plants', [
  [1, 135, 'การสืบพันธุ์แบบอาศัยเพศและไม่อาศัยเพศของพืชดอก', 'Sexual and asexual reproduction in flowering plants'],
  [2, 150, 'การขยายพันธุ์พืชดอก', 'Propagating flowering plants'],
  ['activity', 157, 'ผลของพืชเกิดขึ้นได้อย่างไร', 'How do fruits form?'],
]);
chapter(2, 'การสังเคราะห์ด้วยแสง', 'Photosynthesis', [
  [1, 163, 'ปัจจัยและผลผลิตของการสังเคราะห์ด้วยแสง', 'Factors affecting photosynthesis and its products'],
  ['activity', 173, 'อาหารของเราเกี่ยวข้องกับการสังเคราะห์ด้วยแสงอย่างไร', 'How is our food linked to photosynthesis?'],
]);
chapter(3, 'การลำเลียงน้ำ ธาตุอาหาร และอาหารของพืช', 'Transport of water, minerals and food in plants', [
  [1, 177, 'ธาตุอาหารของพืช', 'Plant nutrients'],
  [2, 184, 'การลำเลียงในพืช', 'Transport in plants'],
  ['activity', 191, 'ทำอย่างไรให้พืชมีผลผลิตตามต้องการ', 'How can we achieve the desired crop yield?'],
]);
section(2, 5, 'พลังงานความร้อน', 'Thermal energy');
chapter(1, 'ความร้อนกับการเปลี่ยนแปลงของสสาร', 'Heat and changes in matter', [
  [1, 4, 'แบบจำลองอนุภาคของสสารในแต่ละสถานะ', 'Particle models of the states of matter'],
  [2, 11, 'ความร้อนกับการเปลี่ยนแปลงอุณหภูมิของสสาร', 'Heat and temperature changes'],
  [3, 28, 'ความร้อนกับการขยายตัวหรือหดตัวของสสาร', 'Thermal expansion and contraction'],
  [4, 43, 'ความร้อนกับการเปลี่ยนสถานะของสสาร', 'Heat and changes of state'],
  ['activity', 58, 'ค่าความร้อนจำเพาะของสารเกี่ยวข้องกับสิ่งมีชีวิตและสิ่งแวดล้อมอย่างไร', 'How does specific heat capacity affect life and the environment?'],
]);
chapter(2, 'การถ่ายโอนความร้อน', 'Heat transfer', [
  [1, 64, 'การถ่ายโอนความร้อนในชีวิตประจำวัน', 'Heat transfer in everyday life'],
  [2, 78, 'สมดุลความร้อน', 'Thermal equilibrium'],
  ['activity', 88, 'สร้างตู้ขนส่งสินค้ากันความร้อนได้อย่างไร', 'How can we build an insulated shipping container?'],
]);
section(2, 6, 'กระบวนการเปลี่ยนแปลงลมฟ้าอากาศ', 'Weather processes');
chapter(1, 'ลมฟ้าอากาศรอบตัว', 'Weather around us', [
  [1, 103, 'บรรยากาศของเรา', 'Our atmosphere'],
  [2, 109, 'อุณหภูมิอากาศ', 'Air temperature'],
  [3, 117, 'ความกดอากาศและลม', 'Air pressure and wind'],
  [4, 130, 'ความชื้น', 'Humidity'],
  [5, 139, 'เมฆและฝน', 'Clouds and rain'],
  [6, 150, 'การพยากรณ์อากาศ', 'Weather forecasting'],
  ['activity', 156, 'เฝ้าระวังและป้องกันอันตรายจากการเปลี่ยนแปลงลมฟ้าอากาศอย่างฉับพลันได้อย่างไร', 'How can we monitor and prepare for sudden weather changes?'],
]);
chapter(2, 'มนุษย์และการเปลี่ยนแปลงลมฟ้าอากาศ', 'People and changing weather', [
  [1, 164, 'พายุ', 'Storms'],
  [2, 171, 'การเปลี่ยนแปลงภูมิอากาศโลก', 'Global climate change'],
  ['activity', 180, 'ปฏิบัติตนอย่างไรเพื่อรับมือกับการเปลี่ยนแปลงภูมิอากาศโลกในอนาคต', 'How can we prepare for future climate change?'],
]);

// M2 • 5522840165992 / 5522840166005
year(2);
intro('ธรรมชาติของวิทยาศาสตร์', 'The nature of science');
section(1, 2, 'สารละลาย', 'Solutions');
chapter(1, 'องค์ประกอบของสารละลายและปัจจัยที่มีผลต่อสภาพละลายได้', 'Components of solutions and factors affecting solubility', [
  [1, 12, 'องค์ประกอบของสารละลาย', 'Components of a solution'],
  [2, 17, 'สภาพละลายได้และปัจจัยที่มีผลต่อสภาพละลายได้', 'Solubility and the factors affecting it'],
  ['activity', 26, 'การใช้ตัวทำละลายอย่างถูกต้องและปลอดภัยทำได้อย่างไร', 'How can we use solvents correctly and safely?'],
]);
chapter(2, 'ความเข้มข้นของสารละลาย', 'Concentration of solutions', [
  [1, 31, 'ความเข้มข้นของสารละลายในหน่วยร้อยละ', 'Percentage concentration'],
  ['activity', 41, 'นำสารละลายที่มีความเข้มข้นต่าง ๆ มาใช้ประโยชน์ได้อย่างไร', 'How can we use solutions of different concentrations?'],
]);
section(1, 3, 'ร่างกายมนุษย์', 'The human body');
chapter(1, 'ระบบอวัยวะในร่างกายของเรา', 'Human organ systems', [
  [1, 52, 'ระบบหมุนเวียนเลือด', 'The circulatory system'],
  [2, 68, 'ระบบหายใจ', 'The respiratory system'],
  [3, 82, 'ระบบขับถ่าย', 'The excretory system'],
  [4, 87, 'ระบบประสาท', 'The nervous system'],
  [5, 98, 'ระบบสืบพันธุ์', 'The reproductive system'],
  ['activity', 112, 'ระบบของร่างกายมนุษย์กับสถานีอวกาศเหมือนหรือต่างกันอย่างไร', 'How do human body systems compare with space station systems?'],
]);
section(1, 4, 'การเคลื่อนที่และแรง', 'Motion and forces');
chapter(1, 'การเคลื่อนที่', 'Motion', [
  [1, 129, 'ตำแหน่งของวัตถุ ระยะทาง และการกระจัด', 'Position, distance and displacement'],
  [2, 144, 'อัตราเร็วและความเร็ว', 'Speed and velocity'],
  ['activity', 159, 'เดินทางมาโรงเรียนได้เร็วหรือช้า', 'How fast do we travel to school?'],
]);
chapter(2, 'แรงในชีวิตประจำวัน', 'Forces in everyday life', [
  [1, 166, 'แรงลัพธ์', 'Resultant force'],
  [2, 183, 'แรงเสียดทาน', 'Friction'],
  [3, 196, 'แรงและความดันของของเหลว', 'Force and pressure in liquids'],
  [4, 205, 'แรงพยุงของของเหลว', 'Upthrust in liquids'],
  [5, 216, 'โมเมนต์ของแรง', 'Moment of a force'],
  [6, 231, 'แรงและสนามของแรง', 'Forces and fields'],
  ['activity', 246, 'สร้างรถไฟ Maglev ได้อย่างไร', 'How can we build a maglev train?'],
]);
section(2, 5, 'งานและพลังงาน', 'Work and energy');
chapter(1, 'งาน กำลัง และเครื่องกลอย่างง่าย', 'Work, power and simple machines', [
  [1, 3, 'งานและกำลัง', 'Work and power'],
  [2, 16, 'เครื่องกลอย่างง่าย', 'Simple machines'],
  ['activity', 35, 'สร้างเครื่องทุ่นแรงของคุณยายได้อย่างไร', 'How can we build a labour-saving device for Grandma?'],
]);
chapter(2, 'พลังงานกลและกฎการอนุรักษ์พลังงาน', 'Mechanical energy and conservation of energy', [
  [1, 42, 'พลังงานศักย์โน้มถ่วงและพลังงานจลน์', 'Gravitational potential energy and kinetic energy'],
  [2, 51, 'กฎการอนุรักษ์พลังงาน', 'The law of conservation of energy'],
  ['activity', 62, 'ออกแบบรางรถไฟเหาะจำลองได้อย่างไร', 'How can we design a model roller coaster track?'],
]);
section(2, 6, 'การแยกสาร', 'Separation of substances');
chapter(1, 'การแยกสารและการนำไปใช้', 'Separation techniques and applications', [
  [1, 77, 'วิธีการแยกสาร', 'Methods of separation'],
  [2, 97, 'การนำความรู้เรื่องการแยกสารไปใช้ประโยชน์', 'Applications of separation techniques'],
  ['activity', 101, 'การผลิตน้ำตาลทรายใช้วิธีการใดบ้างในการแยกสาร', 'Which separation methods are used to produce sugar?'],
]);
section(2, 7, 'โลกและการเปลี่ยนแปลง', 'Our changing Earth');
chapter(1, 'โครงสร้างภายในโลกและการเปลี่ยนแปลงบนผิวโลก', 'Earth’s interior and changes at the surface', [
  [1, 113, 'โครงสร้างภายในโลก', 'Earth’s internal structure'],
  [2, 121, 'กระบวนการเปลี่ยนแปลงทางธรณีวิทยาบนผิวโลก', 'Geological processes at Earth’s surface'],
  ['activity', 141, 'ภูมิลักษณ์บนผิวโลกเกิดขึ้นได้อย่างไร', 'How do landforms develop?'],
]);
chapter(2, 'ดินและน้ำ', 'Soil and water', [
  [1, 146, 'ดิน ชั้นดินและชั้นหน้าตัดดิน', 'Soil, soil horizons and soil profiles'],
  [2, 162, 'แหล่งน้ำผิวดินและแหล่งน้ำใต้ดิน', 'Surface water and groundwater'],
  ['activity', 178, 'ใช้น้ำอย่างไรให้มีน้ำใช้อย่างยั่งยืน', 'How can we use water sustainably?'],
]);
chapter(3, 'ภัยธรรมชาติบนผิวโลก', 'Natural hazards at Earth’s surface', [
  [1, 184, 'ภัยธรรมชาติจากน้ำท่วม แผ่นดินถล่ม และการกัดเซาะชายฝั่ง', 'Floods, landslides and coastal erosion'],
  [2, 197, 'ภัยธรรมชาติจากหลุมยุบและแผ่นดินทรุด', 'Sinkholes and land subsidence'],
  ['activity', 205, 'มีวิธีแก้ปัญหาน้ำท่วมอย่างไรบ้าง', 'How can we address flooding?'],
]);
section(2, 8, 'ทรัพยากรพลังงาน', 'Energy resources');
chapter(1, 'แหล่งพลังงาน', 'Energy sources', [
  [1, 219, 'เชื้อเพลิงซากดึกดำบรรพ์', 'Fossil fuels'],
  [2, 230, 'พลังงานทดแทน', 'Alternative energy'],
  ['activity', 242, 'การใช้พลังงานในอนาคตควรเป็นอย่างไร', 'How should we use energy in the future?'],
]);

// M3 • 5522840166012 / 5522840166029
year(3);
intro('วิทยาศาสตร์กับการแก้ปัญหา', 'Science and problem solving');
section(1, 2, 'พันธุศาสตร์', 'Genetics');
chapter(1, 'การถ่ายทอดลักษณะทางพันธุกรรม', 'Inheritance', [
  [1, 16, 'โครโมโซมและการค้นพบของเมนเดล', 'Chromosomes and Mendel’s discoveries'],
  [2, 40, 'โครโมโซมของมนุษย์และความผิดปกติทางพันธุกรรม', 'Human chromosomes and genetic disorders'],
  [3, 60, 'สิ่งมีชีวิตดัดแปรพันธุกรรม', 'Genetically modified organisms'],
  ['activity', 66, 'จริยธรรมด้านพันธุศาสตร์ของนักเรียนเป็นอย่างไร', 'What are your views on ethics in genetics?'],
]);
section(1, 3, 'คลื่นและแสง', 'Waves and light');
chapter(1, 'คลื่น', 'Waves', [
  [1, 81, 'คลื่นกล', 'Mechanical waves'],
  [2, 93, 'คลื่นแม่เหล็กไฟฟ้า', 'Electromagnetic waves'],
  ['activity', 98, 'สร้างเครื่องมือตรวจสอบสเปกตรัมของแสงได้อย่างไร', 'How can we build a device to examine a light spectrum?'],
]);
chapter(2, 'แสง', 'Light', [
  [1, 105, 'การสะท้อนของแสง', 'Reflection of light'],
  [2, 133, 'การหักเหของแสง', 'Refraction of light'],
  [3, 160, 'ความสว่าง', 'Illuminance'],
  ['activity', 164, 'สร้างโพรเจกเตอร์อย่างง่ายด้วยตัวเองได้อย่างไร', 'How can we make a simple projector?'],
]);
section(1, 4, 'ระบบสุริยะของเรา', 'Our Solar System');
chapter(1, 'ปฏิสัมพันธ์ในระบบสุริยะ', 'Interactions in the Solar System', [
  [1, 184, 'แรงโน้มถ่วงระหว่างดวงอาทิตย์กับดาวบริวาร', 'Gravity between the Sun and orbiting bodies'],
  [2, 195, 'ปรากฏการณ์ที่เกิดจากการเคลื่อนที่ของโลกรอบดวงอาทิตย์', 'Effects of Earth’s orbit around the Sun'],
  [3, 209, 'ปรากฏการณ์ที่เกิดจากปฏิสัมพันธ์ระหว่างดวงอาทิตย์ โลก และดวงจันทร์', 'Effects of interactions between the Sun, Earth and Moon'],
  [4, 221, 'เทคโนโลยีอวกาศ', 'Space technology'],
  ['activity', 243, 'ดูดาววันไหนกันดี', 'When should we go stargazing?'],
]);
section(2, 5, 'ปฏิกิริยาเคมีและวัสดุในชีวิตประจำวัน', 'Chemical reactions and materials in everyday life');
chapter(1, 'ปฏิกิริยาเคมี', 'Chemical reactions', [
  [1, 4, 'การเกิดปฏิกิริยาเคมี', 'How chemical reactions occur'],
  [2, 15, 'ปฏิกิริยาเคมีรอบตัว', 'Chemical reactions around us'],
  ['activity', 31, 'ออกแบบวิธีการลดปริมาณแก๊สเรือนกระจกได้อย่างไร', 'How can we design a way to reduce greenhouse gases?'],
]);
chapter(2, 'วัสดุในชีวิตประจำวัน', 'Everyday materials', [
  [1, 38, 'วัสดุรอบตัว', 'Materials around us'],
  ['activity', 51, 'ใช้วัสดุในชีวิตประจำวันอย่างไรให้ประหยัดและคุ้มค่า', 'How can we use everyday materials efficiently?'],
]);
section(2, 6, 'ไฟฟ้า', 'Electricity');
chapter(1, 'วงจรไฟฟ้าอย่างง่าย', 'Simple electric circuits', [
  [1, 64, 'ปริมาณทางไฟฟ้า', 'Electrical quantities'],
  [2, 81, 'วงจรไฟฟ้าแบบอนุกรมและแบบขนาน', 'Series and parallel circuits'],
  ['activity', 93, 'ออกแบบวงจรไฟฟ้าในห้องได้อย่างไร', 'How can we design a circuit for a room?'],
]);
chapter(2, 'ไฟฟ้าในชีวิตประจำวัน', 'Electricity in everyday life', [
  [1, 101, 'พลังงานไฟฟ้า', 'Electrical energy'],
  [2, 116, 'อิเล็กทรอนิกส์', 'Electronics'],
  ['activity', 142, 'Smart Farming ทำได้อย่างไร', 'How does smart farming work?'],
]);
section(2, 7, 'ระบบนิเวศและความหลากหลายทางชีวภาพ', 'Ecosystems and biodiversity');
chapter(1, 'ระบบนิเวศ', 'Ecosystems', [
  [1, 159, 'องค์ประกอบของระบบนิเวศ', 'Components of an ecosystem'],
  [2, 164, 'ความสัมพันธ์ของสิ่งมีชีวิตในระบบนิเวศ', 'Relationships between organisms in an ecosystem'],
  ['activity', 180, 'เราจะดูแลรักษาระบบนิเวศในท้องถิ่นได้อย่างไร', 'How can we protect local ecosystems?'],
]);
chapter(2, 'ความหลากหลายทางชีวภาพ', 'Biodiversity', [
  [1, 185, 'ความหลากหลายของชนิดสิ่งมีชีวิต', 'Species diversity'],
  ['activity', 196, 'ความหลากหลายทางชีวภาพมีความสำคัญอย่างไร', 'Why is biodiversity important?'],
]);

export default levels;
