;(async function () {
  const root = document.querySelector('.source-page-doctors');
  if (!root || root.dataset.directoryInitialized === 'true') return;
  root.dataset.directoryInitialized = 'true';
  const controller = new AbortController();
  let disposed = false, debounce, observer;
  const cleanup = () => {
    disposed = true; clearTimeout(debounce); observer?.disconnect(); controller.abort();
    delete root.dataset.directoryInitialized;
    if (window.__arshPageScriptCleanup === cleanup) delete window.__arshPageScriptCleanup;
  };
  window.__arshPageScriptCleanup = cleanup;
  const $ = id => root.querySelector(`#${id}`);
  const listen = (target,event,handler) => target?.addEventListener(event,handler,{signal:controller.signal});
  try {
    const {loadDoctorDirectory,doctorDirectoryCard,filterDirectoryDoctors,DIRECTORY_PAGE_SIZE} = await import('/page-scripts/doctor-directory.js');
    const {publicGet,currentLanguage} = await import('/page-scripts/localized-api.js');
    if (disposed || !root.isConnected) return;
    const grid=$('grid'),count=$('count'),empty=$('empty'),end=$('endNote'),sentinel=$('sentinel');
    const q=$('q'),dept=$('dept'),doc=$('doc'),form=$('fform'),column=$('fcol'),toggle=$('ftoggle');
    if (!grid || !count || !empty || !sentinel || !q || !dept || !doc || !form) return;
    let directory=null,matches=[],shown=DIRECTORY_PAGE_SIZE,initial=true;
    const params=new URLSearchParams(location.search);
    const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const closeFilters=()=>{column?.classList.remove('open');toggle?.setAttribute('aria-expanded','false');};
    const doctorOptions=()=>{
      const selected=doc.value;
      const visible=directory.doctors.filter(d=>!dept.value||String(d.speciality_id)===dept.value);
      doc.innerHTML=window.ArshI18n.html('<option value="">Select doctor</option>'+visible.map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join(''));
      if(visible.some(d=>String(d.id)===selected))doc.value=selected;
    };
    const render=()=>{
      if(disposed||!directory)return;
      matches=filterDirectoryDoctors(directory,{query:q.value,department:dept.value,doctor:doc.value});
      const items=matches.slice(0,shown),html=items.map(doctorDirectoryCard).join('');
      // Identical server-rendered cards stay in place, including already loaded photos.
      const probe=document.createElement('div');probe.innerHTML=window.ArshI18n.html(html);
      [...probe.children].forEach((node,index)=>{
        const existing=grid.children[index];
        if(existing?.outerHTML===node.outerHTML)return;
        if(existing)existing.replaceWith(node);else grid.appendChild(node);
      });
      while(grid.children.length>items.length)grid.lastElementChild.remove();
      count.innerHTML=window.ArshI18n.html(`Showing <b>${items.length}</b> of <b>${matches.length}</b> doctors`);
      empty.style.display=matches.length?'none':'block';
      if(end)end.style.display=matches.length>DIRECTORY_PAGE_SIZE&&items.length===matches.length?'block':'none';
    };
    const resetPage=()=>{shown=DIRECTORY_PAGE_SIZE;render();};
    const apply=next=>{
      if(disposed)return;
      const department=dept.value;
      directory=next;
      dept.innerHTML=window.ArshI18n.html('<option value="">All departments</option>'+next.specialities.map(s=>`<option value="${esc(s.id)}" data-slug="${esc(s.slug)}">${esc(s.title||s.name)}</option>`).join(''));
      if([...dept.options].some(o=>o.value===department))dept.value=department;
      if(initial){
        q.value=params.get('q')||'';
        const wanted=params.get('speciality_id')||params.get('spec')||params.get('dept')||'';
        const option=[...dept.options].find(o=>o.value===wanted||o.dataset.slug===wanted||o.textContent.toLowerCase()===wanted.toLowerCase());
        if(option)dept.value=option.value;
      }
      doctorOptions();
      if(initial&&params.has('doctor')){
        const wanted=params.get('doctor').toLowerCase();
        const selected=next.doctors.find(d=>String(d.id)===wanted||d.slug.toLowerCase()===wanted||d.name.toLowerCase()===wanted);
        if(selected)doc.value=String(selected.id);
      }
      initial=false;render();
    };
    listen(q,'input',()=>{clearTimeout(debounce);debounce=setTimeout(resetPage,150);});
    listen(dept,'change',()=>{if(!directory)return;doc.value='';doctorOptions();resetPage();});
    listen(doc,'change',resetPage);
    listen($('ctype'),'change',resetPage);
    listen(form,'submit',event=>{event.preventDefault();clearTimeout(debounce);resetPage();closeFilters();});
    const reset=()=>{q.value='';dept.value='';doc.value='';$('ctype').value='';if(directory)doctorOptions();resetPage();closeFilters();};
    listen($('freset'),'click',reset);listen($('reset2'),'click',reset);
    listen(toggle,'click',()=>{const open=column.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
    const tries=$('tries');
    tries?.querySelectorAll('button').forEach(b=>b.remove());
    ['Chest pain','Knee pain','Pregnancy','Child fever','Headache','Acidity'].forEach(term=>{
      const button=document.createElement('button');button.type='button';button.textContent=window.ArshI18n.t(term);
      listen(button,'click',()=>{q.value=term;resetPage();closeFilters();});tries?.appendChild(button);
    });
    observer=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting&&directory&&shown<matches.length){shown+=DIRECTORY_PAGE_SIZE;render();}
    },{rootMargin:'300px'});observer.observe(sentinel);
    let seed=null,storage=null;
    try{seed=JSON.parse(document.getElementById('arshInitialApiData')?.textContent||'{}').doctorDirectory;}catch{}
    try{storage=window.localStorage;}catch{}
    await loadDoctorDirectory({seed,storage,language:currentLanguage(),onUpdate:apply,fetchDirectory:async()=>{
      const payload=await publicGet('/api/doctors-directory',{}, {signal:controller.signal});
      return payload.data;
    }});
  }catch(error){
    if(disposed||error?.name==='AbortError')return;
    const count=$('count');if(count){count.textContent=window.ArshI18n.t(error?.message||'Could not load doctors. Please try again.');count.setAttribute('role','status');}
  }
})();
