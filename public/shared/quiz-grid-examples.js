// Authoring helpers return plain quiz fragments, never scripts or a second player.
import {mirrorGeometry} from './quiz-grid-geometry.js';

export function mirrorExample({kind='concave',facing='left',radius=12,height=8,scale=1,
    offset=2,showCenter=true,showFocus=false,axis=true,style='both',pole=16}={}) {
  if (!['both','dots','lines','blank'].includes(style) || ![1,2,5].includes(scale) ||
      ![radius,height,offset,pole].every(Number.isInteger) || pole<10 || pole>19 ||
      radius<6 || radius>18 || height<2 || height>12 || offset<1 || offset>5) throw Error('Invalid parameters');
  const flat=kind==='plane', convex=kind==='convex';
  const x=(facing==='left') !== convex ? pole : 20-pole;
  const a=facing==='left' ? 2 : 18;
  const b=flat ? 0 : offset;
  const {points}=mirrorGeometry({kind,facing,coords:[x,6],radius,height,hits:[b]});
  const name={concave:['กระจกเว้า','Concave mirror'],convex:['กระจกนูน','Convex mirror'],plane:['กระจกราบ','Plane mirror']}[kind];
  const focus=!flat && !showFocus;
  const title=[name[0]+' · การสะท้อน',name[1]+' · Reflection'];
  const prompt=flat ? [
    'วาดรังสีตกกระทบ A ไป B แล้ววาดรังสีสะท้อนจาก B ไปจนถึงแนวดิ่งที่ผ่าน A',
    'Draw the incident ray from A to B. End the reflected ray from B on the vertical through A.'
  ] : [
    'ใช้แบบจำลองรังสีใกล้แกน '+(showCenter ? 'C คือศูนย์กลางความโค้ง' : 'รัศมีความโค้ง '+radius*scale+' ซม.')+
    (focus ? ' วางจุดโฟกัส F' : '')+' วาดรังสีขนานแกนหลักจาก A ไป B แล้ว'+
    (convex ? 'วาดเส้นประแสดงแนวต่อของรังสีสะท้อนจาก B ถึง F หลังกระจก' : 'วาดรังสีสะท้อนจาก B ไปจนถึง F'),
    'Use the paraxial model. '+(showCenter ? 'C is the centre of curvature.' : 'The radius is '+radius*scale+' cm.')+
    (focus ? ' Place F.' : '')+' Draw the parallel ray from A to B. '+
    (convex ? 'Draw the dashed backward extension from B to F behind the mirror.' : 'Draw the reflected ray from B to F.')
  ];
  const solution=flat ? [
    'มุมตกกระทบเท่ากับมุมสะท้อน แนวฉากเป็นแนวนอน รังสีจึงกลับมาที่ ('+a+', '+(6-offset)+')',
    'The normal is horizontal. Equal angles of incidence and reflection give the endpoint ('+a+', '+(6-offset)+').'
  ] : [
    'R = '+radius*scale+' ซม. ระยะโฟกัสโดยประมาณ R/2 = '+radius*scale/2+' ซม. นับจาก P ไป'+
    (convex ? 'หลังกระจก' : 'หน้ากระจก')+' '+radius/2+' ช่อง จะได้ F('+points.F.join(', ')+') รังสีขนานแกนหลัก'+
    (convex ? 'สะท้อนออกเสมือนมาจาก F จึงใช้เส้นประหลังผิวกระจก' : 'สะท้อนผ่าน F โดยประมาณ'),
    'R = '+radius*scale+' cm. The focal distance is approximately R/2 = '+radius*scale/2+' cm. Count '+radius/2+
    ' squares '+(convex ? 'behind' : 'in front of')+' the mirror from P to F('+points.F.join(', ')+'). '+
    (convex ? 'The reflected ray appears to come from F. Use a dashed extension.' : 'The reflected ray passes approximately through F.')
  ];
  const fixed=(kind,at,mark='')=>'<li data-grid-fixed="'+kind+'" data-at="'+at+'"'+(mark ? ' data-mark="'+mark+'" data-size="small"' : '')+'></li>';
  const pieces=[
    axis && fixed('axis','0 6 20 6'),
    `<li data-grid-fixed="${kind}" data-name="m" data-at="${x} 6" data-radius="${radius}" data-height="${height}" data-facing="${facing}" data-hits="${b}"></li>`,
    !flat && fixed('point','@m.P','P'),
    !flat && showCenter && fixed('point','@m.C','C'),
    !flat && showFocus && fixed('point','@m.F','F'),
    fixed('point',a+' '+(6+offset),'A'), fixed('point','@m.1','B'),
    focus && '<li data-grid-tool="focus" data-kind="point" data-mark="F" data-answer="@m.F" data-th="จุดโฟกัส F" data-en="Focus F"></li>',
    `<li data-grid-tool="incident" data-kind="ray" data-answer="${a} ${6+offset} @m.1" data-th="รังสีตกกระทบ" data-en="Incident ray"></li>`,
    convex ? '<li data-grid-tool="extension" data-kind="dashed" data-answer="@m.1 @m.F" data-th="แนวต่อรังสี" data-en="Virtual extension"></li>'
      : `<li data-grid-tool="reflected" data-kind="ray" data-answer="@m.1 ${flat ? a+' '+(6-offset) : '@m.F'}" data-th="รังสีสะท้อน" data-en="Reflected ray"></li>`,
  ].filter(Boolean);
  const id=['mirror',kind,facing,radius,height,offset,pole,scale,+showCenter,+showFocus,+axis,style].join('-');
  return fragment({id,title,prompt,solution,pieces,style,scale});
}

export function fragment({id,title,prompt,solution,pieces,style,scale,board="20 12",snaps="",qid}) {
  return `<article data-learning-activity-content data-activity-version="1" data-activity-kind="quiz" data-activity-id="${id}" data-quiz-content-version="1" data-quiz-mode="grid">
  <header data-activity-intro data-quiz-intro>
    <h1 data-activity-title data-quiz-title data-th="${title[0]}" data-en="${title[1]}">${title[0]}</h1>
  </header>
  <section data-activity-summary data-quiz-summary>
    <h2 data-activity-summary-title data-th="วิธีทำ" data-en="How to draw">วิธีทำ</h2>
    <div data-quiz-summary-content>
      <p data-th="เลือกเครื่องมือแล้วแตะจุด หรือลากระหว่างจุด ถ้ามีหลายจุดให้แตะตามลำดับ" data-en="Pick a tool, then tap or drag between points. For multiple points tap in order.">แตะหรือลากเชื่อมจุด</p>
    </div>
  </section>
  <section data-activity-questions data-quiz-questions>
    <article data-question data-quiz-question data-question-id="${qid || (id.startsWith('mirror-') ? 'mirror-path' : 'construct')}" data-question-type="grid">
      <header data-question-prompt data-th="${prompt[0]}" data-en="${prompt[1]}">${prompt[0]}</header>
      <ul data-grid-board="${board}"${snaps ? ' data-grid-snaps="'+snaps+'"' : ''} data-grid-scale="${scale}" data-grid-unit="cm" data-grid-style="${style}" hidden>
        ${pieces.join('\n        ')}
      </ul>
      <section data-question-solution hidden data-th="${solution[0]}" data-en="${solution[1]}">${solution[0]}</section>
    </article>
  </section>
</article>
`;
}

export const examples={
  circle:['วงกลม','Circle',[[10,6],[14,6]]],
  arc:['ส่วนโค้งวงกลม','Circular arc',[[4,4],[10,10],[16,4]]],
  curve:['เส้นโค้ง','Curve',[[3,3],[8,9],[17,6]]],
  rectangle:['สี่เหลี่ยมผืนผ้า','Rectangle',[[4,3],[16,9]]],
  triangle:['สามเหลี่ยม','Triangle',[[4,3],[10,9],[16,3]]],
  polygon:['รูปหลายเหลี่ยม','Polygon',[[4,3],[6,9],[12,9],[16,6],[12,3]]],
  angle:['มุม','Angle',[[6,9],[6,3],[15,3]]],
  dimension:['เส้นบอกระยะ','Dimension',[[4,6],[16,6]]],
  dashed:['เส้นประ','Dashed line',[[3,3],[17,9]]],
  image:['จุดยึดภาพปลา','Image anchor',[[8,4]]],
};
export function geometryExample(kind,scale=1,style='both') {
  if (!Object.hasOwn(examples,kind) || ![1,2,5].includes(scale) ||
      !['both','dots','lines','blank'].includes(style)) throw Error('Invalid example');
  const [th,en,points]=examples[kind];
  const labels=points.map((_,i)=>'ABCDE'[i]).join(' → ');
  const positions=points.map(p=>'('+p.join(', ')+')').join(' → ');
  const prompt=[
    'สร้าง'+th+' โดยแตะจุดตามลำดับ '+labels,
    'Construct the '+en.toLowerCase()+' by selecting '+labels+' in order.'
  ];
  const solution=['จุดที่ใช้ '+positions,'Construction points '+positions];
  const pieces=points.map(([x,y],i)=>`<li data-grid-fixed="point" data-at="${x} ${y}" data-mark="${'ABCDE'[i]}" data-size="small"></li>`);
  let extra=kind==='polygon' ? ' data-vertices="'+points.length+'"' : '';
  let content='';
  if (kind==='image') {
    // Both the sample and the authoring page are two levels below the public root.
    const fish='<img src="../../content/samples/grid-fish.svg" alt="Fish">';
    pieces.splice(0,1,'<li data-grid-fixed="segment" data-at="0 10 20 10"></li>',
      '<li data-grid-fixed="image" data-at="8 2" data-box="4 2" data-anchor="0.25 0.5">'+fish+'</li>');
    extra=' data-box="4 2" data-anchor="0.25 0.5"';
    content=fish;
    prompt[0]='มองจากอากาศลงน้ำเกือบตั้งฉาก ผิวน้ำอยู่ที่ y = 10 ดัชนีหักเหของน้ำเท่ากับ 4/3 ของอากาศ แตะจุดที่เห็นตาปลาปรากฏ';
    prompt[1]='Look almost vertically down from air into water. The surface is at y = 10. The refractive index of water is 4/3 that of air. Place the apparent eye of the fish.';
    solution[0]='ตาปลาอยู่ที่ (8,2) ลึกจริง 8 ช่อง ลึกปรากฏประมาณ 8 × 3/4 = 6 ช่อง หรือ '+6*scale+' ซม. จึงแตะ (8,4)';
    solution[1]='The eye at (8,2) is 8 squares deep. The apparent depth is approximately 8 × 3/4 = 6 squares or '+6*scale+' cm. Tap (8,4).';
  }
  pieces.push(`<li data-grid-tool="draw" data-kind="${kind}"${extra} data-answer="${points.flat().join(' ')}" data-th="${th}" data-en="${en}">${content}</li>`);
  return fragment({id:'toolbox-'+kind+'-'+scale+'-'+style,title:[th,en],prompt,solution,pieces,style,scale});
}
