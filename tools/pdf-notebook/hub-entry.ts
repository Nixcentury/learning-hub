import { mount, tick } from 'svelte';
import { writable } from 'svelte/store';
import { openDB } from 'idb';
import Editor from './hub-editor.svelte';
import { readPdf } from '$lib/pdf/pdf';
import { Doc } from '$lib/engine/doc';
import { showNotebook, currentPage, editor, type Session } from '$lib/editor/canvas';
import { actions } from '$lib/editor/actions';
import { PageLoader } from '$lib/storage/loader';
import { Saver } from '$lib/storage/saver';
import { database } from '$lib/storage/db';
import { keepRescue, recover, dropRescue } from '$lib/storage/rescue';
import { lockNotebook } from '$lib/editor/locks';
import { saveState, addToast, notebookOpen } from '$lib/stores/app';
import { penIsDown } from '$lib/engine/input';

type Book = { id:string; name:string };
type Shelf = { active:string; books:Book[] };
let session: Session | undefined;
let started = false;
let mounted = false;
let switching = false;
const backup = () => {
  if (!session) return;
  keepRescue(session.saver.unsaved());
  void session.saver.flush();
};
window.addEventListener('pagehide', backup);
document.addEventListener('visibilitychange', () => { if (document.hidden) backup(); });

async function save() {
  const saver = session?.saver;
  if (!saver || penIsDown()) throw Error('busy');
  await saver.flush();
  if (saver.pending || saver.state === 'failed') {
    keepRescue(saver.unsaved());
    throw Error('storage');
  }
}
async function flush() {
  if (switching) throw Error('busy');
  await save();
  return currentPage()+1;
}

// Keep the Round 2 ID for the original book and use the same PDF in memory
// for every additional book. Neither the PDF bytes nor its URL go into the catalog.
async function open({ file, id, page, english, edition }) {
  if (started || !/^[0-9a-f]{64}$/.test(id)) throw Error('Invalid notebook session');
  started = true;
  document.documentElement.lang = english ? 'en' : 'th';
  if (!await lockNotebook(id)) throw Error('busy');
  const db = await database();
  const catalog = await openDB('learning-hub-pdf-catalog-v1', 1, {
    upgrade(d) { d.createObjectStore('shelves'); }
  });
  let value:Shelf = (await catalog.get('shelves',id)) ?? {
    active:id, books:[{id, name:english ? 'My notes' : 'สมุดของฉัน'}]
  };
  const shelf = writable(value);
  const pdf = await readPdf(file, id);

  async function load(book:Book, index:number):Promise<Session> {
    if (!await recover(book.id)) throw Error('storage');
    const pages = pdf.pages.map(({w,h}, i) => ({
      id: book.id + '-' + (i+1), w, h, paper: {style:'blank' as const, color:'white' as const, spacing:20},
      pdf: {assetId:id, page:i+1, x:0, y:0, w, h}
    }));
    const now = Date.now();
    const doc = new Doc({id:book.id, kind:'paper', name:'PDF', pages, refs:[], createdAt:now, updatedAt:now}, null);
    const loader = new PageLoader(doc, () => addToast(english?'Cannot load ink':'โหลดลายมือไม่สำเร็จ','error'));
    if (!(await loader.ensure(pages[index].id))?.ready) throw Error('storage');
    const saver = new Saver(doc, {state: state => {
      saveState.set(state);
      if (state === 'saved') dropRescue(book.id);
    }});
    return {doc,loader,saver};
  }

  async function update(action:'switch'|'rename'|'new', input:string) {
    if (switching) throw Error('busy');
    switching = true;
    let next:Session | undefined;
    try {
      await save();
      const index = currentPage();
      let {active,books} = value;
      if (action === 'switch') {
        if (!books.some(b => b.id === input)) throw Error('unknown');
        active = input;
      } else {
        const name = input.trim().normalize('NFC');
        if (!name || name.length > 60) throw Error('name');
        if (books.some(b => (action === 'new' || b.id !== active) &&
          b.name.toLowerCase() === name.toLowerCase())) throw Error('duplicate');
        if (action === 'new') {
          active = id + ':' + crypto.randomUUID();
          books = [...books,{id:active,name}];
        } else books = books.map(b => b.id === active ? {...b,name} : b);
      }
      if (active !== value.active) next = await load(books.find(b=>b.id===active)!,index);
      // Only replace the displayed session after the catalog write succeeds.
      await catalog.put('shelves',{active,books},id);
      if (next) {
        session!.saver.close();
        session!.loader.close();
        session = next;
        next = undefined;
        saveState.set('saved');
        showNotebook(session);
        actions.goToPage(index);
      }
      value = {active,books};
      shelf.set(value);
    } finally {
      next?.loader.close();
      next?.saver.close();
      switching = false;
    }
  }

  async function markedPages() {
    await save();
    const active = value.active;
    const marked:number[] = [];
    // Cursor over this book only. Empty packed item lists are the JSON string [].
    let cursor = await db.transaction('pages').store.index('notebookId').openCursor(active);
    while (cursor) {
      const row = cursor.value;
      if (row.items.size > 2) marked.push(Number(row.id.slice(active.length+1)));
      cursor = await cursor.continue();
    }
    return marked.sort((a,b)=>a-b);
  }

  function clearInk() {
    const ed = editor();
    if (!ed || switching || penIsDown()) return;
    const meta = ed.doc.notebook.pages[currentPage()];
    const data = ed.doc.page(meta.id);
    if (!data?.ready || !data.items.length) return;
    ed.select.clear();
    ed.view.history.run({type:'items',pageId:meta.id,
      removed:data.items.map((item,index)=>({item,index})), added:[]});
  }

  const index = Math.min(pdf.pages.length - 1, Math.max(0, page-1));
  session = await load(value.books.find(b=>b.id===value.active)!,index);
  showNotebook(session);
  notebookOpen.set(true);
  mount(Editor,{target:document.body,props:{english,edition,shelf,update,save,markedPages,clearInk}});
  await tick();
  actions.goToPage(index);
  mounted = true;
}
if (parent !== window) Object.assign(window,{hubBook:{open,flush,backup,page:()=>mounted ? currentPage()+1 : null}});
