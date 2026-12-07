// Transcribed from the teacher's scans. The Thai option order is preserved.
export const commonExams = [
  {
    key: '64-5',
    title: ['9 วิชาสามัญ 2564 · ข้อ 5', 'Nine Common Subjects 2564 · Question 5'],
    file: 'common-2564-q05.jpg',
    url: 'https://drive.google.com/file/d/1hMzx_QHKrRYQgWzjOpxPzKqkK2424d4c/view',
    page: '7',
    caption: ['ท่อนไม้และตำแหน่งที่นาย A กับนาย B ออกแรง', 'Original diagram showing A and B, the beam and the hanging box.'],
    beforeFigure: [
      '5. นาย A และ นาย B ช่วยกันหามกล่องหนัก 150 นิวตัน ด้วยท่อนไม้มวลสม่ำเสมอ หนัก 50 นิวตัน ยาว 3.0 เมตร โดยให้ท่อนไม้อยู่ในแนวระดับ ซึ่งตำแหน่งที่แต่ละคนออกแรงกระทำต่อท่อนไม้และตำแหน่งที่ผูกกล่องเป็นดังภาพ',
      '5. A and B carry a box weighing 150 N on a uniform wooden beam of weight 50 N and length 3.0 m. The beam is horizontal. The diagram shows where the two people exert their forces and where the box is attached.',
    ],
    afterFigure: [
      'ถ้าต้องการให้นาย A และนาย B ออกแรงกระทำเท่ากัน โดยที่นาย A ออกแรงกระทำที่ตำแหน่งเดิม นาย B จะต้องทำอย่างไร',
      'If A and B exert equal forces while A stays at the same position, what must B do?',
    ],
    choices: [
      ['นาย B อยู่ตำแหน่งเดิม', 'B stays at his original position.'],
      ['นาย B ขยับเข้าหากล่องอีก 0.2 เมตร', 'B moves 0.2 m towards the box.'],
      ['นาย B ขยับเข้าหากล่องอีก 0.3 เมตร', 'B moves 0.3 m towards the box.'],
      ['นาย B ขยับออกจากกล่องอีก 0.3 เมตร', 'B moves 0.3 m away from the box.'],
      ['นาย B ขยับออกจากกล่องอีก 0.4 เมตร', 'B moves 0.4 m away from the box.'],
    ],
    answer: [
      'ตัวเลือก 4 · จากสมดุลแรงในแนวดิ่ง แต่ละคนออกแรงขึ้น (150 + 50) ÷ 2 = 100 N คิดโมเมนต์รอบตำแหน่งนาย A น้ำหนักท่อนไม้มีแขน 1.0 m และน้ำหนักกล่องมีแขน 1.2 m จึงได้ (100 N)d = (50 N)(1.0 m) + (150 N)(1.2 m) ทำให้ d = 2.30 m เดิมทั้งสองคนห่างกัน 2.00 m ดังนั้นนาย B ขยับออกจากกล่อง 0.30 m',
      'Option 4 · Vertical equilibrium gives each person an upward force of (150 + 50) ÷ 2 = 100 N. About A, the beam weight has a 1.0 m arm and the box has a 1.2 m arm. Thus (100 N)d = (50 N)(1.0 m) + (150 N)(1.2 m), giving d = 2.30 m. The original separation was 2.00 m, so B moves 0.30 m away from the box.',
    ],
  },
  {
    key: '61-6',
    title: ['9 วิชาสามัญ 2561 · ข้อ 6 (ต่อยอด)', 'Nine Common Subjects 2561 · Question 6 (extension)'],
    file: 'common-2561-q06.jpg',
    url: 'https://drive.google.com/file/d/1g-0CrFDatQRzrmp3_poVJbBkc-GdpQbr/view',
    page: '6',
    caption: ['ท่อน AB จุดหมุน B เชือกและรอกที่ A', 'Original diagram of bar AB, pivot B, and the string and pulley at A.'],
    beforeFigure: [
      '6. กำหนดว่าในรูปนี้ ระยะ CB = BA และท่อนแข็งเบา AB สามารถหมุนได้เพื่อปรับให้อยู่ในสภาวะสมดุล มุม θ มีค่าเท่าไรในสภาวะสมดุล',
      '6. In the diagram, CB = BA and the light rigid bar AB can rotate to reach equilibrium. What is the value of θ at equilibrium?',
    ],
    choices: [['15°','15°'], ['30°','30°'], ['45°','45°'], ['60°','60°'], ['75°','75°']],
    answer: [
      'ตัวเลือก 4 · แรงตึงเชือกทั้งสองส่วนมีขนาดเท่ากัน T = Mg จากสามเหลี่ยมหน้าจั่ว ABC มุมระหว่าง AB กับ AC ที่ A เท่ากับ θ/2 คิดรอบ B แล้วแรงที่ B มีโมเมนต์เป็นศูนย์ แรงตึงตาม AC ให้โมเมนต์ทวนเข็ม TL sin(θ/2) ส่วนแรงตึงแนวดิ่งให้โมเมนต์ตามเข็ม TL cos θ โดย L = AB เมื่อโมเมนต์หักล้างกัน sin(θ/2) = cos θ = sin(90° − θ) จึงได้ θ = 60°',
      'Option 4 · The two sections of string have the same tension T = Mg. In isosceles triangle ABC, the angle between AB and AC at A is θ/2. About B, the pivot force has zero moment. The tension along AC gives an anticlockwise moment TL sin(θ/2), while the vertical tension gives a clockwise moment TL cos θ, where L = AB. Equating these gives sin(θ/2) = cos θ = sin(90° − θ), so θ = 60°.',
    ],
  },
];
