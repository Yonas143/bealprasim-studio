(() => {
  const get = s => document.querySelector(s);
  const clock = get('.local time');
  const format = new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Addis_Ababa', hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const tick = () => { clock.textContent = format.format(new Date()); };
  tick();
  setInterval(tick,1000);

  const dialog = get('#jump'), menu = get('.menu'), query = get('#query');
  const clear = get('#clear'), count = get('#count'), results = get('.results');
  for (const project of document.querySelectorAll('article')) {
    const link = document.createElement('a');
    link.href = '#' + project.id;
    link.textContent = project.querySelector('h3').textContent.trim();
    link.dataset.keywords = project.textContent;
    results.append(link);
  }

  const destinations = Array.from(dialog.querySelectorAll('nav a'));
  function filter(){
    const q = query.value.trim().toLowerCase();
    let matches = 0;
    results.hidden = !q;
    for(const a of destinations) {
      const text = (a.textContent+' '+(a.dataset.keywords || '')).toLowerCase();
      a.hidden = !q.split(/\s+/).every(word => text.includes(word));
      if(!a.hidden) matches++;
    }
    clear.hidden = !query.value;
    count.textContent = !q ? '' : matches ? matches+(matches === 1 ? ' result' : ' results') : 'No matches. Clear the search or try another word.';
  }
  function reset(){ query.value = ''; filter(); }
  function openMenu(){
    reset();
    dialog.showModal();
    dialog.scrollTop = 0;
    menu.setAttribute('aria-expanded','true');
    query.focus();
  }
  menu.hidden = false;
  menu.onclick = openMenu;
  get('#close').onclick = () => dialog.close();
  dialog.addEventListener('close',() => menu.setAttribute('aria-expanded','false'));
  dialog.addEventListener('click',e => {
    if (e.target === dialog) return dialog.close();
    const link = e.target.closest('a');
    if (!link) return;
    dialog.close();
    const section = get(link.hash);
    section.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target===query){
      dialog.querySelector('nav:not([hidden]) a:not([hidden])')?.click();
    }
    if(e.key!=='Tab') return;
    const controls = Array.from(dialog.querySelectorAll('button,input,a')).filter(el=>el.getClientRects().length);
    const first = controls[0], last = controls[controls.length-1];
    if(e.shiftKey && e.target===first){ e.preventDefault(); last.focus(); }
    if(!e.shiftKey && e.target===last){ e.preventDefault(); first.focus(); }
  });
  document.addEventListener('keydown',e=>{
    if((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k'){
      e.preventDefault();
      if(dialog.open) query.focus(); else openMenu();
    }
  });
  query.oninput = filter;
  clear.onclick = () => { reset(); query.focus(); };

  const copy = get('#copy-email'), message = get('.message'), address = get('#address');
  copy.hidden = false;
  copy.onclick = async () => {
    if(copy.getAttribute('aria-busy')==='true')return;
    copy.setAttribute('aria-busy','true');
    message.textContent = 'Copying email…';
    try{
      await navigator.clipboard.writeText(address.textContent);
      message.textContent = 'Email copied to clipboard.';
    }catch{
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      message.textContent = 'Copy failed. Use Copy on the selected address, or try again.';
    }finally{
      copy.removeAttribute('aria-busy');
    }
  };
})();
