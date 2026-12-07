const math = String.raw;

export const classroomSolutions = {
  arm: [
    [
      ['หาแขนโมเมนต์จากมุมระหว่าง OP กับแนวแรง แล้วคูณด้วยขนาดของแรง', 'Find the arm from the angle between OP and the force, then multiply by the force magnitude.'],
      [
        math`\ell &= r\sin\theta`,
        math`&= (0.50\,\mathrm{m})\sin 30^\circ`,
        math`&= 0.25\,\mathrm{m}`,
        math`M &= F\ell`,
        math`&= (12\,\mathrm{N})(0.25\,\mathrm{m})`,
        math`&= 3.0\,\mathrm{N\,m}`,
      ],
      ['ตอบ 3.0 N·m ทวนเข็มนาฬิกา เพราะแรงมีแนวโน้มยกปลายด้านขวาขึ้น ถ้าแนวแรงผ่าน O แขนโมเมนต์และโมเมนต์จะเป็นศูนย์', 'Answer: 3.0 N·m anticlockwise, since the force tends to lift the right end. If the line of action passes through O, the moment arm and the moment are zero.'],
    ],
  ],
  balance: [
    [
      ['คิดโมเมนต์รอบจุดรองรับ แรงรองรับจึงมีแขนโมเมนต์เป็นศูนย์ แรงกดซ้ายให้โมเมนต์ทวนเข็ม แรงกดขวาให้โมเมนต์ตามเข็ม', 'Take moments about the support so its reaction has zero moment arm. The left force acts anticlockwise and the right force clockwise.'],
      [
        math`\sum M &= 0`,
        math`(12\,\mathrm N)(0.30\,\mathrm m)-(9\,\mathrm N)x &= 0`,
        math`(9\,\mathrm N)x &= 3.6\,\mathrm{N\,m}`,
        math`x &= \frac{3.6\,\mathrm{N\,m}}{9\,\mathrm N}`,
        math`&= 0.40\,\mathrm m`,
      ],
      ['ตอบ กดทางขวาห่างจากจุดรองรับ 0.40 m', 'Answer: apply the force 0.40 m to the right of the support.'],
    ],
  ],
  couple: [
    [
      ['กำหนดให้ตามเข็มเป็นบวก วัดแขนโมเมนต์ตั้งฉากกับแนวแรง กรณีจุด O อยู่ระหว่างแนวแรง แรงที่ A ยกด้านซ้ายขึ้น ส่วนแรงที่ B กดด้านขวาลง ทั้งคู่จึงให้โมเมนต์บวก', 'Take clockwise as positive. Measure each arm perpendicular to the line of action. With O between the force lines, A lifts the left side and B pushes the right side down. Both moments are positive.'],
      [
        math`d &= \ell_1+\ell_2`,
        math`M_O &= F\ell_1+F\ell_2`,
        math`&= F(\ell_1+\ell_2)`,
        math`&= Fd`,
      ],
    ],
    [
      ['ย้ายจุดอ้างอิงไปที่ A แรงที่ A มีแนวผ่านจุดอ้างอิง ส่วนแรงที่ B ยังหมุนตามเข็มโดยมีแขนโมเมนต์ d', 'Move the reference point to A. The force at A passes through this point. The force at B is still clockwise with arm d.'],
      [
        math`M_A &= 0+Fd`,
        math`&= Fd`,
      ],
    ],
    [
      ['เลือกจุด P ทางซ้ายของ A ห่างแนวแรงแรกเป็นระยะ s ตอนนี้แรงยกที่ A ให้โมเมนต์ทวนเข็ม ส่วนแรงกดที่ B ให้โมเมนต์ตามเข็มและมีแขนยาวกว่าของแรงที่ A อยู่ d', 'Choose P to the left of A, a distance s from the nearer force line. The upward force at A is now anticlockwise. The downward force at B is clockwise, with an arm longer by d.'],
      [
        math`M_P &= F(s+d)-Fs`,
        math`&= Fs+Fd-Fs`,
        math`&= Fd`,
      ],
      ['ถ้าเลือกจุดทางขวาของ B แรงที่ A จะให้โมเมนต์ตามเข็มด้วยแขนที่ยาวกว่าอยู่ d จึงได้ผลเท่าเดิมเช่นกัน สรุปว่าโมเมนต์ของแรงคู่ควบมีขนาด F คูณระยะตั้งฉาก d และมีทิศเดิมทุกจุดอ้างอิง ส่วนแรงลัพธ์เป็นศูนย์เพราะแรงสองแรงมีขนาดเท่ากันและทิศตรงข้าม',
       'If the point lies to the right of B, the force at A supplies the clockwise moment with an arm longer by d, giving the same result. The moment of the couple has magnitude F times the perpendicular separation d and the same direction for every reference point. The resultant force is zero because the two forces are equal and opposite.'],
    ],
  ],
  'two-couples': [
    [
      ['คู่แรกหมุนตามเข็ม คู่ที่สองต้องสร้างโมเมนต์ทวนเข็มขนาดเท่ากัน จึงตั้งให้โมเมนต์จากทั้งสองคู่หักล้างกัน', 'The first couple acts clockwise. The second must supply an equal anticlockwise moment, so the two moments cancel.'],
      [
        math`M_1 &= (10\,\mathrm N)(0.24\,\mathrm m)`,
        math`&= 2.4\,\mathrm{N\,m}`,
        math`F(0.30\,\mathrm m) &= 2.4\,\mathrm{N\,m}`,
        math`F &= \frac{2.4\,\mathrm{N\,m}}{0.30\,\mathrm m}`,
        math`&= 8.0\,\mathrm N`,
      ],
      ['ตอบ แรงละ 8.0 N แต่ละคู่มีแรงลัพธ์เป็นศูนย์อยู่แล้ว วัตถุจึงสมดุลทั้งต่อการเลื่อนที่และต่อการหมุน', 'Answer: 8.0 N per force. Each couple already has zero resultant force, so translational and rotational equilibrium both hold.'],
    ],
  ],
  supports: [
    [
      ['น้ำหนักคานสม่ำเสมอกระทำที่กึ่งกลาง ห่าง A 2.0 m คิดโมเมนต์รอบ A เพื่อให้สมการมีแรงรองรับที่ B เป็นตัวไม่ทราบค่าเพียงตัวเดียว', 'The uniform beam’s weight acts at the midpoint, 2.0 m from A. Take moments about A so the reaction at B is the only unknown in this equation.'],
      [
        math`\sum M_A &= 0`,
        math`(4.0\,\mathrm m)R_B &= (120\,\mathrm N)(2.0\,\mathrm m)+(80\,\mathrm N)(1.0\,\mathrm m)`,
        math`R_B &= \frac{320\,\mathrm{N\,m}}{4.0\,\mathrm m}`,
        math`&= 80\,\mathrm N`,
      ],
    ],
    [
      ['ใช้สมดุลต่อการเลื่อนที่ในแนวดิ่งหาแรงรองรับที่ A', 'Use vertical force equilibrium to find the reaction at A.'],
      [
        math`\sum F_y &= 0`,
        math`R_A+R_B &= 200\,\mathrm N`,
        math`R_A &= 200\,\mathrm N-80\,\mathrm N`,
        math`&= 120\,\mathrm N`,
      ],
      ['ตอบ A รับแรง 120 N และ B รับแรง 80 N ทั้งสองแรงกระทำต่อคานในทิศขึ้น', 'Answer: A supplies 120 N and B supplies 80 N. Both forces act upwards on the beam.'],
    ],
  ],
};

export const practiceSolutions = [
  [[
    ['แรงตั้งฉากกับประแจ แขนโมเมนต์จึงเท่ากับระยะจากนอตถึงปลายประแจ', 'The force is perpendicular to the spanner, so its moment arm is the distance from the nut to the end.'],
    [math`M &= F\ell`, math`&= (20\,\mathrm N)(0.25\,\mathrm m)`, math`&= 5.0\,\mathrm{N\,m}`],
  ]],
  [[
    ['ใช้มุม 30° ระหว่างแท่งกับแรงเพื่อหาระยะตั้งฉากจากจุดหมุนถึงแนวแรง', 'Use the 30° angle between the bar and the force to find the perpendicular distance from the pivot to the force line.'],
    [math`\ell &= (0.50\,\mathrm m)\sin 30^\circ`, math`&= 0.25\,\mathrm m`, math`M &= (16\,\mathrm N)(0.25\,\mathrm m)`, math`&= 4.0\,\mathrm{N\,m}`],
    ['ปลายขวามีแนวโน้มยกขึ้น โมเมนต์จึงทวนเข็ม', 'The right end tends to rise, so the moment is anticlockwise.'],
  ]],
  [[
    ['คิดรอบ O ให้ทวนเข็มเป็นบวก แรง 25 N ผ่าน O จึงมีโมเมนต์เป็นศูนย์', 'Take moments about O with anticlockwise positive. The 25 N force passes through O and has zero moment.'],
    [math`\sum M_O &= (14\,\mathrm N)(0.20\,\mathrm m)-(8\,\mathrm N)(0.60\,\mathrm m)`, math`&= 2.8\,\mathrm{N\,m}-4.8\,\mathrm{N\,m}`, math`&= -2.0\,\mathrm{N\,m}`],
    ['ตอบ 2.0 N·m ตามเข็ม เครื่องหมายลบระบุทิศ', 'Answer: 2.0 N·m clockwise. The negative sign gives the direction.'],
  ]],
  [[
    ['ที่สมดุล โมเมนต์ของตุ้มทางซ้ายกับทางขวามีขนาดเท่ากัน', 'At equilibrium the left and right weights give moments of equal magnitude.'],
    [math`W(0.45\,\mathrm m) &= (18\,\mathrm N)(0.25\,\mathrm m)`, math`W &= \frac{4.5\,\mathrm{N\,m}}{0.45\,\mathrm m}`, math`&= 10\,\mathrm N`],
  ]],
  [[
    ['คิดรอบขีด 30 cm น้ำหนักไม้เมตรกระทำที่ขีด 50 cm โมเมนต์จากน้ำหนักไม้และตุ้ม 6 N หมุนตามเข็มทั้งคู่', 'Take moments about 30 cm. The rule’s weight acts at 50 cm and both it and the 6 N weight act clockwise.'],
    [math`W(0.20\,\mathrm m) &= (4\,\mathrm N)(0.20\,\mathrm m)+(6\,\mathrm N)(0.40\,\mathrm m)`, math`W &= \frac{3.20\,\mathrm{N\,m}}{0.20\,\mathrm m}`, math`&= 16\,\mathrm N`],
  ]],
  [[
    ['กำหนดให้ตามเข็มเป็นบวก รอบ O ทั้งสองแรงสร้างโมเมนต์ รอบ A มีเพียงแรงที่ B สร้างโมเมนต์', 'Take clockwise as positive. Both forces produce a moment about O. About A, only the force at B produces a moment.'],
    [math`M_O &= (6\,\mathrm N)(0.12\,\mathrm m)+(6\,\mathrm N)(0.28\,\mathrm m)`, math`&= 2.4\,\mathrm{N\,m}`, math`M_A &= (6\,\mathrm N)(0.40\,\mathrm m)`, math`&= 2.4\,\mathrm{N\,m}`],
    ['ทั้งสองจุดได้ 2.4 N·m ตามเข็ม เพราะระยะตั้งฉากระหว่างแนวแรงคงเดิม', 'Both points give 2.4 N·m clockwise because the perpendicular separation of the force lines is unchanged.'],
  ]],
  [[
    ['ฉายระยะระหว่างจุดออกแรงไปในทิศตั้งฉากกับแนวแรงก่อน จึงใช้สมการของแรงคู่ควบ', 'Project the separation of the points of application perpendicular to the force lines before applying the couple formula.'],
    [math`d &= (0.50\,\mathrm m)\sin 30^\circ`, math`&= 0.25\,\mathrm m`, math`M_c &= (18\,\mathrm N)(0.25\,\mathrm m)`, math`&= 4.5\,\mathrm{N\,m}`],
  ]],
  [[
    ['กำหนดทวนเข็มเป็นบวก หาโมเมนต์ของแต่ละคู่แล้วรวมพร้อมเครื่องหมาย', 'Take anticlockwise as positive, find the moment of each couple, and add them with their signs.'],
    [math`\sum M &= (12\,\mathrm N)(0.25\,\mathrm m)-(20\,\mathrm N)(0.30\,\mathrm m)`, math`&= 3.0\,\mathrm{N\,m}-6.0\,\mathrm{N\,m}`, math`&= -3.0\,\mathrm{N\,m}`],
    ['ตอบ 3.0 N·m ตามเข็ม', 'Answer: 3.0 N·m clockwise.'],
  ]],
  [
    [
      ['น้ำหนักคานกระทำที่กึ่งกลาง คิดโมเมนต์รอบ A ก่อนเพื่อหาแรงรองรับที่ B', 'The beam’s weight acts at its midpoint. Take moments about A first to find the reaction at B.'],
      [math`(3.0\,\mathrm m)R_B &= (60\,\mathrm N)(1.50\,\mathrm m)+(90\,\mathrm N)(0.50\,\mathrm m)`, math`R_B &= \frac{135\,\mathrm{N\,m}}{3.0\,\mathrm m}`, math`&= 45\,\mathrm N`],
    ],
    [
      ['จากนั้นใช้สมดุลแรงในแนวดิ่ง', 'Then use vertical force equilibrium.'],
      [math`R_A+R_B &= 150\,\mathrm N`, math`R_A &= 150\,\mathrm N-45\,\mathrm N`, math`&= 105\,\mathrm N`],
      ['แรงรองรับทั้งสองชี้ขึ้น', 'Both support forces act upwards.'],
    ],
  ],
  [[
    ['วาดแรง 10 N ลงทางซ้ายและแรง 10 N ขึ้นทางขวา เพื่อให้เกิดโมเมนต์ทวนเข็มขนาด 3.0 N·m', 'Draw a 10 N downward force on the left and a 10 N upward force on the right to produce a 3.0 N·m anticlockwise moment.'],
    [math`d &= \frac{M_c}{F}`, math`&= \frac{3.0\,\mathrm{N\,m}}{10\,\mathrm N}`, math`&= 0.30\,\mathrm m`],
    ['ระยะระหว่างแนวแรงคือ 0.30 m โมเมนต์สองคู่หักล้างกัน และแต่ละคู่มีแรงลัพธ์เป็นศูนย์', 'The force lines are 0.30 m apart. The moments cancel and each couple has zero resultant force.'],
  ]],
];

export const examSolutions = {
  '67-9': [[
    ['คิดรอบขีด 10 cm แรงกด 5 N กับ 3 N อยู่ทางซ้าย ใช้แรง 8 N กดทางขวาตามภาพฉบับฟิสิกส์ฟาร์ม ให้ d เป็นระยะจากจุดแขวนถึงตำแหน่งออกแรง 8 N', 'Take moments about 10 cm. The 5 N and 3 N forces press down to the left. Use the downward 8 N force on the right as shown in the Physics Farm copy. Let d be its distance from the suspension point.'],
    [
      math`(8\,\mathrm N)d &= (5\,\mathrm N)(10\,\mathrm{cm})+(3\,\mathrm N)(6\,\mathrm{cm})`,
      math`d &= \frac{68\,\mathrm{N\,cm}}{8\,\mathrm N}`,
      math`&= 8.5\,\mathrm{cm}`,
      math`x &= 10\,\mathrm{cm}+8.5\,\mathrm{cm}`,
      math`&= 18.5\,\mathrm{cm}`,
    ],
    ['ตอบ ตัวเลือก 4 ในฉบับนี้ โจทย์ถามตำแหน่งบนไม้ จึงต้องนำระยะ 8.5 cm ไปบวกกับขีด 10 cm', 'Answer: option 4 in this copy. The question asks for the mark on the bar, so add the 8.5 cm arm to the 10 cm pivot mark.'],
  ]],
  '68-5': [[
    ['คิดโมเมนต์รอบขีด 40 cm น้ำหนักไม้เมตรกระทำที่ขีด 50 cm จึงอยู่ฝั่งเดียวกับวัตถุ 0.30 kg ส่วนวัตถุที่ต้องแขวนเพิ่มอยู่ที่ขีด 20 cm', 'Take moments about the 40 cm mark. The rule’s weight acts at 50 cm, on the same side as the 0.30 kg object. The unknown mass is hung at 20 cm.'],
    [
      math`mgd_L &= m_{\mathrm{rule}}g d_{\mathrm{rule}}+m_{\mathrm{load}}g d_{\mathrm{load}}`,
      math`m(0.20\,\mathrm m) &= (0.20\,\mathrm{kg})(0.10\,\mathrm m)+(0.30\,\mathrm{kg})(0.40\,\mathrm m)`,
      math`m(0.20\,\mathrm m) &= 0.14\,\mathrm{kg\,m}`,
      math`m &= \frac{0.14\,\mathrm{kg\,m}}{0.20\,\mathrm m}`,
      math`&= 0.70\,\mathrm{kg}`,
    ],
    ['ตอบ ตัวเลือก 5 ตัด g ได้ทั้งสองข้าง เพราะทุกแรงที่สร้างโมเมนต์ในสมการเป็นน้ำหนัก', 'Answer: option 5. The factor g cancels because all the forces producing moments in the equation are weights.'],
  ]],
  '64-5': [
    [
      ['ถ้าทั้งสองคนออกแรงขึ้นเท่ากัน ให้ R เป็นแรงที่แต่ละคนออก แรงขึ้นรวมต้องสมดุลกับน้ำหนักท่อนไม้และกล่อง', 'Let R be the equal upward force exerted by each person. The combined upward force balances the weight of the beam and the box.'],
      [math`2R &= 150\,\mathrm N+50\,\mathrm N`, math`R &= 100\,\mathrm N`],
    ],
    [
      ['คิดรอบ A เพื่อหา d ซึ่งเป็นระยะจาก A ถึง B น้ำหนักท่อนไม้มีแขน 1.0 m และกล่องอยู่ไกลจาก A อีก 0.2 m', 'Take moments about A to find the separation d. The beam’s weight has a 1.0 m arm, and the box is another 0.2 m farther from A.'],
      [math`(100\,\mathrm N)d &= (50\,\mathrm N)(1.0\,\mathrm m)+(150\,\mathrm N)(1.2\,\mathrm m)`, math`d &= \frac{230\,\mathrm{N\,m}}{100\,\mathrm N}`, math`&= 2.30\,\mathrm m`],
      ['ตอบ ตัวเลือก 4 เดิม A กับ B ห่างกัน 2.00 m ดังนั้น B ต้องขยับออกจากกล่องอีก 0.30 m', 'Answer: option 4. The original separation was 2.00 m, so B moves another 0.30 m away from the box.'],
    ],
  ],
  '61-6': [
    [
      ['เชือกเส้นเดียวผ่านรอกลื่นและมวลอยู่นิ่ง แรงตึงทั้งสองด้านจึงเท่ากับน้ำหนักมวล ในสามเหลี่ยมหน้าจั่ว ABC มุมที่ B คือมุมเสริมของ θ มุมระหว่าง AB กับ AC ที่ A จึงมีค่า θ/2', 'The same string passes over a smooth pulley, and the mass is at rest, so the tension on either side equals the weight. In isosceles triangle ABC the angle at B is supplementary to θ. The angle between AB and AC at A is therefore θ/2.'],
      [math`T &= Mg`],
    ],
    [
      ['ให้ L เป็นความยาว AB คิดรอบ B เพื่อให้แรงที่บานพับตัดออก แรงตาม AC ให้โมเมนต์ทวนเข็ม ส่วนแรงจากเชือกแนวดิ่งให้โมเมนต์ตามเข็ม', 'Let L be the length AB. Take moments about B to eliminate the hinge force. The tension along AC acts anticlockwise and the vertical tension clockwise.'],
      [
        math`M_{\mathrm{AC}} &= TL\sin(\theta/2)`,
        math`M_{\mathrm{vertical}} &= TL\cos\theta`,
        math`\sin(\theta/2) &= \cos\theta`,
        math`\sin(\theta/2) &= \sin(90^\circ-\theta)`,
        math`\tfrac{\theta}{2} &= 90^\circ-\theta`,
        math`\theta &= 60^\circ`,
      ],
      ['ตอบ ตัวเลือก 4 ทั้งสองมุมอยู่ในช่วงมุมแหลมของรูป จึงเทียบมุมกันได้เมื่อค่าไซน์เท่ากัน', 'Answer: option 4. The two angles are in the acute range shown, so equal sines give equal angles.'],
    ],
  ],
};
