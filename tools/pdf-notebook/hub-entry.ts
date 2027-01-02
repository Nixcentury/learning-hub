import { mount, tick } from 'svelte';
import Editor from './hub-editor.svelte';
import { readPdf } from '$lib/pdf/pdf';
import { Doc } from '$lib/engine/doc';
import { showNotebook, currentPage } from '$lib/editor/canvas';
import { actions } from '$lib/editor/actions';
import { PageLoader } from '$lib/storage/loader';
import { Saver } from '$lib/storage/saver';
import { database } from '$lib/storage/db';
import { keepRescue, recover, dropRescue } from '$lib/storage/rescue';
import { lockNotebook } from '$lib/editor/locks';
import { saveState, addToast, notebookOpen } from '$lib/stores/app';

let saver: Saver | undefined;
let started = false;
let mounted = false;
const backup = () => {
  if (!saver) return;
  keepRescue(saver.unsaved());
  void saver.flush();
};
window.addEventListener('pagehide', backup);
document.addEventListener('visibilitychange', () => { if (document.hidden) backup(); });

// A same-origin player creates one disposable frame per open document.
// No document URLs, tokens or file bytes in the frame's URL or local storage.
async function open({ file, id, page, english }) {
  if (started || !/^[0-9a-f]{64}$/.test(id)) throw Error('Invalid notebook session');
  started = true;
  document.documentElement.lang = english ? 'en' : 'th';
  if (!await lockNotebook(id)) throw Error('busy');
  await database();
  if (!await recover(id)) throw Error('storage');
  const pdf = await readPdf(file, id);
  const pages = pdf.pages.map(({w,h}, i) => ({
    id: id + '-' + (i+1), w, h, paper: {style:'blank', color:'white', spacing:20},
    pdf: {assetId:id, page:i+1, x:0, y:0, w, h}
  }));
  const now = Date.now();
  const doc = new Doc({id, kind:'paper', name:'PDF', pages, refs:[], createdAt:now, updatedAt:now}, null);
  const loader = new PageLoader(doc, () => addToast(english?'Cannot load ink':'โหลดลายมือไม่สำเร็จ','error'));
  saver = new Saver(doc, {state: state => {
    saveState.set(state);
    if (state === 'saved') dropRescue(id);
  }});
  showNotebook({doc,loader,saver});
  notebookOpen.set(true);
  const index = Math.min(pages.length - 1, Math.max(0, page-1));
  if (!(await loader.ensure(pages[index].id))?.ready) throw Error('storage');
  mount(Editor,{target:document.body,props:{english}});
  await tick();
  actions.goToPage(index);
  mounted = true;
}
async function flush() {
  if (!saver) return;
  await saver.flush();
  if (saver.pending) { keepRescue(saver.unsaved()); throw Error('storage'); }
  return currentPage()+1;
}
if (parent !== window) Object.assign(window,{hubBook:{open,flush,backup,page:()=>mounted ? currentPage()+1 : null}});
