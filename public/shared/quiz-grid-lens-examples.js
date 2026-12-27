import {lensNames,figureNames,lensGeometry} from './quiz-grid-lens.js';
import {inside,roundCell} from './quiz-grid-geometry.js?v=lenses1';
import {fragment} from './quiz-grid-examples.js?v=lenses1';

const board={width:28,height:16};
const fixed=(kind,at,mark='',extra='')=>`<li data-grid-fixed="${kind}" data-at="${at}"${mark ? ' data-mark="'+mark+'"' : ''}${extra}></li>`;
const tool=(id,kind,answer,th,en,extra='')=>`<li data-grid-tool="${id}" data-kind="${kind}" data-answer="${answer}" data-th="${th}" data-en="${en}"${extra}></li>`;
const ref=key=>'@l.'+key;
const point=(key,mark,below=false)=>fixed('point',ref(key),mark,' data-size="small"'+(below?' data-mark-side="below"':''));
const fmt=n=>String(+n.toFixed(3)).replace('-','−');
const inMargin=([x,y])=>x>=1 && x<=27 && y>=1 && y<=15;

// A fractional answer should not be the only extra dot on a student sheet.
// Reflect the candidate across the axis and lens plane to include distractors.
function candidates(points,x,y) {
  const snaps=new Set();
  for (const [px,py] of points) {
    if (Number.isInteger(px) && Number.isInteger(py)) continue;
    for (const a of [px,roundCell(2*x-px)]) for (const b of [py,roundCell(2*y-py)]) {
      if (inside(board,a,b)) snaps.add(a+' '+b);
    }
  }
  return [...snaps].join(';');
}

export function lensExample({shape='biconvex',mode='direct',focus=4,r1=8,r2=8,index=1.5,
    thickness=.4,aperture=8,centre=14,distance=8,objectHeight=2,icon='candle',
    marks=true,twice=true,axis=true,scale=1,style='both'}={}) {
  if (!['direct','material'].includes(mode) || !Object.hasOwn(lensNames,shape) ||
      !['both','lines','dots','blank'].includes(style) || ![1,2,5].includes(scale) ||
      !['arrow','candle','tree','person','lamp'].includes(icon) ||
      ![centre,distance,objectHeight,aperture].every(Number.isInteger) ||
      ![focus,r1,r2,index,thickness].every(Number.isFinite) ||
      centre<12 || centre>16 || distance>centre-1 || distance<3 || aperture>12) throw Error('Invalid lens settings.');
  const material=mode==='material',plano=shape.startsWith('plano-');
  const radii=plano ? [r2] : [r1,r2];
  const config={shape,coords:[centre,8],height:aperture,thickness,distance,objectHeight,
    ...(material ? {radii,index} : {focal:focus})};
  const model=lensGeometry(config);
  const {points:p,f,v,imageHeight,run,infinite}=model;
  const image=!infinite && inMargin(p.I) && Math.abs(imageHeight)>=.45 && Math.abs(v)>=1;
  const real=image && v>0, virtual=image && v<0;
  const units=n=>fmt(n*scale);
  const title=lensNames[shape];
  const params=material ? `data-radii="${radii.join(' ')}" data-index="${index}"` : `data-focal="${focus}"`;
  const figure=icon==='arrow' ? 'vector' : 'figure';
  const iconAttr=icon==='arrow' ? '' : ` data-icon="${icon}"`;
  const pieces=[
    axis && fixed('axis','0 8 28 8'),
    `<li data-grid-fixed="lens" data-name="l" data-shape="${shape}" data-at="${centre} 8" data-height="${aperture}" data-thickness="${thickness}" ${params} data-distance="${distance}" data-object-height="${objectHeight}"></li>`,
    point('O','O'),point('B','B'),
  ].filter(Boolean);
  const labelPoints=[['L','F₁',marks],['R','F₂',marks],['L2','2F₁',twice],['R2','2F₂',twice]];
  for (const [key,label,shown] of labelPoints) {
    if (shown && inMargin(p[key])) pieces.push(point(key,label,key.startsWith('L')));
  }
  pieces.push(fixed(figure,'@l.Base @l.A','A',iconAttr));
  const extra=[];
  if (!real) {
    pieces.push(fixed('axis',(centre+run)+' 0 '+(centre+run)+' 16'));
    extra.push(p.H,p.T);
  }
  pieces.push(tool('incident','ray','@l.A @l.B','รังสีขนานแกน','Parallel ray'),
    tool('outgoing','ray','@l.B '+(real?'@l.I':'@l.H'),'รังสีหักเห','Refracted ray'),
    tool('central','ray','@l.A '+(real?'@l.I':'@l.T'),'รังสีผ่าน O','Central ray'));
  if (virtual) {
    pieces.push(tool('extension','dashed','@l.B @l.I','แนวต่อจาก B','Back extension from B'));
    if (f>0) pieces.push(tool('back','dashed','@l.A @l.I','แนวต่อจาก A','Back extension from A'));
  }
  if (image) {
    extra.push(p.Foot,p.I);
    pieces.push(tool('picture',figure,'@l.Foot @l.I','ภาพจากฐานไปยอด','Image from base to tip',iconAttr));
  }
  const leadTH='เลนส์บางในอากาศ f ≈ '+units(f)+' ซม. วาด A ไป B แล้ววาดรังสีหักเหจาก B และรังสีจาก A ผ่าน O ';
  const leadEN='Thin lens in air, f ≈ '+units(f)+' cm. Draw A to B, then the refracted ray from B and the ray from A through O. ';
  const prompt=[
    leadTH+(real ? 'ให้ทั้งสองเส้นจบที่จุดตัด' : 'ให้ทั้งสองเส้นจบที่เส้นตั้ง x = '+(centre+run))+
      (virtual ? ' ต่อเส้นประจาก B'+(f>0?' และจาก A':'')+' ย้อนถึงยอดภาพ' : '')+
      (image ? ' แล้ววางภาพจากฐานบนแกนไปยอด' : ''),
    leadEN+(real ? 'End both rays at their intersection.' : 'End both rays at x = '+(centre+run)+'.')+
      (virtual ? ' Extend backward with dashes from B'+(f>0?' and A':'')+' to the image tip.' : '')+
      (image ? ' Place the image from its base on the axis to its tip.' : '')
  ];
  const equation='u = '+units(distance)+' cm, f ≈ '+units(f)+' cm. ';
  const math=infinite ? '1/v = 1/f − 1/u = 0. ' :
    'v = fu/(u − f) ≈ '+units(v)+' cm, m = −v/u ≈ '+fmt(model.m)+', h′ = mh ≈ '+units(imageHeight)+' cm. ';
  const tip=image ? ' I('+p.I.map(fmt).join(', ')+')' : '';
  const solution=[
    equation+math+(infinite ? 'วัตถุอยู่ที่โฟกัส รังสีขาออกขนานกัน ภาพอยู่ที่อนันต์' :
      (v>0?'ภาพจริงหัวกลับ':'ภาพเสมือนหัวตั้ง')+(image ? ' ยอดภาพอยู่ที่'+tip : ' ใช้เส้นตั้งตรวจทิศรังสีเท่านั้น')),
    equation+math+(infinite ? 'Object at the focus. Outgoing rays are parallel and the image is at infinity.' :
      (v>0?'Real, inverted image.':'Virtual, upright image.')+(image ? ' Image tip'+tip : ' Only the rays at the guide are graded.'))
  ];
  const id=['lens',shape,material ? radii.join('-')+'-n'+index : 'f'+focus,thickness,aperture,centre,distance,objectHeight,icon,+marks,+twice,+axis,scale,style].join('-').replaceAll('.','d');
  const html=fragment({id,qid:'lens-path',title,prompt,solution,pieces,style,scale,board:'28 16',snaps:candidates(extra,centre,8)});
  return {html,model,image};
}

export function figureExample(icon,scale,style) {
  if (!Object.hasOwn(figureNames,icon) || ![1,2,5].includes(scale) || !['both','lines','dots','blank'].includes(style)) throw Error('Invalid figure.');
  const [th,en]=figureNames[icon];
  return fragment({id:'figure-'+icon+'-'+scale+'-'+style,qid:'figure-anchor',title:[th,en],scale,style,
    prompt:['สร้างรูป'+th+' โดยลากจากจุดล่าง A ไปจุดบน B','Draw the '+en.toLowerCase()+' from the lower point A to the upper point B.'],
    solution:['ลากจาก A(10,3) ไป B(10,9) สูง '+6*scale+' ซม.','Draw from A(10,3) to B(10,9). Height = '+6*scale+' cm.'],
    pieces:[fixed('point','10 3','A'),fixed('point','10 9','B'),tool('draw','figure','10 3 10 9',th,en,' data-icon="'+icon+'"')]});
}
