<script>
  import { onMount } from 'svelte';
  import { mountCanvas } from '$lib/editor/canvas';
  import { actions } from '$lib/editor/actions';
  import { activeTool, setToolOption, toolOptions, pageIndex, pageCount, zoomPercent, saveState, history } from '$lib/stores/app';
  import { preferences } from '$lib/stores/preferences';
  import Icon from '$lib/ui/Icon.svelte';
  import Toast from '$lib/ui/Toast.svelte';
  let { english } = $props();
  const tr = (th,en) => english ? en : th;
  let host;
  const tools = [['pen','ปากกา','Pen'],['highlighter','ไฮไลต์','Highlighter'],['eraser','ยางลบ','Eraser'],['hand','เลื่อน','Pan']];
  const marker = $derived($activeTool === 'highlighter');
  const palette = $derived(marker ? ['#ffd43b','#6ee7b7','#fb9abc','#8acafa'] : ['#172944','#245aca','#cb313d','#098264']);
  const color = $derived(marker ? 'highlighterColor' : 'penColor');
  onMount(() => mountCanvas(host, () => {}));
</script>
<nav aria-label={tr('เครื่องมือ','Tools')}>
  {#each tools as [id,th,en]}
    <button title={tr(th,en)} aria-label={tr(th,en)} aria-pressed={$activeTool===id} onclick={()=>activeTool.set(id)}><Icon name={id} size={19}/></button>
  {/each}
  <button title={tr('ย้อนกลับ','Undo')} disabled={!$history.canUndo} onclick={()=>actions.undo()}><Icon name="undo" size={18}/></button>
  <button title={tr('ทำซ้ำ','Redo')} disabled={!$history.canRedo} onclick={()=>actions.redo()}><Icon name="redo" size={18}/></button>
  <i></i>
  {#each palette as c}
    <button class="swatch" disabled={!marker && $activeTool!=='pen'} aria-label={c}
      aria-pressed={$toolOptions[color]===c} onclick={()=>setToolOption(color,c)}><span style:background={c}></span></button>
  {/each}
  <label><input type="checkbox" bind:checked={$preferences.fingerDraws}> {tr('ใช้นิ้วเขียน','Finger drawing')}</label>
</nav>
<main bind:this={host} role="presentation" oncontextmenu={e=>e.preventDefault()}></main>
<footer>
  <button title={tr('ก่อนหน้า','Previous')} disabled={$pageIndex===0} onclick={()=>actions.previousPage()}><Icon name="chevronLeft"/></button>
  <output>{$pageIndex+1} / {$pageCount}</output>
  <button title={tr('ถัดไป','Next')} disabled={$pageIndex+1===$pageCount} onclick={()=>actions.nextPage()}><Icon name="chevronRight"/></button>
  <i></i>
  <button title={tr('ย่อ','Zoom out')} onclick={()=>actions.zoomOut()}><Icon name="zoomOut"/></button>
  <button title={tr('พอดีความกว้าง','Fit width')} onclick={()=>actions.zoomReset()}>{$zoomPercent}%</button>
  <button title={tr('ขยาย','Zoom in')} onclick={()=>actions.zoomIn()}><Icon name="zoomIn"/></button>
  <small class:failed={$saveState==='failed'} role="status" data-save={$saveState}>
    {$saveState==='saved'?tr('บันทึกในเครื่องแล้ว','Saved locally'):$saveState==='saving'?tr('กำลังบันทึก…','Saving…'):tr('บันทึกไม่สำเร็จ','Save failed')}
  </small>
</footer>
<Toast/>
<style>
  :global(body){margin:0;height:100dvh;display:flex;flex-direction:column;overflow:hidden;color:#21375e;font:13px system-ui,sans-serif;--bg-elevated:white;--text-primary:#21375e;--error:#ac2440;--border:#c8d5e9}
  nav,footer{display:flex;align-items:center;gap:3px;padding:4px 8px;overflow:auto;white-space:nowrap;flex:none;scrollbar-width:thin;background:#f6f8ff}
  main{position:relative;overflow:hidden;flex:1;min-height:0;touch-action:none;user-select:none;-webkit-user-select:none}
  button{flex:none;display:grid;place-items:center;color:inherit;background:none;border:0;font:inherit;border-radius:8px;min-width:36px;height:36px;cursor:pointer}
  button:hover{background:#e4ebfb}button[aria-pressed=true]{background:#22385e;color:white}
  button:disabled{opacity:.36;cursor:default}
  i{height:20px;width:1px;flex:none;background:#cfdaef;margin:0 3px}
  button.swatch{min-width:30px;height:30px;border-radius:50%}
  .swatch[aria-pressed=true]{background:white;box-shadow:inset 0 0 0 2px #96add5}
  span{height:18px;width:18px;border-radius:50%}
  small,label{margin-left:auto;padding-inline:6px;font-size:12px}
  small{color:#136752}small.failed{color:#ac2440;font-weight:bold}
  label{display:flex;align-items:center;gap:4px}input{width:16px;height:16px}
  @media(max-width:530px){
    nav{flex-wrap:wrap;justify-content:center;gap:2px;padding:3px}nav i{display:none}
    label{margin:0;padding:2px 4px;font-size:11px}button{min-width:34px;height:34px}
    button.swatch{min-width:27px;height:27px}small{padding-right:16px}
  }
  @media(max-width:430px){footer{padding:2px;gap:0}footer button{min-width:30px}small{white-space:normal;text-align:end}}
</style>
