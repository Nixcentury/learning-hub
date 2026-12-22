// Stable codes are part of shared links and notebook IDs. Never renumber on reorder.
// Chapter: [code, display number, Thai, English, topics]. Topic: [code, Thai, English].
export default [
  { id: 'A', th: 'ทฤษฎีจำนวน', en: 'Number theory', chapters: [
    ['comp-a1', 'A1', 'การหารลงตัว', 'Divisibility', [
      ['t01', 'เกณฑ์การหารลงตัว', 'Divisibility rules'],
      ['t02', 'การหารมีเศษ', 'Division with remainder'],
    ]],
    ['comp-a2', 'A2', 'จำนวนเฉพาะ', 'Primes', [
      ['t01', 'การทดสอบจำนวนเฉพาะ', 'Primality tests'],
      ['t02', 'การแยกตัวประกอบเฉพาะ', 'Prime factorization'],
    ]],
    ['comp-a3', 'A3', 'ห.ร.ม. และ ค.ร.น.', 'GCD and LCM', [
      ['t01', 'ขั้นตอนวิธีของยุคลิด', 'Euclidean algorithm'],
      ['t02', 'โจทย์ ห.ร.ม. และ ค.ร.น.', 'GCD and LCM problems'],
    ]],
    ['comp-a4', 'A4', 'ตัวหาร', 'Divisors', [
      ['t01', 'จำนวนตัวหาร', 'Counting divisors'],
      ['t02', 'ผลบวกของตัวหาร', 'Sum of divisors'],
    ]],
    ['comp-a5', 'A5', 'เลขคณิตมอดุลาร์', 'Modular arithmetic', [
      ['t01', 'การบวกและคูณเศษเหลือ', 'Adding and multiplying residues'],
      ['t02', 'เลขยกกำลังกับเศษเหลือ', 'Powers and residues'],
    ]],
    ['comp-a6', 'A6', 'สมภาค', 'Congruences', [
      ['t01', 'สมการสมภาคเชิงเส้น', 'Linear congruences'],
      ['t02', 'ระบบสมภาค', 'Systems of congruences'],
    ]],
    ['comp-a7', 'A7', 'เลขโดดและคาบ', 'Digits and cycles', [
      ['t01', 'เลขหลักหน่วย', 'Units digits'],
      ['t02', 'คาบของเลขยกกำลัง', 'Power cycles'],
    ]],
    ['comp-a8', 'A8', 'สมการไดโอแฟนไทน์', 'Diophantine equations', [
      ['t01', 'สมการเชิงเส้นในจำนวนเต็ม', 'Linear integer equations'],
      ['t02', 'การแยกตัวประกอบเพื่อหาคำตอบ', 'Factoring for integer solutions'],
    ]],
    ['comp-a9', 'A9', 'ระบบฐาน', 'Number bases', [
      ['t01', 'การแปลงฐาน', 'Base conversion'],
      ['t02', 'การคำนวณในฐานต่าง ๆ', 'Arithmetic across bases'],
    ]],
    ['comp-a10', 'A10', 'ทฤษฎีบทเกี่ยวกับจำนวนเฉพาะ', 'Prime number theorems', [
      ['t01', 'ทฤษฎีบทเล็กของแฟร์มา', 'Fermat’s little theorem'],
      ['t02', 'ทฤษฎีบทของวิลสัน', 'Wilson’s theorem'],
    ]],
  ] },
  { id: 'B', th: 'พีชคณิต', en: 'Algebra', chapters: [
    ['comp-b1', 'B1', 'เทคนิคการคำนวณ', 'Calculation techniques', [
      ['t01', 'การจัดกลุ่ม', 'Regrouping'],
      ['t02', 'การหาผลบวกอย่างรวดเร็ว', 'Fast summation'],
    ]],
    ['comp-b2', 'B2', 'เอกลักษณ์พีชคณิต', 'Algebraic identities', [
      ['t01', 'กำลังสองและกำลังสาม', 'Squares and cubes'],
      ['t02', 'นิพจน์สมมาตร', 'Symmetric expressions'],
    ]],
    ['comp-b3', 'B3', 'การแยกตัวประกอบขั้นสูง', 'Advanced factoring', [
      ['t01', 'การเพิ่มและลดพจน์', 'Adding and subtracting terms'],
      ['t02', 'การเปลี่ยนตัวแปร', 'Substitution'],
    ]],
    ['comp-b4', 'B4', 'เศษส่วนพีชคณิต', 'Algebraic fractions', [
      ['t01', 'การลดรูป', 'Simplification'],
      ['t02', 'สมการเศษส่วน', 'Rational equations'],
    ]],
    ['comp-b5', 'B5', 'กรณฑ์', 'Radicals', [
      ['t01', 'การกำจัดกรณฑ์ที่ตัวส่วน', 'Rationalizing denominators'],
      ['t02', 'สมการติดกรณฑ์', 'Radical equations'],
    ]],
    ['comp-b6', 'B6', 'ระบบสมการ', 'Systems of equations', [
      ['t01', 'ระบบสมการสมมาตร', 'Symmetric systems'],
      ['t02', 'ระบบสมการไม่เชิงเส้น', 'Nonlinear systems'],
    ]],
    ['comp-b7', 'B7', 'พหุนาม', 'Polynomials', [
      ['t01', 'ทฤษฎีบทเศษเหลือ', 'Remainder theorem'],
      ['t02', 'ทฤษฎีบทตัวประกอบ', 'Factor theorem'],
    ]],
    ['comp-b8', 'B8', 'สูตรของเวียตา', 'Vieta’s formulas', [
      ['t01', 'ผลบวกและผลคูณของราก', 'Sum and product of roots'],
      ['t02', 'การสร้างสมการจากราก', 'Constructing equations from roots'],
    ]],
    ['comp-b9', 'B9', 'อสมการและค่าสุดขีด', 'Inequalities and extrema', [
      ['t01', 'ค่าเฉลี่ยเลขคณิตและเรขาคณิต', 'AM–GM inequality'],
      ['t02', 'ค่าสูงสุดและค่าต่ำสุด', 'Maxima and minima'],
    ]],
    ['comp-b10', 'B10', 'ลำดับและอนุกรม', 'Sequences and series', [
      ['t01', 'ลำดับเลขคณิตและเรขาคณิต', 'Arithmetic and geometric sequences'],
      ['t02', 'ผลบวกแบบหักล้าง', 'Telescoping sums'],
    ]],
  ] },
  { id: 'C', th: 'เรขาคณิต', en: 'Geometry', chapters: [
    ['comp-c1', 'C1', 'มุมและเส้นขนาน', 'Angles and parallels', [
      ['t01', 'การไล่มุม', 'Angle chasing'],
      ['t02', 'เส้นขนานและเส้นตัด', 'Parallel lines and transversals'],
    ]],
    ['comp-c2', 'C2', 'สามเหลี่ยมและความเท่ากันทุกประการ', 'Triangle congruence', [
      ['t01', 'สามเหลี่ยมหน้าจั่ว', 'Isosceles triangles'],
      ['t02', 'การพิสูจน์ความเท่ากันทุกประการ', 'Congruence proofs'],
    ]],
    ['comp-c3', 'C3', 'ความคล้ายและอัตราส่วน', 'Similarity and ratios', [
      ['t01', 'สามเหลี่ยมคล้าย', 'Similar triangles'],
      ['t02', 'ส่วนของเส้นตรงเชื่อมจุดกึ่งกลาง', 'Triangle midsegment'],
    ]],
    ['comp-c4', 'C4', 'อัตราส่วนพื้นที่', 'Area ratios', [
      ['t01', 'ฐานร่วมหรือความสูงร่วม', 'Common bases or heights'],
      ['t02', 'การแบ่งพื้นที่', 'Area partitions'],
    ]],
    ['comp-c5', 'C5', 'การหาความยาว', 'Lengths', [
      ['t01', 'ทฤษฎีบทพีทาโกรัส', 'Pythagorean theorem'],
      ['t02', 'สามเหลี่ยมมุมฉากพิเศษ', 'Special right triangles'],
    ]],
    ['comp-c6', 'C6', 'จุดศูนย์กลางของสามเหลี่ยม', 'Triangle centers', [
      ['t01', 'จุดตัดเส้นมัธยฐานและเส้นสูง', 'Centroid and orthocenter'],
      ['t02', 'วงกลมแนบในและวงกลมล้อมรอบ', 'Incircle and circumcircle'],
    ]],
    ['comp-c7', 'C7', 'เส้นตัดในสามเหลี่ยม', 'Triangle transversals', [
      ['t01', 'ทฤษฎีบทเซวา', 'Ceva’s theorem'],
      ['t02', 'ทฤษฎีบทเมเนลอส', 'Menelaus’ theorem'],
    ]],
    ['comp-c8', 'C8', 'เส้นจากจุดยอดไปยังด้านตรงข้าม', 'Cevians', [
      ['t01', 'ทฤษฎีบทสจวร์ต', 'Stewart’s theorem'],
      ['t02', 'ทฤษฎีบทอะพอลโลเนียส', 'Apollonius’ theorem'],
    ]],
    ['comp-c9', 'C9', 'วงกลม', 'Circles', [
      ['t01', 'มุมและคอร์ด', 'Angles and chords'],
      ['t02', 'เส้นสัมผัสและวงกลมสองวง', 'Tangents and two circles'],
    ]],
    ['comp-c10', 'C10', 'กำลังของจุดและสี่เหลี่ยมในวงกลม', 'Power of a point and cyclic quadrilaterals', [
      ['t01', 'กำลังของจุด', 'Power of a point'],
      ['t02', 'ทฤษฎีบทปโตเลมี', 'Ptolemy’s theorem'],
    ]],
    ['comp-c11', 'C11', 'ทฤษฎีบทพิเศษ', 'Special theorems', [
      ['t01', 'ทฤษฎีบทวาริญง', 'Varignon’s theorem'],
      ['t02', 'ทฤษฎีบทวีวียานี', 'Viviani’s theorem'],
      ['t03', 'ทฤษฎีบทผีเสื้อ', 'Butterfly theorem'],
      ['t04', 'เส้นออยเลอร์และวงกลมเก้าจุด', 'Euler line and nine-point circle'],
      ['t05', 'เส้นซิมสัน', 'Simson line'],
    ]],
    ['comp-c12', 'C12', 'การสร้างเส้นช่วย', 'Auxiliary constructions', [
      ['t01', 'การต่อด้านและลากเส้นขนาน', 'Extending sides and drawing parallels'],
      ['t02', 'การสร้างวงกลมช่วย', 'Auxiliary circles'],
    ]],
    ['comp-c13', 'C13', 'เรขาคณิตวิเคราะห์และการแปลง', 'Coordinates and transformations', [
      ['t01', 'การกำหนดพิกัด', 'Coordinate methods'],
      ['t02', 'การสะท้อนและหมุน', 'Reflection and rotation'],
    ]],
    ['comp-c14', 'C14', 'เรขาคณิตสามมิติ', 'Solid geometry', [
      ['t01', 'พื้นที่ผิวและรูปคลี่', 'Surface areas and nets'],
      ['t02', 'อัตราส่วนปริมาตร', 'Volume ratios'],
    ]],
  ] },
  { id: 'D', th: 'การนับและความน่าจะเป็น', en: 'Counting and probability', chapters: [
    ['comp-d1', 'D1', 'หลักการนับ', 'Counting principles', [
      ['t01', 'หลักการบวก', 'Addition rule'],
      ['t02', 'หลักการคูณ', 'Multiplication rule'],
    ]],
    ['comp-d2', 'D2', 'การเรียงและการเลือก', 'Permutations and combinations', [
      ['t01', 'การเรียงสับเปลี่ยน', 'Permutations'],
      ['t02', 'การจัดหมู่', 'Combinations'],
    ]],
    ['comp-d3', 'D3', 'การนับแบบมีเงื่อนไข', 'Restricted counting', [
      ['t01', 'การจัดติดกัน', 'Adjacent objects'],
      ['t02', 'การจัดแยกกัน', 'Separated objects'],
    ]],
    ['comp-d4', 'D4', 'การรวมและตัดออก', 'Inclusion–exclusion', [
      ['t01', 'การนับซ้ำ', 'Overcounting'],
      ['t02', 'การนับส่วนเติมเต็ม', 'Complementary counting'],
    ]],
    ['comp-d5', 'D5', 'หลักรังนกพิราบ', 'Pigeonhole principle', [
      ['t01', 'การจัดสิ่งของลงกล่อง', 'Objects in boxes'],
      ['t02', 'การหาจำนวนขั้นต่ำ', 'Minimum guarantees'],
    ]],
    ['comp-d6', 'D6', 'การนับเส้นทาง', 'Path counting', [
      ['t01', 'เส้นทางบนตาราง', 'Grid paths'],
      ['t02', 'เส้นทางที่มีจุดบังคับ', 'Required waypoints'],
    ]],
    ['comp-d7', 'D7', 'ความน่าจะเป็น', 'Probability', [
      ['t01', 'เหตุการณ์และผลลัพธ์', 'Events and outcomes'],
      ['t02', 'การสุ่มแบบไม่ใส่คืน', 'Sampling without replacement'],
    ]],
  ] },
  { id: 'E', th: 'ตรรกศาสตร์และการแก้ปัญหา', en: 'Logic and problem solving', chapters: [
    ['comp-e1', 'E1', 'เซตและตรรกศาสตร์', 'Sets and logic', [
      ['t01', 'แผนภาพเวนน์', 'Venn diagrams'],
      ['t02', 'ประพจน์และค่าความจริง', 'Propositions and truth values'],
    ]],
    ['comp-e2', 'E2', 'การพิสูจน์', 'Proof techniques', [
      ['t01', 'การพิสูจน์โดยตรง', 'Direct proof'],
      ['t02', 'การพิสูจน์โดยขัดแย้ง', 'Proof by contradiction'],
    ]],
    ['comp-e3', 'E3', 'การแยกกรณีและแบบรูป', 'Cases and patterns', [
      ['t01', 'การแยกกรณี', 'Case analysis'],
      ['t02', 'การหาแบบรูป', 'Pattern recognition'],
    ]],
    ['comp-e4', 'E4', 'สิ่งคงตัว', 'Invariants', [
      ['t01', 'ความเป็นคู่และคี่', 'Parity'],
      ['t02', 'การระบายสี', 'Coloring arguments'],
    ]],
  ] },
  { id: 'F', th: 'คณิตศาสตร์ประยุกต์', en: 'Applied mathematics', chapters: [
    ['comp-f1', 'F1', 'อัตราส่วนและร้อยละ', 'Ratios and percentages', [
      ['t01', 'อัตราส่วนและการแปรผัน', 'Ratios and variation'],
      ['t02', 'ร้อยละและของผสม', 'Percentages and mixtures'],
    ]],
    ['comp-f2', 'F2', 'ความเร็วและอัตราการทำงาน', 'Speed and work rates', [
      ['t01', 'การเดินทางและเรือทวนน้ำตามน้ำ', 'Travel and boat problems'],
      ['t02', 'การทำงานร่วมกัน', 'Combined work'],
    ]],
    ['comp-f3', 'F3', 'โจทย์ประยุกต์หลายขั้น', 'Multi-step problems', [
      ['t01', 'การสร้างสมการจากเงื่อนไข', 'Modeling constraints'],
      ['t02', 'การคิดย้อนกลับ', 'Working backwards'],
    ]],
  ] },
];
