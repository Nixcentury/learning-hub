// Add each available simulation once. IDs match the HTML data-activity-id.
// Paths are relative to the Hub root. Never read a URL from a quiz preset.
export const simulations = [
  {
    id: 'water-interference',
    subject: 'physics',
    th: 'การแทรกสอดของคลื่นน้ำ',
    en: 'Water wave interference',
    path: 'content/simulations/water-interference/index.html',
    presets: {
      'y12-q5': {
        wavelength: 2.5,
        separation: 10,
        phase: 180,
        running: false,
        probe: 'P',
        pathWavelengths: [3, 4.5],
        layers: ['probe'],
      },
    },
  },
  {
    id: 'physics-ipst-wave-optics-10-1-mini-sim',
    subject: 'physics',
    th: 'มินิซิมทวนสมบัติคลื่น 4 โหมด',
    en: 'Wave properties · four modes',
    path: 'content/physics/ipst/wave-optics/10-1-wave-properties-mini-sim.html',
  },
  {
    id: 'physics-ipst-wave-optics-10-2-double-slit-lab',
    subject: 'physics',
    th: 'แล็บสลิตคู่',
    en: 'Double-slit light lab',
    path: 'content/physics/ipst/wave-optics/10-2-double-slit-lab.html',
  },
  {
    id: 'physics-ipst-equilibrium-4-2-cg-lab',
    subject: 'physics',
    th: 'แล็บจุดศูนย์ถ่วง',
    en: 'Centre of gravity',
    path: 'content/physics/ipst/equilibrium/4-2-centre-of-gravity-lab.html',
  },
  {
    id: 'physics-ipst-equilibrium-4-3-sim',
    subject: 'physics',
    th: 'สมดุลต่อการเลื่อนที่',
    en: 'Translational equilibrium',
    path: 'content/physics/ipst/equilibrium/4-3-translational-equilibrium-simulation.html',
  },
  {
    id: 'physics-photoelectric-lab',
    subject: 'physics',
    th: 'ปรากฏการณ์โฟโตอิเล็กทริก',
    en: 'Photoelectric effect',
    path: 'content/physics/ipst/atomic-physics/photoelectric-lab.html',
  },
  {
    id: 'phys-sound-12-1-1-particle-sim',
    subject: 'physics',
    th: 'การสั่นของอนุภาคและคลื่นความดัน',
    en: 'Sound particles and pressure',
    path: 'content/physics/sound/12-1/12-1-1-sound-particle-sim.html',
  },
  {
    id: 'chemistry-acid-base-lab-guide',
    subject: 'chemistry',
    th: 'คู่มือแล็บกรด–เบส',
    en: 'Acid–base lab guide',
    path: 'content/chemistry/ipst/acid-base/10-7-10-8-acid-base-lab-guide.html',
  },
];

export function resolveSimulation(id, preset = '') {
  const item = simulations.find((sim) => sim.id === id);
  if (!item || (preset && !Object.hasOwn(item.presets || {}, preset))) return null;
  // Keep different starting configurations in separate floating windows.
  const contentId = preset ? id + '--' + preset : id;
  return { ...item, contentId, settings: preset ? item.presets[preset] : {} };
}
