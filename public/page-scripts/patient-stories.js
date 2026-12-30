(function () {
  const runPage = function () {
    ;(function () {
    let apiStories=[];
    try{const initial=document.getElementById("arshInitialApiData");if(initial?.textContent)apiStories=(JSON.parse(initial.textContent).stories||[]).filter(s=>s.is_published!==false&&s.is_published!==0&&s.is_published!=="0");}catch(_){apiStories=[];}
    const getYoutubeId=url=>{const m=String(url||"").match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);return m?m[1]:"";};
    const formatDuration=value=>{if(!value)return"";if(typeof value==="string"&&value.includes(":"))return value;const n=Number(value);if(!Number.isFinite(n)||n<=0)return"";return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(Math.floor(n%60)).padStart(2,"0")}`;};
    const STORIES=apiStories.map(s=>{
      const department=s.department||{};
      const videoUrl=s.video_url||s.video||s.url||"";
      return {
        id:s.id,title:s.title||"Patient story",who:s.patient_name||s.patient||`${department.name||s.department_name||"ARSH"} patient`,
        categoryValue:s.category_value||department.id||s.department_id||s.category||department.name||s.department_name||"Patient story",cat:department.name||s.department_name||s.category||"Patient story",dur:formatDuration(s.duration||s.video_duration),
        yt:(s.youtube_id||(s.video_source==="youtube"?s.video_id:""))||getYoutubeId(s.youtube_url||videoUrl),
        video_url:videoUrl,video_mime:s.video_mime||"video/mp4",
        thumbnail_url:s.thumbnail_url||s.poster_url||s.image_url||s.thumbnail||""
      };
    });
    
    const BATCH=8; /* 2 rows of 4 per load */
    const grid=document.getElementById("grid"),sentinel=document.getElementById("sentinel"),endNote=document.getElementById("endNote"),countLabel=document.getElementById("countLabel");
    let list=STORIES,shown=0,loading=false,filter="All",activeVideo=null;
    
    document.getElementById("totalCount").textContent=window.ArshI18n.t(STORIES.length);
    document.getElementById("specialityCount").textContent=window.ArshI18n.t(new Set(STORIES.map(s=>s.cat)).size);
    
    /* Filters */
    const categoryLabels=new Map(STORIES.map(s=>[String(s.categoryValue),s.cat]));
    const cats=["All",...categoryLabels.keys()];
    const fBox=document.getElementById("filters");
    cats.forEach(c=>{const b=document.createElement("button");b.type="button";b.textContent=window.ArshI18n.t(categoryLabels.get(c)||c);b.className=c==="All"?"on":"";b.addEventListener("click",()=>{
      fBox.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
      filter=c;list=c==="All"?STORIES:STORIES.filter(s=>String(s.categoryValue)===c);
      stopVideo();
      grid.innerHTML=window.ArshI18n.html("");shown=0;endNote.classList.add("d-none");loadMore();
    });fBox.appendChild(b);});
    
    const thumbOf=s=>s.thumbnail_url||(s.yt?`https://img.youtube.com/vi/${s.yt}/hqdefault.jpg`:`/images/blog-placeholder.svg`);
    const esc=t=>String(t??"").replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));

    const thumbObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const img=entry.target;thumbObserver.unobserve(img);
      const story=STORIES.find(item=>String(item.id)===img.dataset.storyId);
      if(!story?.video_url||story.thumbnail_url||story.yt)return;
      const video=document.createElement("video");video.crossOrigin="anonymous";video.preload="auto";video.muted=true;video.playsInline=true;video.src=story.video_url;
      let done=false;
      const release=()=>{if(done)return;done=true;video.removeAttribute("src");video.load();};
      video.addEventListener("loadeddata",()=>{
        if(video.videoWidth&&video.videoHeight){
          const canvas=document.createElement("canvas"),ratio=Math.min(700/video.videoWidth,900/video.videoHeight,1);
          canvas.width=Math.round(video.videoWidth*ratio);canvas.height=Math.round(video.videoHeight*ratio);
          try{const context=canvas.getContext("2d");context?.drawImage(video,0,0,canvas.width,canvas.height);img.src=canvas.toDataURL("image/jpeg",.84);}catch(_){/* Keep the placeholder if this API origin disallows canvas capture. */}
        }
        release();
      },{once:true});
      video.addEventListener("error",release,{once:true});
      video.load();
      setTimeout(release,12000);
    }),{rootMargin:"300px 0px"});
    
    function card(s){
      const col=document.createElement("div");col.className="col-12 col-sm-6 col-lg-3 v-item";
      col.innerHTML=window.ArshI18n.html(`<article class="v-card">
        <div class="v-thumb"><button class="v-start" type="button" aria-label="Play: ${esc(s.title)}"${!s.video_url&&!s.yt?" disabled":""}><img src="${esc(thumbOf(s))}" data-story-id="${esc(String(s.id))}" alt="${esc(s.title)}" loading="lazy"><span class="v-tag">${esc(s.cat)}</span>${s.dur?'<span class="v-dur">'+esc(s.dur)+'</span>':""}<span class="v-play"><i class="bi bi-play-fill"></i></span></button></div>
        <div class="v-body"><h3>${esc(s.title)}</h3><p>${esc(s.who)}</p></div></article>`);
      const img=col.querySelector("img[data-story-id]");if(img&&s.video_url&&!s.thumbnail_url&&!s.yt)thumbObserver.observe(img);
      col.querySelector("button").addEventListener("click",()=>openVideo(s,col.querySelector(".v-thumb")));
      return col;
    }
    function updateCount(){countLabel.textContent=window.ArshI18n.t(`Showing ${Math.min(shown,list.length)} of ${list.length} stories`);}
    
    /* Render each batch immediately; the cards already use lazy-loaded thumbnails. */
    function loadMore(){
      if(loading||shown>=list.length)return;
      loading=true;
      const next=list.slice(shown,shown+BATCH);
      const f=document.createDocumentFragment();next.forEach(s=>f.appendChild(card(s)));grid.appendChild(f);
      shown+=next.length;loading=false;updateCount();
      if(shown>=list.length){endNote.classList.remove("d-none");io.disconnect();}
      else{io.disconnect();io.observe(sentinel);} /* re-check if sentinel is still visible */
    }
    
    /* Infinite scroll */
    const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))loadMore();},{rootMargin:"300px 0px"});
    io.observe(sentinel);
    if(!STORIES.length){grid.innerHTML=window.ArshI18n.html('<div class="col-12"><div class="v-body"><p>No patient stories available yet.</p></div></div>');countLabel.textContent=window.ArshI18n.t("No patient stories available");endNote.classList.add("d-none");}
    loadMore();
    
    /* Play inside the portrait card; stop the previous card before starting another. */
    function stopVideo(){
      if(!activeVideo)return;
      const {player,thumb}=activeVideo;
      if(player.tagName==="VIDEO"){player.pause();player.removeAttribute("src");player.load();}
      else player.src="about:blank";
      player.remove();thumb.classList.remove("is-playing");activeVideo=null;
    }
    function openVideo(s,thumb){
      if(!thumb||(!s.yt&&!s.video_url))return;
      stopVideo();
      const player=document.createElement(s.yt?"iframe":"video");player.className="v-inline-player";
      if(s.yt){
        player.title=s.title;player.allow="autoplay; encrypted-media; picture-in-picture";player.allowFullscreen=true;
        player.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(s.yt)}?autoplay=1&rel=0&playsinline=1`;
      }else{
        player.controls=true;player.playsInline=true;player.preload="metadata";player.setAttribute("aria-label",s.title);
        if(s.thumbnail_url)player.poster=s.thumbnail_url;
        player.src=s.video_url;
      }
      thumb.appendChild(player);thumb.classList.add("is-playing");activeVideo={player,thumb};
      if(!s.yt)void player.play().catch(()=>{});
      player.focus({preventScroll:true});
    }
    const previousCleanup=window.__arshPageScriptCleanup;
    window.__arshPageScriptCleanup=()=>{stopVideo();io.disconnect();thumbObserver.disconnect();previousCleanup?.();};
    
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
    })();
  };
  runPage();
})();
