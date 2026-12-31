;(async function () {
const pageRoot=document.querySelector('.source-page-home');
if(!pageRoot)return;
const {doctorLabel}=await import('/page-scripts/doctor-label.js');
const {doctorSurgeriesBadge}=await import('/page-scripts/doctor-surgeries.js');
if(!pageRoot.isConnected)return;
/* Hospital home feed and doctor finder */
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const api=window.ArshApi,speciality=document.getElementById("speciality"),doctor=document.getElementById("doctor"),doctorSearch=document.getElementById("doctorSearch");
const specialityName=s=>s.title||s.name||s.slug;
function specialityIcon(s){
  const url=String(s.header_icon_url||"").trim();
  if(url)return `<img class="api-icon-image" src="${esc(url)}" alt="" width="32" height="32" loading="lazy">`;
  const selected=[s.header_icon_class,s.header_icon].find(value=>String(value||"").trim());
  const name=String(selected||"bi-heart-pulse").trim().replace(/^bi\s+/,"");
  return `<i class="bi ${esc(name.startsWith("bi-")?name:`bi-${name}`)} api-icon-glyph" aria-hidden="true"></i>`;
}
let homeData={specialities:[],doctors:[],blogs:[]};
try{const initial=document.getElementById("arshInitialApiData");if(initial?.textContent)homeData=JSON.parse(initial.textContent);}catch(_){homeData={specialities:[],doctors:[],blogs:[]};}
function renderDoctorOptions(){
  const filtered=homeData.doctors.filter(d=>!speciality.value||String(d.speciality_id)===speciality.value);
  doctor.innerHTML='<option value="">Select doctor</option>'+filtered.map(d=>`<option value="${esc(d.id)}" data-slug="${esc(d.slug)}">${esc(d.name)}</option>`).join("");
}
function renderHomeFeed(){
  const specSnap=document.querySelector("#specialities .snap");
  const featuredSpecialities=homeData.specialities.slice(0,8);
  if(specSnap&&specSnap.dataset.apiRendered!=="true"&&featuredSpecialities.length)specSnap.innerHTML=featuredSpecialities.map(s=>{const name=specialityName(s);return `<div class="col"><div class="spec"><a class="spec-hitarea" href="/specialities/${encodeURIComponent(s.slug)}" aria-label="View ${esc(name)}"></a><div class="spec-icon">${specialityIcon(s)}</div><div class="spec-name">${esc(name)}</div></div></div>`;}).join("");
  const doctorSnap=document.querySelector("#doctors .snap");
  if(doctorSnap&&doctorSnap.dataset.apiRendered!=="true"&&homeData.doctors.length)doctorSnap.innerHTML=homeData.doctors.slice(0,8).map(d=>`<div class="col-6 col-lg-3"><article class="card-p doctor-card"><div class="ph"><img class="doctor-photo" src="${esc(d.photo_url||"/images/doctor-placeholder.svg")}" alt="${esc(d.name)}" loading="lazy"></div><div class="body"><h3>${esc(d.name)}</h3>${doctorLabel(d)?`<div class="sub">${esc(doctorLabel(d))}</div>`:""}<div class="meta"><i class="bi bi-award me-1"></i>${d.experience?`${esc(d.experience)}+ years experience`:esc(d.qualification||"Available for appointments")}</div>${doctorSurgeriesBadge(d)}<a class="link-sm doctor-profile-link" href="/doctors/${encodeURIComponent(d.slug)}">View profile <i class="bi bi-arrow-right"></i></a></div></article></div>`).join("");
}
speciality.addEventListener("change",renderDoctorOptions);
document.getElementById("doctorForm").addEventListener("submit",event=>{
  event.preventDefault();
  const selectedDoctor=doctor.selectedOptions[0],params=new URLSearchParams();
  if(selectedDoctor?.value){const record=homeData.doctors.find(entry=>String(entry.id)===selectedDoctor.value);if(record?.slug){location.assign(`/doctors/${encodeURIComponent(record.slug)}`);return;}}
  if(speciality.value)params.set("speciality_id",speciality.value);
  if(doctorSearch.value.trim())params.set("q",doctorSearch.value.trim());
  location.assign(`/doctors${params.size?`?${params}`:""}`);
});
if(Array.isArray(homeData.specialities)&&homeData.specialities.length){
  if(speciality.dataset.apiRendered!=="true")speciality.innerHTML='<option value="">Select speciality</option>'+homeData.specialities.map(s=>`<option value="${esc(s.id)}">${esc(specialityName(s))}</option>`).join("");
  renderDoctorOptions();renderHomeFeed();
}else Promise.allSettled([api.get("home"),api.get("specialities")]).then(([homeResult,specialitiesResult])=>{
  if(homeResult.status==="fulfilled")homeData={...homeData,...homeResult.value.data};
  if(specialitiesResult.status==="fulfilled"&&Array.isArray(specialitiesResult.value.data))homeData.specialities=specialitiesResult.value.data;
  homeData.specialities=Array.isArray(homeData.specialities)?homeData.specialities:[];
  homeData.doctors=Array.isArray(homeData.doctors)?homeData.doctors:[];
  speciality.innerHTML='<option value="">Select speciality</option>'+homeData.specialities.map(s=>`<option value="${esc(s.id)}">${esc(specialityName(s))}</option>`).join("");
  renderDoctorOptions();renderHomeFeed();
}).catch(()=>{ /* Keep the page usable if the hospital API is temporarily down. */ });

/* Mobile drawer */
const menuBtn=document.getElementById("menuBtn");
const setDrawer=o=>{document.body.classList.toggle("drawer-open",o);menuBtn.setAttribute("aria-expanded",o)};
menuBtn.addEventListener("click",()=>setDrawer(true));
document.getElementById("drawerClose").addEventListener("click",()=>setDrawer(false));
document.getElementById("scrim").addEventListener("click",()=>setDrawer(false));
document.querySelectorAll("#drawer a").forEach(a=>a.addEventListener("click",()=>setDrawer(false)));
window.__arshRegisterEvent(document, "keydown",e=>{if(e.key==="Escape")setDrawer(false)});

/* Search modal */
(()=>{
  const b=document.getElementById("searchBtn"),m=document.getElementById("searchModal"),i=document.getElementById("searchInput");
  const set=o=>{m.classList.toggle("open",o);b.setAttribute("aria-expanded",o);document.body.style.overflow=o?"hidden":"";if(o)setTimeout(()=>i.focus(),30);};
  b.addEventListener("click",()=>set(true));
  document.getElementById("searchClose").addEventListener("click",()=>set(false));
  m.addEventListener("click",e=>{if(e.target===m)set(false)});
  window.__arshRegisterEvent(document, "keydown",e=>{if(e.key==="Escape")set(false)});
  m.querySelectorAll(".sm-chips button").forEach(c=>c.addEventListener("click",()=>{i.value=c.textContent;i.focus();}));
})();

/* Hero slider */
(()=>{
  const hero=document.getElementById("heroSlider"),dotsBox=document.getElementById("hDots");
  if(!hero||!dotsBox)return;
  const slides=[...hero.querySelectorAll(".slide")];
  let i=0,timer,animations=[],navigation=0,disposed=false;
  if(!slides.length)return;
  dotsBox.replaceChildren();
  const dots=slides.map((_,n)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Go to slide "+(n+1));b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{go(n);restart();});dotsBox.appendChild(b);return b;});
  function warmNext(){
    if(slides.length<2)return;
    const image=slides[(i+1)%slides.length].querySelector("img");
    if(image){image.fetchPriority="low";image.loading="eager";}
  }
  async function go(n){
    const next=(n+slides.length)%slides.length,direction=n<i?-1:1,ticket=++navigation;
    const image=slides[next].querySelector("img");
    if(next!==i&&image){
      image.loading="eager";
      try{await image.decode();}catch{if(!image.complete||!image.naturalWidth)return;}
      if(disposed||ticket!==navigation)return;
    }
    const previous=i;
    dots.forEach((d,k)=>{d.classList.toggle("on",k===next);d.setAttribute("aria-pressed",String(k===next));});
    if(next===i){slides.forEach((s,k)=>{s.classList.toggle("active",k===i);s.setAttribute("aria-hidden",String(k!==i));});warmNext();return;}
    animations.forEach(animation=>animation.cancel());animations=[];
    slides.forEach(s=>s.classList.remove("is-leaving","is-animating"));
    i=next;
    slides.forEach((s,k)=>{s.classList.toggle("active",k===i);s.setAttribute("aria-hidden",String(k!==i));});
    warmNext();
    if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
    const outgoing=slides[previous],incoming=slides[i],options={duration:700,easing:"cubic-bezier(.22,.61,.36,1)"};
    outgoing.classList.add("is-leaving","is-animating");incoming.classList.add("is-animating");
    const leave=outgoing.animate([{transform:"translateX(0)",opacity:1},{transform:`translateX(${-direction*100}%)`,opacity:.65}],options);
    const enter=incoming.animate([{transform:`translateX(${direction*100}%)`,opacity:.8},{transform:"translateX(0)",opacity:1}],options);
    animations=[leave,enter];
    leave.onfinish=()=>outgoing.classList.remove("is-leaving","is-animating");
    enter.onfinish=()=>incoming.classList.remove("is-animating");
  }
  function restart(){clearInterval(timer);if(slides.length>1&&!matchMedia("(prefers-reduced-motion:reduce)").matches)timer=setInterval(()=>go(i+1),3000);}
  document.getElementById("hPrev").addEventListener("click",()=>{go(i-1);restart();});
  document.getElementById("hNext").addEventListener("click",()=>{go(i+1);restart();});
  hero.addEventListener("mouseenter",()=>clearInterval(timer));hero.addEventListener("mouseleave",restart);
  hero.addEventListener("focusin",()=>clearInterval(timer));hero.addEventListener("focusout",event=>{if(!hero.contains(event.relatedTarget))restart();});
  const previousCleanup=window.__arshPageScriptCleanup;
  window.__arshPageScriptCleanup=()=>{disposed=true;navigation++;clearInterval(timer);animations.forEach(animation=>animation.cancel());previousCleanup?.();};
  go(0);restart();
})();

/* Mobile carousels (arrows) */
document.querySelectorAll(".cx").forEach(cx=>{
  const t=cx.querySelector(".snap"),p=cx.querySelector(".prev"),n=cx.querySelector(".next");
  const upd=()=>{p.disabled=t.scrollLeft<=2;n.disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-2;};
  p.addEventListener("click",()=>t.scrollBy({left:-t.clientWidth,behavior:"smooth"}));
  n.addEventListener("click",()=>t.scrollBy({left:t.clientWidth,behavior:"smooth"}));
  t.addEventListener("scroll",upd,{passive:true});window.__arshRegisterEvent(window, "resize",upd);upd();
});
})();
