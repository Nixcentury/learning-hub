// One local MathJax instance per simulation iframe. No scanning of controls or canvas.
let ready;
function renderer() {
  if (!ready) {
    ready = new Promise((resolve, reject) => {
      window.MathJax = {
        loader: { load: ['ui/safe'] },
        tex: { packages: ['base', 'ams'], tags: 'none' },
        svg: { fontCache: 'local' },
        options: { enableMenu: false },
        startup: { typeset: false },
      };
      const script = document.createElement('script');
      script.src = new URL('../vendor/mathjax-3.2.2/es5/tex-svg.js', import.meta.url).href;
      script.onerror = () => reject(new Error('MathJax unavailable'));
      script.onload = () => {
        const math = window.MathJax;
        if (!math.startup?.promise) return reject(new Error('MathJax startup failed'));
        math.startup.promise.then(() => resolve(math), reject);
      };
      document.head.append(script);
    });
  }
  return ready;
}

// Author static TeX in data-tex, with readable text as its fallback and accessible name.
// Keep changing numbers in sibling elements so sliders never trigger new conversions.
export async function typesetSimulationMath(root) {
  const targets = root.querySelectorAll('[data-tex]:not([data-typeset])');
  if (!targets.length) return;
  let math;
  try {
    math = await renderer();
  } catch (error) {
    console.warn('Keeping readable simulation formulas', error);
    return;
  }
  for (const target of targets) {
    if (target.hasAttribute('data-typeset')) continue;
    target.dataset.typeset = 'pending';
    try {
      const output = await math.tex2svgPromise(target.dataset.tex, {
        display: target.classList.contains('sim-equation'),
      });
      if (output.querySelector('[data-mml-node="merror"]')) throw new Error('Invalid TeX');
      target.setAttribute('role', 'math');
      target.setAttribute('aria-label', target.textContent.trim());
      // The wrapper supplies the accessible name. Mount only the drawing, not duplicate MathML.
      const svg = output.querySelector('svg');
      svg.setAttribute('aria-hidden', 'true');
      target.replaceChildren(svg);
      target.dataset.typeset = 'ready';
    } catch (error) {
      target.dataset.typeset = 'fallback';
      console.warn('Keeping formula text', target.dataset.tex, error);
    }
  }
}
