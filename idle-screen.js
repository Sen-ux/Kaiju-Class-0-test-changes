/* Idle terminal ambience: builds the .kdc-screen layer once the visitor is inside the archive.
   Decoration only (idle-screen.css). Skipped entirely for reduced motion. */
(()=>{
  'use strict';
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const screen=document.createElement('div');
  screen.className='kdc-screen';
  screen.setAttribute('aria-hidden','true');
  screen.innerHTML='<i class="kdc-screen-lines"></i><i class="kdc-screen-flicker"></i><i class="kdc-screen-dim"></i><i class="kdc-screen-roll"></i>';
  document.body.appendChild(screen);
  // A manual popover lives in the top layer, so it can sit above the dossier, search and
  // 3D site view dialogs too. Browsers without the Popover API keep a plain fixed layer.
  const topLayer=typeof screen.showPopover==='function';
  if(topLayer)screen.setAttribute('popover','manual');
  const raise=()=>{try{if(screen.matches(':popover-open'))screen.hidePopover();screen.showPopover();}catch{}};
  function start(){
    screen.classList.add('is-on');
    if(!topLayer)return;
    raise();
    // a dialog that opens later is placed above the layer, so lift the layer back over it
    new MutationObserver(list=>{if(list.some(r=>r.target.nodeName==='DIALOG'&&r.target.open))raise();})
      .observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  }
  if(document.body.classList.contains('entry-locked'))document.addEventListener('kdc:archive-ready',start,{once:true});
  else start();
})();
