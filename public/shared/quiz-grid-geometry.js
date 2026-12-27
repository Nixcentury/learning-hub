// World geometry uses squares, y up. Keep SVG pixels out of scoring and storage.
export const mirrorKinds = new Set(['concave','convex','plane']);
export const shapeKinds = new Set(['circle','arc','curve','rectangle','triangle','polygon','angle']);
export const roundCell = n => Math.round(n * 1e5) / 1e5;
export const inside = ({width,height}, x,y) => Number.isFinite(x) && Number.isFinite(y)
  && x >= 0 && y >= 0 && x <= width && y <= height;

export function mirrorGeometry({kind,coords:[x,y],radius:r,height,facing,hits=[]}) {
  if (!mirrorKinds.has(kind) || !['left','right'].includes(facing) || !Number.isFinite(height) || height <= 0 ||
      (kind !== 'plane' && (!Number.isFinite(r) || r <= 0 || height > 2*r)) ||
      hits.length > 30 || hits.some(h => !Number.isFinite(h) || Math.abs(h) > height/2)) {
    throw Error('Invalid mirror type, facing, aperture, radius or hit offset.');
  }
  const front = facing === 'left' ? -1 : 1;
  const sign = kind === 'concave' ? front : kind === 'convex' ? -front : 0;
  // Rationalized sag avoids subtracting nearly equal numbers for a shallow arc.
  const surface = dy => [roundCell(x + (sign ? sign*dy*dy/(r+Math.sqrt(Math.max(0,r*r-dy*dy))) : 0)),roundCell(y+dy)];
  const points = {P:[x,y]};
  if (sign) {
    points.C = [roundCell(x+sign*r),y];
    points.F = [roundCell(x+sign*r/2),y];
  }
  hits.forEach((h,i) => { points[i+1] = surface(h); });
  return {points,top:surface(height/2),bottom:surface(-height/2),front,sign};
}

// Circumcircle and orientation of an arc passing through the middle point.
export function arcGeometry([x,y,a,b,u,v]) {
  const dx=a-x, dy=b-y, ex=u-x, ey=v-y;
  const cross=dx*ey-dy*ex;
  if (Math.abs(cross)<1e-8) return null;
  const m=dx*dx+dy*dy, n=ex*ex+ey*ey;
  const radius = Math.hypot((ey*m-dy*n)/(2*cross),(dx*n-ex*m)/(2*cross));
  return {radius,large:Number((x-a)*(u-a)+(y-b)*(v-b)<0),sweep:Number(cross>0)};
}

export function pointCount(tool) {
  if (tool.kind === 'polygon') return tool.vertices;
  if (['triangle','arc','curve','angle'].includes(tool.kind)) return 3;
  if (['figure','ray','segment','vector','dashed','dimension','axis','mirror','circle','rectangle'].includes(tool.kind)) return 2;
  return 1;
}
export function validShape(tool,coords) {
  const pairs = new Set();
  for (let i=0;i<coords.length;i+=2) pairs.add(coords[i]+','+coords[i+1]);
  if (pairs.size !== coords.length/2) return false;
  if (tool.kind === 'rectangle') return coords[0] !== coords[2] && coords[1] !== coords[3];
  if (['arc','triangle','angle'].includes(tool.kind)) return !!arcGeometry(coords);
  return true;
}
