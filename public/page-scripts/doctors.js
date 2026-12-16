;(async function () {
const pageRoot=document.querySelector('.source-page-doctors');
if(!pageRoot)return;
const [{doctorLabel},{orderDoctors,orderSpecialities}]=await Promise.all([import('/page-scripts/doctor-label.js'),import('/page-scripts/display-order.js')]);
if(!pageRoot.isConnected)return;
const api=window.ArshApi, PER_PAGE=12, $=id=>document.getElementById(id), runtime=window;
if(runtime.__arshDoctorsPageInitialized)return;
const modern=Boolean($("dept"));
const grid=$("grid"),loader=$("loader"),empty=$("empty"),endNote=$("endNote"),countEl=$("count"),sentinel=$("sentinel");
const qEl=$("q"),deptEl=modern?$("dept"):$("spec"),docEl=modern?$("doc"):null,typeEl=modern?$("ctype"):null;
const filterForm=modern?$("fform"):$("finderForm"),filterColumn=modern?$("fcol"):null,toggle=modern?$("ftoggle"):null;
if(!api||!grid||!loader||!empty||!countEl||!sentinel||!qEl||!deptEl||!filterForm)return;
runtime.__arshDoctorsPageInitialized=true;
let page=1,total=0,pageSize=PER_PAGE,loading=false,done=false,ticket=0,doctors=[],matches=null,debounce;
const registered=[];let observer,timer;
const urlParams=new URLSearchParams(location.search);
const initialSpeciality=urlParams.get("speciality_id")||urlParams.get("spec")||urlParams.get("dept")||"";
if(urlParams.get("q"))qEl.value=urlParams.get("q");
function listen(target,type,handler){if(!target)return;target.addEventListener(type,handler);registered.push([target,type,handler]);}
function cleanup(){ticket++;clearTimeout(debounce);clearTimeout(timer);observer?.disconnect();registered.forEach(([target,type,handler])=>target.removeEventListener(type,handler));registered.length=0;runtime.__arshDoctorsPageInitialized=false;if(runtime.__arshPageScriptCleanup===cleanup)delete runtime.__arshPageScriptCleanup;}
runtime.__arshPageScriptCleanup=cleanup;
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const errorText=error=>error?.message||"Could not load doctors. Please try again.";
function showError(error){const p=empty.querySelector("p");if(p)p.textContent=errorText(error);empty.style.display="block";}
function closeFilters(){if(filterColumn){filterColumn.classList.remove("open");toggle?.setAttribute("aria-expanded","false");}}
function updateDoctorOptions(){
  if(!docEl)return;
  const selected=docEl.value,department=deptEl.value;
  const visible=doctors.filter(doctor=>!department||String(doctor.speciality_id)===department);
  docEl.innerHTML='<option value="">Select doctor</option>'+visible.map(doctor=>`<option value="${esc(doctor.name)}">${esc(doctor.name)}</option>`).join("");
  if(visible.some(doctor=>doctor.name===selected))docEl.value=selected;
}
async function loadFilters(){
  try{
    deptEl.querySelectorAll("option:not(:first-child)").forEach(option=>option.remove());
    const response=await api.get("specialities");
    const specialities=orderSpecialities(Array.isArray(response.data)?response.data:[]);
    specialities.forEach(s=>{const option=document.createElement("option");option.value=String(s.id);option.textContent=s.name;option.dataset.slug=s.slug||"";deptEl.appendChild(option);});
    if(initialSpeciality){const option=[...deptEl.options].find(o=>o.value===initialSpeciality||o.dataset.slug===initialSpeciality||o.textContent.toLowerCase()===initialSpeciality.toLowerCase());if(option)deptEl.value=option.value;}
  }catch(error){showError(error);}
  if(!docEl)return;
  try{
    const response=await api.get("doctors",{page:1,per_page:100});
    doctors=orderDoctors(Array.isArray(response.data)?response.data:[]);updateDoctorOptions();
    const wanted=urlParams.get("doctor");
    if(wanted){const doctor=doctors.find(item=>String(item.id)===wanted||item.slug===wanted||item.name.toLowerCase()===wanted.toLowerCase());if(doctor)docEl.value=doctor.name;}
  }catch(error){showError(error);}
}
const card=doctor=>modern?`<div class="col"><article class="dcard in doctor-card">
  <div class="dph"><img class="doctor-photo" src="${esc(doctor.photo_url||"/images/doctor-placeholder.svg")}" alt="${esc(doctor.name)}" loading="lazy">${doctorLabel(doctor)?`<span class="bar">${esc(doctorLabel(doctor))}</span>`:""}</div>
  <div class="dbody"><h3>${esc(doctor.name)}</h3>${doctorLabel(doctor)?`<div class="dsub">${esc(doctorLabel(doctor))}</div>`:""}
    <div class="dq"><b>Qualification:</b> ${esc(doctor.qualification||"Details available at appointment")}</div>
    <div class="dmeta"><span><i class="bi bi-award"></i>${doctor.experience?`${esc(doctor.experience)}+ years experience`:esc(doctor.status||"Appointments available")}</span><span><i class="bi bi-calendar-check"></i>${esc(doctor.status||"Appointments available")}</span></div>
    <div class="dact"><a class="btn btn-arsh" href="/book-appointment?doctor=${encodeURIComponent(doctor.id)}&speciality_id=${encodeURIComponent(doctor.speciality_id)}">Book Appointment</a><a class="btn btn-ghost doctor-profile-link" href="/doctors/${encodeURIComponent(doctor.slug)}">View Profile</a></div>
  </div></article></div>`:`<div class="col"><article class="card-p dr-in doctor-card"><div class="ph"><img class="doctor-photo" src="${esc(doctor.photo_url||"/images/doctor-placeholder.svg")}" alt="${esc(doctor.name)}" loading="lazy"></div>
  <div class="body"><h3>${esc(doctor.name)}</h3>${doctorLabel(doctor)?`<div class="sub">${esc(doctorLabel(doctor))}</div>`:""}<div class="des">${esc(doctor.qualification||"Details available at appointment")}</div>
    <div class="meta"><i class="bi bi-award me-1"></i>${doctor.experience?`${esc(doctor.experience)}+ years experience`:esc(doctor.status||"Appointments available")}</div>
    <div class="dr-actions"><a class="btn btn-arsh" href="/book-appointment?doctor=${encodeURIComponent(doctor.id)}&speciality_id=${encodeURIComponent(doctor.speciality_id)}">Appointment</a><a class="btn btn-ghost doctor-profile-link" href="/doctors/${encodeURIComponent(doctor.slug)}">View Profile</a></div>
  </div></article></div>`;
function updateCount(){countEl.innerHTML=total?`Showing <b>${Math.min((page-1)*pageSize,total)}</b> of <b>${total}</b> doctors`:"";}
async function loadMore(){
  if(loading||done)return;
  loading=true;loader.classList.add("on");const current=ticket;
  try{
    if(matches===null){
      const query=[qEl.value.trim(),docEl?.value].filter(Boolean).join(" "),collection=[],seen=new Set();
      // Sort the whole matching result before taking display pages, so the featured doctor can be on any API page.
      for(let apiPage=1;;apiPage++){
        const response=await api.get("doctors",{q:query,speciality_id:deptEl.value||initialSpeciality,page:apiPage,per_page:50});
        if(current!==ticket)return;
        const batch=Array.isArray(response.data)?response.data:[],before=collection.length;
        batch.forEach(doctor=>{const id=String(doctor.id);if(!seen.has(id)){seen.add(id);collection.push(doctor);}});
        if(collection.length>=Number(response.meta?.total??collection.length)||collection.length===before)break;
      }
      matches=orderDoctors(collection);total=matches.length;
    }
    const items=matches.slice((page-1)*pageSize,page*pageSize);
    grid.insertAdjacentHTML("beforeend",items.map(card).join(""));
    page++;done=items.length===0||((page-1)*pageSize>=total);
    empty.style.display=total===0?"block":"none";if(endNote)endNote.style.display=(done&&total>PER_PAGE)?"block":"none";updateCount();
  }catch(error){if(current===ticket)showError(error);}
  finally{if(current===ticket){loader.classList.remove("on");loading=false;if(!done&&sentinel.getBoundingClientRect().top<innerHeight+300)timer=setTimeout(loadMore,0);}}
}
function reload(){ticket++;page=1;total=0;matches=null;done=false;loading=false;grid.innerHTML="";const p=empty.querySelector("p");if(p&&!p.textContent.includes("Could not load"))p.textContent=modern?"Try a different department, name or problem.":"Try a different name, speciality or symptom.";empty.style.display="none";if(endNote)endNote.style.display="none";countEl.textContent="";loadMore();}
function resetAll(){qEl.value="";deptEl.value="";if(docEl)docEl.value="";if(typeEl)typeEl.value="";if(!modern){const qGroup=$("qGroup");qGroup?.classList.remove("has-text");}updateDoctorOptions();reload();closeFilters();}
let searchDebounce;
listen(qEl,"input",()=>{if(!modern)$("qGroup")?.classList.toggle("has-text",qEl.value.length>0);clearTimeout(searchDebounce);searchDebounce=setTimeout(reload,300);});
listen(deptEl,"change",()=>{if(docEl)docEl.value="";updateDoctorOptions();reload();});
listen(docEl,"change",reload);
listen(typeEl,"change",()=>{if(typeEl.value==="video"){typeEl.value="";return;}reload();});
listen(filterForm,"submit",event=>{event.preventDefault();reload();closeFilters();});
listen($(modern?"freset":"reset"),"click",resetAll);listen(modern?$("reset2"):null,"click",resetAll);
listen($("qClear"),"click",()=>{qEl.value="";$("qGroup")?.classList.remove("has-text");qEl.focus();reload();});
listen(toggle,"click",()=>{const open=filterColumn.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));});
const popular=modern?$("tries"):$("chips");
popular?.querySelectorAll("button").forEach(button=>button.remove());
["Chest pain","Knee pain","Pregnancy","Child fever","Headache","Acidity"].forEach(term=>{const button=document.createElement("button");button.type="button";button.textContent=term;listen(button,"click",()=>{qEl.value=term;reload();closeFilters();});popular?.appendChild(button);});
const menuBtn=$("menuBtn"),setDrawer=open=>{document.body.classList.toggle("drawer-open",open);menuBtn?.setAttribute("aria-expanded",String(open));};
listen(menuBtn,"click",()=>setDrawer(true));listen($("drawerClose"),"click",()=>setDrawer(false));listen($("scrim"),"click",()=>setDrawer(false));
document.querySelectorAll("#drawer a").forEach(anchor=>listen(anchor,"click",()=>setDrawer(false)));
(()=>{const button=$("searchBtn"),modal=$("searchModal"),input=$("searchInput");if(!button||!modal)return;const set=open=>{modal.classList.toggle("open",open);button.setAttribute("aria-expanded",String(open));document.body.style.overflow=open?"hidden":"";if(open)setTimeout(()=>input?.focus(),30);};listen(button,"click",()=>set(true));listen($("searchClose"),"click",()=>set(false));listen(modal,"click",event=>{if(event.target===modal)set(false);});listen(document,"keydown",event=>{if(event.key==="Escape"){set(false);setDrawer(false);}});})();
observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting)loadMore();},{rootMargin:"300px"});observer.observe(sentinel);
reload();
loadFilters().then(()=>{if(docEl&&urlParams.has("doctor"))reload();});
})();
