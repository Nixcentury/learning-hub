// Only the writing surface consumes gestures. Browser controls and dialogs
// keep their native touch behaviour.
type Contact = { target: EventTarget; pointerType: string };
const contacts = new Map<number,Contact>();

// Let the engine finish a partial pen stroke before the synchronous rescue
// snapshot. A real pointercancel/lostpointercapture later is harmless.
export function finishContacts(touchOnly = false) {
  for (const [pointerId,{target,pointerType}] of [...contacts]) {
    if (touchOnly && pointerType!=='touch') continue;
    contacts.delete(pointerId);
    target.dispatchEvent(new PointerEvent('pointercancel',{pointerId,pointerType,bubbles:true}));
  }
}

export function attachSurface(host:HTMLElement, locked:()=>boolean) {
  const events = new AbortController();
  const options = {capture:true,signal:events.signal};
  host.addEventListener('pointerdown',e=>{
    if (e.pointerType==='touch') {
      // Ignore the entire contact, including movement after the stylus lifts.
      const writing = [...contacts.values()].some(p=>p.pointerType==='pen');
      if (locked() || writing) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }
    if (e.pointerType==='pen') finishContacts(true);
    if (e.target) contacts.set(e.pointerId,{target:e.target,pointerType:e.pointerType});
  },options);
  for (const name of ['pointerup','pointercancel','lostpointercapture'] as const) {
    host.addEventListener(name,e=>contacts.delete(e.pointerId),options);
  }
  // Safari can also send a native page magnification alongside pointer events.
  for (const name of ['gesturestart','gesturechange']) {
    host.addEventListener(name,e=>e.preventDefault(),{passive:false,signal:events.signal});
  }
  return ()=>{events.abort(); contacts.clear()};
}
