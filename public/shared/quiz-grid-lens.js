// Paraxial thin lens in air. Light travels left to right. All lengths here are in squares.
import {inside,roundCell} from './quiz-grid-geometry.js?v=lenses1';

export const lensNames = {
  biconvex:['เลนส์นูนสองด้าน','Biconvex lens'],
  biconcave:['เลนส์เว้าสองด้าน','Biconcave lens'],
  'plano-convex':['เลนส์นูนแกมระนาบ','Plano-convex lens'],
  'plano-concave':['เลนส์เว้าแกมระนาบ','Plano-concave lens'],
};

export function lensGeometry(lens) {
  const {shape,coords:[x,y],height,thickness,index,radii,focal,distance:u,objectHeight:h}=lens;
  if (!Object.hasOwn(lensNames,shape) || !(height>0 && height<=30 && thickness>0 && thickness<=10) ||
      !Number.isFinite(x) || !Number.isFinite(y)) throw Error('Invalid lens shape, position or aperture.');
  const sign=shape.endsWith('convex') ? 1 : -1;
  const plano=shape.startsWith('plano-');
  const half=height/2;
  let f;
  if (radii) {
    // Radii are magnitudes. A plano lens has its plane face on the left.
    if (focal!==undefined || !(index>1 && index<=3) || radii.length!==(plano?1:2) ||
        !radii.every(r=>Number.isFinite(r) && r>=half)) throw Error('Invalid lens radii, index or mixed focal modes.');
    f=sign / ((index-1)*radii.reduce((sum,r)=>sum+1/r,0));
  } else {
    if (index!==undefined || !(focal>0 && Number.isFinite(focal))) throw Error('Use a positive focal magnitude or a pair of material parameters.');
    f=sign*focal;
  }
  if (Math.abs(f)<.1 || Math.abs(f)>1e5) throw Error('Lens focal magnitude outside supported range.');
  // With a prescribed focal length the outline is symbolic. With radii, draw
  // actual circular surfaces. Thickness is the minimum separation of the faces.
  const leftR=plano ? null : (radii?.[0] ?? height*1.6);
  const rightR=radii?.at(-1) ?? height*1.6;
  const sag=r=>r ? half*half/(r+Math.sqrt(Math.max(0,r*r-half*half))) : 0;
  const leftSag=sag(leftR), rightSag=sag(rightR);
  const halfCentre=(thickness+(sign>0 ? leftSag+rightSag : 0))/2;
  const left=-halfCentre+sign*leftSag, right=halfCentre-sign*rightSag;
  const outline={left,right,leftR,rightR,sign,half};
  const bounds=[[x+Math.min(left,-halfCentre),y-half],[x+Math.max(right,halfCentre),y+half]];
  const point=(dx,dy=0)=>[roundCell(x+dx),roundCell(y+dy)];
  const d=Math.abs(f);
  const points={O:point(0),L:point(-d),R:point(d),L2:point(-2*d),R2:point(2*d)};
  const result={points,bounds,outline,f,centreThickness:2*halfCentre};
  if (u===undefined && h===undefined) return result;
  if (!(u>0 && u<=30 && h>0 && h<=half && u>Math.max(-left,halfCentre))) throw Error('The object must be outside the lens and within its aperture.');
  points.Base=point(-u);
  points.A=point(-u,h);
  points.B=point(0,h);
  // Continue the two outgoing rays to a specified vertical guide for virtual
  // images, parallel emergent rays or an image outside the printable window.
  const run=Math.min(4,Math.max(1,Math.floor(Math.min(u,d))));
  points.H=point(run,h*(1-run/f));
  points.T=point(run,-run*h/u);
  if (Math.abs(u-f)<1e-9) return {...result,infinite:true,run};
  const v=f*u/(u-f), m=-v/u;
  points.Foot=point(v);
  points.I=point(v,m*h);
  return {...result,v,m,imageHeight:m*h,run,infinite:false};
}

export function lensFits(board,model) {
  return model.bounds.every(p=>inside(board,...p));
}

export function lensPath({left,right,leftR,rightR,half,sign},step) {
  const l=left*step,r=right*step,a=half*step;
  // Left edge top to bottom, right edge bottom to top.
  const edge=(radius,x,y)=>radius ? ['A',radius*step,radius*step,0,0,Number(sign<0),x,y] : ['L',x,y];
  return ['M',l,-a,...edge(leftR,l,a),'L',r,a,...edge(rightR,r,-a),'Z'].join(' ');
}

export const figureNames={
  candle:['เทียน','Candle'],tree:['ต้นไม้','Tree'],person:['คน','Person'],
  lamp:['หลอดไฟ','Lamp'],eye:['ตา','Eye'],screen:['ฉากรับภาพ','Screen'],
};

// Local symbol coordinates use the base (0,0) and the reference tip (0,-100).
// Inverting or magnifying the two anchors also transforms the complete symbol.
export function drawFigure(add,icon,x,y,u,v,color) {
  const length=Math.hypot(u-x,v-y);
  const group=add('g',{'data-figure':icon,transform:'translate('+x+' '+y+') rotate('+
    (Math.atan2(v-y,u-x)*180/Math.PI+90)+') scale('+length/100+')',
    stroke:color,'stroke-width':3.2,'stroke-linejoin':'round','stroke-linecap':'round',fill:'#fff'});
  const path=(d,fill='#fff')=>add('path',{d,fill},group);
  const circle=(cx,cy,r,fill='#fff')=>add('circle',{cx,cy,r,fill},group);
  if (icon==='candle') {
    path('M-13 0V-61Q0 -67 13 -61V0Z','#ffedbc');
    path('M0 -61V-74','none');
    path('M0 -100C-4 -88 -17 -85 -9 -73C7 -58 18 -80 0 -100Z','#ffb148');
  } else if (icon==='tree') {
    path('M-6 0V-38H6V0Z','#dec29c');
    path('M0 -100L-23 -64H-14L-31 -39H-19L-36 -20H36L19 -39H31L14 -64H23Z','#b9dbc1');
  } else if (icon==='person') {
    circle(0,-87,13,'#ffe3c0');
    path('M-12 0L-8 -38H8L12 0M-8 -67L-24 -39M8 -67L24 -39','none');
    path('M-11 -69H11L15 -34H-15Z','#b4dbea');
  } else if (icon==='lamp') {
    path('M-20 0H20V-7H4V-36H-4V-7H-20Z','#b7c9d6');
    path('M-10 -35C-10 -52 -28 -51 -28 -72A28 28 0 1 1 28 -72C28 -51 10 -52 10 -35Z','#fff0ae');
    path('M-10 -43H10M-4 -46V-63L-11 -71M4 -46V-63L11 -71','none');
  } else if (icon==='eye') {
    path('M-60 -50Q0 -150 60 -50Q0 50 -60 -50Z');
    circle(0,-50,24,'#89d1ce');circle(0,-50,10,color);
  } else if (icon==='screen') {
    path('M0 -100V0M-14 0H14M0 -100H6V-12H0','#d0e4e6');
  }
}
