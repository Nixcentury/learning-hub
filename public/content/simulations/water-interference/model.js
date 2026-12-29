// Coordinates in cm, positive x to the right and L away from the sources.
export function measure({ separation: d, wavelength, phase }, { x, L }) {
  const r1 = Math.hypot(x + d / 2, L);
  const r2 = Math.hypot(x - d / 2, L);
  const delta = Math.abs(r1 - r2);
  return {
    r1,
    r2,
    delta,
    ratio: delta / wavelength,
    theta: (Math.atan2(x, L) * 180) / Math.PI,
    angular: d * Math.abs(Math.sin(Math.atan2(x, L))),
  };
}

// Each locus has constant |r1 - r2|. Do not use the far-field approximation here.
export function loci({ separation, wavelength, phase, s1, s2 }) {
  const lines = [];
  if (!s1 || !s2) return lines;
  for (let half = 0; (half * wavelength) / 2 < separation; half++) {
    const node = (half % 2 === 0) === (phase === 180);
    lines.push({ delta: (half * wavelength) / 2, node, order: Math.ceil(half / 2) });
  }
  return lines;
}

export function locusX(d, delta, L) {
  return (delta / 2) * Math.sqrt(1 + (4 * L * L) / (d * d - delta * delta));
}

export function initialState(settings = {}) {
  const state = {
    wavelength: 2,
    separation: 8,
    phase: 0,
    amplitude: 1,
    running: true,
    s1: true,
    s2: true,
    speed: 1,
    ...settings,
    layers: new Set(settings.layers || []),
    time: 0,
  };
  // P is fixed in space after setup, even when the controls change.
  const [r1, r2] = settings.pathWavelengths?.map((n) => n * state.wavelength) || [];
  const x = r1 ? (r1 * r1 - r2 * r2) / (2 * state.separation) : 0;
  const L = r1 ? Math.sqrt(r1 * r1 - (x + state.separation / 2) ** 2) : 8;
  const far = 12 * state.separation;
  state.farDistance = far;
  state.points = { P: { x, L }, Q: { x: far * Math.tan(Math.PI / 6), L: far } };
  state.probe ||= 'P';
  return state;
}
