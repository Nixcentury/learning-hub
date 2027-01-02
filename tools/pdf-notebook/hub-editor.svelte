<script>
  import { onMount, tick } from 'svelte';
  import { mountCanvas } from '$lib/editor/canvas';
  import { actions } from '$lib/editor/actions';
  import { activeTool, setToolOption, toolOptions, pageIndex, pageCount, zoomPercent, saveState, history, itemCount } from '$lib/stores/app';
  import { preferences } from '$lib/stores/preferences';
  import { attachSurface, finishContacts } from './hub-touch';
  import Icon from '$lib/ui/Icon.svelte';
  import Toast from '$lib/ui/Toast.svelte';
  let { english, edition, shelf, update, save, markedPages, makePdf, clearInk } = $props();
  const tr = (th,en) => english ? en : th;
  let host, dialog;
  let field = $state();
  let panel = $state('');
  let busy = $state(false);
  let error = $state('');
  let draft = $state('');
  let marked = $state([]);
  let jump = $state(1);
  let attempt = 0;
  let range = $state('all');
  let job = $state(null);
  let progress = $state('');
  let outputFile = $state(null);
  let shareable = $state(false);
  const ranges = [['all','ทุกหน้า','All pages'],['page','หน้าปัจจุบัน','Current page'],['marked','เฉพาะหน้าที่เขียน','Pages with ink']];

  async function prepare() {
    if (busy) return;
    error = '';
    busy = true;
    progress = '';
    const request = new AbortController();
    job = request;
    try {
      const result = await makePdf(range,request.signal,(n,total)=>{progress = n+' / '+total});
      if (request.signal.aborted) return;
      outputFile = result;
      shareable = false;
      try { shareable = !!navigator.share && !!navigator.canShare?.({files:[result]}); } catch {}
    } catch (e) {
      if (request.signal.aborted) return;
      error = e.message==='empty' ? tr('ยังไม่มีลายมือในเล่มนี้','No ink in this notebook yet.') :
        tr('สร้าง PDF ไม่สำเร็จ ลองบันทึกแล้วส่งออกทีละหน้า','Could not create PDF. Retry saving or export one page at a time.');
    } finally {
      busy = false;
      job = null;
    }
  }
  function downloadPdf() {
    const link = document.createElement('a');
    const url = URL.createObjectURL(outputFile);
    link.href = url;
    link.download = outputFile.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 60000);
  }
  // Keep a fresh user gesture for the system share sheet, even on long jobs.
  async function sharePdf() {
    if (busy) return;
    busy = true;
    error = '';
    try { await navigator.share({files:[outputFile]}); }
    catch(e) {
      if (e.name!=='AbortError') error=tr('แชร์ไม่ได้ กรุณาดาวน์โหลดไฟล์แทน','Unable to share. Download the file instead.');
    } finally { busy = false; }
  }

  const book = $derived($shelf.books.find(b => b.id === $shelf.active));
  const tools = [['pen','ปากกา','Pen'],['highlighter','ไฮไลต์','Highlighter'],['eraser','ยางลบ','Eraser'],
    ['hand','เลื่อน','Pan'],['laser','เลเซอร์ชั่วคราว','Laser pointer']];
  const marker = $derived($activeTool === 'highlighter');
  const erasing = $derived($activeTool === 'eraser');
  const coloring = $derived(marker || $activeTool === 'pen');
  const color = $derived(marker ? 'highlighterColor' : 'penColor');
  const size = $derived(marker ? 'highlighterSize' : erasing ? 'eraserSize' : 'penSize');
  const sizes = $derived(marker ? [10,18,28] : erasing ? [8,16,32] : [1,2,4]);
  const palette = $derived(marker ? ['#ffd43b','#6ee7b7','#fb9abc','#8acafa','#c3a0ff'] :
    ['#172944','#245aca','#cb313d','#098264','#8451c6']);
  const titles = {
    export:['ส่งออก PDF พร้อมลายมือ','Export PDF with notes'],
    books:['สมุดของฉบับนี้','Notebooks for this edition'], rename:['เปลี่ยนชื่อสมุด','Rename notebook'],
    new:['สร้างสมุดใหม่','New notebook'], pages:['เลือกหน้า','Go to page'],
    options:['เครื่องมือเขียน','Drawing options'], clear:['ล้างลายมือหน้านี้','Clear ink on this page']
  };
  const status = $derived($saveState==='failed' ? tr('บันทึกไม่สำเร็จ · ลองอีกครั้ง','Save failed · Retry') :
    $saveState==='saving' ? tr('กำลังบันทึก…','Saving…') : tr('บันทึกในเครื่องแล้ว','Saved locally'));

  let locked = $state(false);
  const lockLabel = $derived(locked ? tr('ปลดล็อกการสัมผัส','Unlock touch') : tr('ล็อกการสัมผัสบนกระดาษ','Lock touch on paper'));
  function toggleLock() {
    finishContacts(true);
    locked = !locked;
  }
  onMount(() => {
    const unmount = mountCanvas(host, () => {});
    const detach = attachSurface(host,()=>locked);
    return ()=>{detach();unmount()};
  });

  async function show(key) {
    if (busy) return;
    const token = ++attempt;
    error = '';
    panel = key;
    if (key==='export') { range = 'all'; outputFile = null; }
    draft = key==='rename' ? book.name : '';
    jump = $pageIndex+1;
    marked = [];
    if (!dialog.open) dialog.showModal();
    if (key==='pages') {
      busy = true;
      try {
        const pages = await markedPages();
        if (token===attempt) marked = pages;
      } catch {
        error = tr('อ่านรายการหน้าที่เขียนไม่ได้ กรุณาลองใหม่','Unable to read marked pages. Try again.');
      } finally { busy = false; }
    } else if (key==='rename' || key==='new') {
      await tick();
      field?.focus();
      field?.select();
    }
  }
  async function commit(action,input) {
    if (busy) return;
    error = '';
    busy = true;
    try {
      await update(action, input);
      dialog.close();
    } catch(e) {
      error = e.message==='duplicate' ? tr('ชื่อนี้มีแล้ว กรุณาใช้ชื่ออื่น','This name is taken.') :
        e.message==='name' ? tr('กรุณาใส่ชื่อสมุด','Enter a name.') :
        tr('บันทึกไม่สำเร็จ ยังอยู่ในเล่มเดิม ตรวจพื้นที่ว่างแล้วลองอีกครั้ง','Cannot save. Check free space and retry.');
    } finally { busy = false; }
  }
  function go(n) {
    if (!Number.isInteger(n) || n<1 || n>$pageCount) return;
    actions.goToPage(n-1);
    dialog.close();
  }
  function chooseTool(tool) {
    if ($activeTool===tool && (coloring || erasing)) show('options');
    else activeTool.set(tool);
  }
</script>
{#snippet swatches()}
  {#each palette as c}
    <button class="swatch" aria-label={c} aria-pressed={$toolOptions[color]===c}
      onclick={()=>setToolOption(color,c)}><span style:background={c}></span></button>
  {/each}
{/snippet}
<nav aria-label={tr('เครื่องมือ','Tools')}>
  <button class="title" data-books title={book.name} aria-label={tr('เลือกสมุด','Notebooks')} onclick={()=>show('books')}>
    <Icon name="notebook" size={19}/><b>{book.name}</b><Icon name="chevronDown" size={13}/>
  </button>
  <i></i>
  {#each tools as [id,th,en]}
    <button title={tr(th,en)} aria-label={tr(th,en)} aria-pressed={$activeTool===id} onclick={()=>chooseTool(id)}><Icon name={id} size={20}/></button>
  {/each}
  <button data-options title={tr(...titles.options)} aria-label={tr(...titles.options)} onclick={()=>show('options')}>
    {#if coloring}<span class="chip" style:background={$toolOptions[color]}></span>{:else}<Icon name="gear" size={18}/>{/if}
    <Icon name="chevronDown" size={12}/>
  </button>
  {#if coloring}<div class="quick">{@render swatches()}</div>{/if}
  <i></i>
  <button title={tr('ย้อนกลับ','Undo')} disabled={!$history.canUndo} onclick={()=>actions.undo()}><Icon name="undo" size={19}/></button>
  <button title={tr('ทำซ้ำ','Redo')} disabled={!$history.canRedo} onclick={()=>actions.redo()}><Icon name="redo" size={19}/></button>
</nav>
<main bind:this={host} role="presentation" oncontextmenu={e=>e.preventDefault()}></main>
<footer>
  <button title={tr('ก่อนหน้า','Previous')} disabled={$pageIndex===0} onclick={()=>actions.previousPage()}><Icon name="chevronLeft"/></button>
  <button data-pages title={tr(...titles.pages)} onclick={()=>show('pages')}><output>{$pageIndex+1} / {$pageCount}</output></button>
  <button title={tr('ถัดไป','Next')} disabled={$pageIndex+1===$pageCount} onclick={()=>actions.nextPage()}><Icon name="chevronRight"/></button>
  <i></i>
  <button title={tr('ย่อ','Zoom out')} onclick={()=>actions.zoomOut()}><Icon name="zoomOut"/></button>
  <button title={tr('พอดีความกว้าง','Fit width')} onclick={()=>actions.zoomReset()}>{$zoomPercent}%</button>
  <button title={tr('ขยาย','Zoom in')} onclick={()=>actions.zoomIn()}><Icon name="zoomIn"/></button>
  <span class="edition">{edition}</span>
  <b class="compact-name">{book.name}</b>
  <button class="lock" class:engaged={locked} data-lock title={lockLabel} aria-label={lockLabel}
    aria-pressed={locked} onclick={toggleLock}><Icon name={locked?'lock':'unlock'} size={17}/></button>
  <button class="status" class:failed={$saveState==='failed'} title={status} data-save={$saveState}
    aria-live="polite" onclick={()=>save().catch(()=>{})}>
    <Icon name={$saveState==='failed'?'warning':$saveState==='saving'?'save':'check'}/><span>{status}</span>
  </button>
  <button class="export" data-export title={tr(...titles.export)} aria-label={tr(...titles.export)} onclick={()=>show('export')}>
    <Icon name="export" size={18}/><span>{tr('ส่งออก','Export')}</span>
  </button>
</footer>
<dialog bind:this={dialog} aria-labelledby="heading" onclose={()=>{outputFile=null}} oncancel={e=>{if(busy)e.preventDefault()}}>
  <header>
    <div><small>{edition}</small><h2 id="heading">{panel ? tr(...titles[panel]) : ''}</h2></div>
    <button aria-label={tr('ปิด','Close')} data-close disabled={busy} onclick={()=>dialog.close()}><Icon name="close" size={20}/></button>
  </header>
  <section>
    {#if panel==='export'}
      <b>{book.name}</b>
      {#if job}
        <p role="status">{tr('กำลังสร้าง PDF…','Preparing PDF…')} {progress}</p>
        <button class="secondary" onclick={()=>job.abort()}>{tr('ยกเลิก','Cancel')}</button>
      {:else if outputFile}
        <p role="status">{outputFile.name} · {Math.ceil(outputFile.size/1024)} KB</p>
        <div class="line">
          <button data-download class="primary" disabled={busy} onclick={downloadPdf}>{tr('ดาวน์โหลด PDF','Download PDF')}</button>
          {#if shareable}
            <button data-share class="secondary" disabled={busy} onclick={sharePdf}>{tr('แชร์','Share')}</button>
          {/if}
        </div>
        {#if !shareable}<p>{tr('อุปกรณ์นี้แชร์ไฟล์ผ่านเว็บไม่ได้ ดาวน์โหลดแล้วแชร์จากเครื่องได้','Download and share from your device.')}</p>{/if}
        <button class="secondary" data-change-range disabled={busy} onclick={()=>{outputFile=null;error=''}}>{tr('เลือกหน้าใหม่','Change pages')}</button>
      {:else}
        {#each ranges as [id,th,en]}
          <button class="row" data-range={id} aria-pressed={range===id} onclick={()=>{range=id;error=''}}>
            <b>{tr(th,en)} {id==='page' ? '('+($pageIndex+1)+')' : id==='all' ? '('+$pageCount+')' : ''}</b>
            {#if range===id}<Icon name="check"/>{/if}
          </button>
        {/each}
        <p>{tr('สร้างสำเนาจากสมุดเล่มนี้ในเครื่อง เก็บ PDF ต้นฉบับไว้เหมือนเดิม','Create a local copy from this notebook. The original stays unchanged.')}</p>
        <button class="primary" data-prepare onclick={prepare}>{tr('สร้าง PDF','Create PDF')}</button>
      {/if}
    {:else if panel==='books'}
      {#each $shelf.books as row}
        <button class="row" data-book aria-pressed={row.id===book.id} disabled={busy}
          onclick={()=>row.id===book.id ? dialog.close() : commit('switch',row.id)}>
          <Icon name="notebook" size={18}/><b>{row.name}</b>
          {#if row.id===book.id}<Icon name="check"/>{/if}
        </button>
      {/each}
      <div class="line">
        <button class="secondary" data-rename disabled={busy} onclick={()=>show('rename')}>{tr('เปลี่ยนชื่อ','Rename')}</button>
        <button class="primary" data-new disabled={busy} onclick={()=>show('new')}><Icon name="plus"/>{tr('สมุดใหม่','New notebook')}</button>
      </div>
      <p>{tr('เก็บในเบราว์เซอร์นี้เท่านั้น การล้างข้อมูลเว็บไซต์อาจทำให้สมุดหาย','Stored only in this browser. Clearing site data may erase your notes.')}</p>
    {:else if panel==='new' || panel==='rename'}
      <form onsubmit={e=>{e.preventDefault();commit(panel,draft)}}>
        <label for="book-name">{tr('ชื่อสมุด','Notebook name')}</label>
        <input id="book-name" bind:this={field} bind:value={draft} maxlength="60" placeholder={tr('เช่น ม.5 ห้อง 1','e.g. Year 12 A')} required/>
        <div class="line">
          <button type="button" disabled={busy} onclick={()=>show('books')}>{tr('ยกเลิก','Cancel')}</button>
          <button class="primary" disabled={busy || !draft.trim()}>{tr('บันทึก','Save')}</button>
        </div>
      </form>
    {:else if panel==='pages'}
      <form class="line" onsubmit={e=>{e.preventDefault();go(jump)}}>
        <input type="number" min="1" max={$pageCount} required inputmode="numeric" bind:value={jump} aria-label={tr('หน้า','Page')}/>
        <span>/ {$pageCount}</span>
        <button class="primary">{tr('ไปที่หน้า','Go')}</button>
      </form>
      <h3>{tr('หน้าที่เขียนไว้','Pages with ink')}</h3>
      <div class="marks">
        {#each marked as n}
          <button data-marked class="secondary" aria-current={n===$pageIndex+1?'page':undefined} onclick={()=>go(n)}>{n}</button>
        {:else}
          <p>{busy ? tr('กำลังอ่าน…','Loading…') : !error ? tr('ยังไม่มีลายมือในเล่มนี้','No ink in this notebook yet.') : ''}</p>
        {/each}
      </div>
    {:else if panel==='options'}
      {#if coloring}
        <h3>{marker ? tr('สีไฮไลต์','Highlighter color') : tr('สีปากกา','Pen color')}</h3>
        <div class="line">{@render swatches()}
          <input type="color" value={$toolOptions[color]} aria-label={tr('เลือกสีเอง','Custom color')}
            oninput={e=>setToolOption(color,e.currentTarget.value)}/>
        </div>
      {:else if erasing}
        <div class="line">
          {#each [['stroke','ลบทั้งเส้น','Whole stroke'],['area','ลบบางส่วน','Partial']] as [mode,th,en]}
            <button class="secondary" data-eraser={mode} aria-pressed={$toolOptions.eraserMode===mode}
              onclick={()=>setToolOption('eraserMode',mode)}>{tr(th,en)}</button>
          {/each}
        </div>
      {:else}
        <p>{$activeTool==='laser' ? tr('แสงเลเซอร์จางหายเองและไม่บันทึกลงสมุด','Laser marks fade without being saved.') :
          tr('ลากเพื่อเลื่อน ใช้สองนิ้วเพื่อซูม','Drag to pan. Pinch to zoom.')}</p>
      {/if}
      {#if coloring || erasing}
        <h3>{tr('ขนาด','Size')}</h3>
        <div class="line">
          {#each sizes as n}
            <button class="secondary" data-size={n} aria-pressed={$toolOptions[size]===n}
              onclick={()=>setToolOption(size,n)}><span class="sample" style:height={Math.min(n,19)+'px'}></span>{n}</button>
          {/each}
        </div>
      {/if}
      <button class="row" data-touch-lock aria-pressed={locked} onclick={toggleLock}>
        <Icon name={locked?'lock':'unlock'}/>{lockLabel}
      </button>
      <label class="finger"><input type="checkbox" disabled={locked} bind:checked={$preferences.fingerDraws}/> {tr('ใช้นิ้วเขียน','Finger drawing')}</label>
      <p>{locked ? tr('ล็อกแล้ว วางมือบนกระดาษได้ ใช้ปากกาเขียนและปุ่มด้านล่างเพื่อเลื่อนหน้าหรือซูม','Touch locked. Use the pen to write and the footer to change pages or zoom.') :
        tr('ปิดการใช้นิ้วเขียนเพื่อใช้ปากกาเขียน นิ้วเดียวเลื่อน สองนิ้วซูม','Leave finger drawing off to write with a pen, scroll with one finger and pinch with two.')}</p>
      <button class="danger" data-clear disabled={!$itemCount} onclick={()=>show('clear')}><Icon name="trash"/>{tr('ล้างลายมือหน้า','Clear ink on page')} {$pageIndex+1}</button>
    {:else if panel==='clear'}
      <p>{book.name} · {tr('หน้า','Page')} {$pageIndex+1}</p>
      <p>{tr('ลบเฉพาะลายมือในหน้านี้ ย้อนกลับได้ก่อนปิดหรือสลับสมุด','Only ink on this page will be removed. Undo before closing or switching notebooks.')}</p>
      <div class="line">
        <button class="secondary" onclick={()=>show('options')}>{tr('ยกเลิก','Cancel')}</button>
        <button class="danger" data-confirm-clear onclick={()=>{clearInk();dialog.close()}}>{tr('ยืนยันล้าง','Clear ink')}</button>
      </div>
    {/if}
    {#if error}<p class="failed" role="alert">{error}</p>{/if}
  </section>
</dialog>
<Toast/>
<style>
  :global(body){margin:0;height:100dvh;display:flex;flex-direction:column;overflow:hidden;color:#203457;font:14px/1.45 system-ui,sans-serif;--bg-elevated:white;--text-primary:#21375e;--error:#ac2440;--border:#c8d5e9}
  *,*::before,*::after{box-sizing:border-box}
  main{position:relative;overflow:hidden;flex:1;min-height:0;touch-action:none;-webkit-touch-callout:none;overscroll-behavior:contain;user-select:none;-webkit-user-select:none}
  nav,footer,header,.line,.quick,.marks,.finger{display:flex;align-items:center;gap:4px}
  nav,footer{padding:4px 8px;white-space:nowrap;flex:none;background:#f8faff;overflow:auto;scrollbar-width:thin}
  nav{border-bottom:1px solid #c6d3e6}
  footer{border-top:1px solid #c6d3e6;font-size:13px;padding-block:1px;font-variant-numeric:tabular-nums}
  button{display:inline-flex;align-items:center;justify-content:center;flex:none;gap:6px;min-width:42px;min-height:42px;padding:6px;color:inherit;background:transparent;border:1px solid transparent;border-radius:10px;font:inherit;cursor:pointer;touch-action:manipulation}
  button:focus-visible,input:focus-visible{outline:2px solid #416fcb;outline-offset:-2px}
  @media(hover:hover){button:hover{background:#eaf0fb}}
  button[aria-pressed=true],button[aria-current=page],.primary{background:#20365d;color:white}
  button:disabled{opacity:.35;cursor:default}
  b,.edition{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}
  .title{background:#e9edff;color:#302e6f;max-width:min(22vw,210px);padding-inline:10px}
  .title :global(svg),.row :global(svg){flex:none}
  i{height:23px;width:1px;flex:none;background:#cdd8ea;margin-inline:3px}
  .quick{gap:1px;margin-inline:3px auto}
  .swatch{min-width:35px;border-radius:50%;min-height:35px;padding:5px}
  .swatch[aria-pressed=true]{background:white;box-shadow:inset 0 0 0 2px #859fc8}
  .swatch span,.chip{height:21px;width:21px;border-radius:50%;box-shadow:inset 0 0 0 1px #20365d22}
  .chip{width:16px;height:16px}
  .sample{width:19px;background:currentColor;border-radius:12px}
  .compact-name{display:none}
  .edition{margin-inline:auto;color:#546787;font-weight:600}
  .export{background:#e9edff;color:#253f79;font-weight:600;padding-inline:10px}
  @media(max-width:680px){.export span{display:none}.export{padding-inline:5px}}
  .lock{margin-left:auto}
  @media(max-width:690px){.lock:not(.engaged){display:none}.lock.engaged + .status span{display:none}.status{margin-left:auto}}
  @media(max-width:365px){.compact-name:has(+ .lock.engaged){display:none}}
  .status{font-size:12px;color:#087058;padding-right:14px}
  .failed,.danger{color:#a1243b;background:#fff0f2}
  dialog{padding:0;border:1px solid #cdd8ea;border-radius:16px;width:min(370px,96vw);max-width:96vw;max-height:94dvh;overflow:auto;color:inherit;box-shadow:0 14px 40px #142e5740}
  dialog::backdrop{background:#13284855}
  header{position:sticky;top:0;padding:10px 14px;background:#f6f8ff;justify-content:space-between;border-bottom:1px solid #dce3f3;z-index:1}
  header div{min-width:0;overflow-wrap:anywhere}
  h2,h3,p{margin:0}h2{font-size:17px}h3{font-size:14px}
  small,p{color:#526580;overflow-wrap:anywhere}
  section,form{display:grid;gap:12px;min-width:0;grid-template-columns:minmax(0,1fr)}
  section{padding:16px}
  .row{width:100%;justify-content:flex-start;padding:8px 12px;background:#f4f7fc}
  .row b{flex:1}
  .line,.marks{gap:6px;flex-wrap:wrap}
  .secondary,.primary,.danger{font-weight:600;flex:auto;padding-inline:12px}
  .secondary{background:#edf2fb}
  .marks button{flex:none}
  input{color:inherit;font:inherit;font-size:16px;border:1px solid #b6c4df;padding:7px;border-radius:9px;min-height:42px}
  input[type=number]{width:84px}input[type=color]{width:45px;padding:3px;background:white}
  input[type=checkbox]{width:21px;height:21px;min-height:0;accent-color:#22385e}
  .finger{min-height:40px;border-top:1px solid #e0e7f4;padding-top:8px}
  @media(max-width:820px){.quick{display:none}nav{justify-content:center}.title{max-width:25vw;margin-right:auto}}
  @media(max-width:590px){.compact-name{display:block;margin-left:auto;padding-inline:3px;font-size:12px;color:#354678}.title{max-width:42px;min-width:38px;padding:5px}.title b,.title :global(svg:last-child),i,.edition{display:none}nav,footer{gap:1px;padding-inline:3px}button{min-width:38px}.status{padding-inline:4px}}
  @media(max-width:430px){nav{justify-content:space-between}.status:not(.failed) span{display:none}.failed.status{white-space:normal;font-size:11px;flex:1;line-height:1.2}nav button,footer button{min-width:34px;padding:4px}.title{margin-right:0}}
  @media(max-width:365px){nav button,footer button{min-width:31px}nav button{padding-inline:3px}nav{justify-content:flex-start}}
</style>
