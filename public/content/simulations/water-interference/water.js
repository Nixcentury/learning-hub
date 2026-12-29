// A ripple tank seen from above. The same equal-amplitude harmonic sources
// drive the surface normals, reflected light and focusing on the tank floor.
const vertex = `#version 300 es
void main(){
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2.0 - 1.0, 0., 1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec3 frame; // cm across, cm high, baseline from bottom
uniform vec4 wave;  // half separation, k, time in radians, amplitude
uniform vec2 sources;
out vec4 outColor;
float hash(vec2 p) {
  vec3 v = fract(vec3(p.xyx)*.1031);
  v += dot(v, v.yzx+33.33);
  return fract((v.x + v.y)*v.z);
}
void ripple(vec2 p, float strength, inout vec2 slope, inout mat2 curvature) {
  float r = max(length(p), .001);
  vec2 u = p / r;
  float a = wave.y*r - wave.z;
  mat2 radial = outerProduct(u,u);
  slope -= strength * u * sin(a);
  curvature += strength * (radial * cos(a) + (mat2(1.)-radial) * sin(a) / max(.55,wave.y*r));
}
void main(){
  vec2 uv = gl_FragCoord.xy / resolution;
  vec2 p = (uv-vec2(.5,frame.z))*frame.xy;
  vec2 gradient = vec2(0.);
  mat2 curve = mat2(0.);
  // Fade subpixel ripples in the wide view rather than aliasing into false bands.
  float amount = wave.w*(1.-smoothstep(1.15,2.6,wave.y*frame.x/resolution.x));
  ripple(p+vec2(wave.x,0.),amount*sources.x,gradient,curve);
  ripple(p-vec2(wave.x,0.),amount*sources.y,gradient,curve);
  vec3 n = normalize(vec3(-.135*gradient,1.));
  vec3 reflected = reflect(vec3(0.,0.,-1.),n);
  vec2 floorPos = p + .28*n.xy;
  float grain = hash(floor(floorPos*55.));
  float pool = .42 + .14*uv.y + .046*sin(floorPos.x*.54+floorPos.y*.18)
                    + .027*cos(floorPos.y*.81-floorPos.x*.35) + .025*(grain-.5);
  // Grazing illumination and light condensed onto the bed. Roll off
  // highlights smoothly so neighbouring wavefronts stay distinguishable.
  float bend = curve[0][0]+curve[1][1];
  float ridge = 1.88+.06*sin(floorPos.y*.91)+.05*cos(floorPos.x*1.27);
  float density = 1./(1.+8.*pow(abs(bend-ridge),2.));
  float sky = pow(max(0.,dot(reflected,normalize(vec3(-.22,.27,1.)))),45.);
  float lamp = .89+.1*cos(floorPos.x*.55-floorPos.y*.17);
  // Caustic streaks along each principal curvature direction.
  float crossLight = max(0.,-determinant(curve));
  float tone = .20+.21*pool+.105*bend+.11*sky+.075*reflected.y+.068*crossLight;
  tone += lamp*(.34*density+.139*max(0.,bend))+.045*(grain-.5);
  tone *= 1.06-.72*dot(uv-.5,uv-.5);
  vec3 color = mix(vec3(.028,.04,.047),vec3(.98,1.,1.),smoothstep(-.12,1.1,tone));
  outColor=vec4(color,1.);
}`;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return Object.fromEntries(
    ['resolution', 'frame', 'wave', 'sources'].map((key) => [key, gl.getUniformLocation(program, key)]),
  );
}

export function waterRenderer(canvas, redraw) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return canvasRenderer(canvas);
  let u;
  try {
    u = programFor(gl);
  } catch (error) {
    console.warn(error);
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    return canvasRenderer(replacement);
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    u = programFor(gl);
    redraw();
  });
  return (s, view) => {
    const { width, height, baseline } = view;
    if (canvas.width !== view.w || canvas.height !== view.h) {
      canvas.width = view.w;
      canvas.height = view.h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.resolution, canvas.width, canvas.height);
    gl.uniform3f(u.frame, width, height, baseline);
    gl.uniform4f(u.wave, s.separation / 2, (2 * Math.PI) / s.wavelength, s.time, s.amplitude);
    gl.uniform2f(u.sources, Number(s.s1), s.s2 ? (s.phase === 180 ? -1 : 1) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// For devices without WebGL2, precompute the wave field once per geometry.
function canvasRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let key, image, re, im;
  return (s, view) => {
    const next = [
      s.wavelength,
      s.separation,
      s.phase,
      s.s1,
      s.s2,
      view.width,
      view.height,
      view.w,
      view.h,
    ].join('/');
    if (key !== next) {
      key = next;
      const w = (canvas.width = Math.min(680, view.w));
      const h = (canvas.height = Math.round((w * view.height) / view.width));
      image = ctx.createImageData(w, h);
      re = new Float32Array(w * h);
      im = new Float32Array(w * h);
      const k = (2 * Math.PI) / s.wavelength;
      for (let i = 0; i < w * h; i++) {
        const x = (((i % w) + 0.5) / w - 0.5) * view.width;
        const L = (1 - (Math.floor(i / w) + 0.5) / h - view.baseline) * view.height;
        const a = k * Math.hypot(x + s.separation / 2, L);
        const b = k * Math.hypot(x - s.separation / 2, L) + (s.phase * Math.PI) / 180;
        re[i] = s.s1 * Math.cos(a) + s.s2 * Math.cos(b);
        im[i] = s.s1 * Math.sin(a) + s.s2 * Math.sin(b);
      }
    }
    const c = s.amplitude * Math.cos(s.time),
      t = s.amplitude * Math.sin(s.time);
    for (let i = 0; i < re.length; i++) {
      const h = re[i] * c + im[i] * t;
      const light = 68 + 30 * h + 98 * Math.max(0, h - 0.87) ** 2;
      image.data[4 * i] = light;
      image.data[4 * i + 1] = light + 15;
      image.data[4 * i + 2] = light + 20;
      image.data[4 * i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  };
}
