(function () {
const api=window.ArshApi,$=id=>document.getElementById(id),esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr=value=>value==null?"—":"₹"+Number(value).toLocaleString("en-IN"),pad=value=>String(value).padStart(2,"0");
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
const formatDate=value=>value?new Date(value+"T00:00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"}):"-";
const formatTime=value=>{if(!value)return "-";const [hour,minute]=String(value).split(":").map(Number),date=new Date();date.setHours(hour||0,minute||0,0,0);return date.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});};
const specSel=$("pSpec"),docSel=$("pDoc"),dateInput=$("pDate"),form=$("bookForm");
specSel.required=false;docSel.required=false;$("pGender").required=false;
const doctorLabel=document.querySelector('label[for="pDoc"]');if(doctorLabel)doctorLabel.innerHTML=window.ArshI18n.html('Doctor / <span lang="hi">डॉक्टर</span>');
let specialities=[],doctors=[],slots=[],hospitalConfig={payment_method:"pay_at_hospital",max_advance_days:90},selectedSlot="",currentBooking=null,availabilityTicket=0,doctorTicket=0;
let submissionKey="",submissionPayload="";
function appointmentSubmissionKey(request){
  const payload=JSON.stringify(request);
  if(!submissionKey||payload!==submissionPayload){
    submissionKey=window.crypto.randomUUID ? window.crypto.randomUUID() : Array.from(window.crypto.getRandomValues(new Uint8Array(24)),byte=>byte.toString(16).padStart(2,"0")).join("");
    submissionPayload=payload;
  }
  return submissionKey;
}

// The CI4 booking contract accepts a visit type and payment_method=pay_at_hospital.
const paymentCard=form.querySelector('input[name="payType"]')?.closest(".fcard");
if(paymentCard){
  paymentCard.querySelector(".fhead h2").textContent=window.ArshI18n.t("Consultation option / परामर्श का विकल्प");
  paymentCard.querySelector(".fhead small").textContent=window.ArshI18n.t("Consultation charges are paid at the hospital. / परामर्श शुल्क अस्पताल में जमा करें।");
  const row=paymentCard.querySelector(".row");
  row.innerHTML=window.ArshI18n.html('<fieldset class="col-12 consultation-options"><legend class="form-label">Visit type / परामर्श का प्रकार</legend><div class="consultation-grid" id="consultationChoices"></div></fieldset><div class="col-12"><div class="consultation-payment-note"><i class="bi bi-hospital" aria-hidden="true"></i><div><b>Pay at hospital / अस्पताल में भुगतान</b><span>Pay the consultation fee at reception. / परामर्श शुल्क रिसेप्शन पर जमा करें।</span></div><strong id="amtFull">—</strong></div></div>');
  renderConsultationOptions();
  $("consultationChoices").addEventListener("change",updateSummary);
}
const summaryCard=$("payBtn").closest(".sum-card");
summaryCard.querySelector(".test-note")?.remove();
summaryCard.querySelector(".sum-total span").textContent=window.ArshI18n.t("Payment method / भुगतान का तरीका");
$("sPay").textContent=window.ArshI18n.t("Pay at hospital / अस्पताल में भुगतान");$("sBal").textContent=window.ArshI18n.t("");
$("payBtn").innerHTML=window.ArshI18n.html('<i class="bi bi-calendar2-check me-2"></i>Book Appointment / अपॉइंटमेंट बुक करें');
summaryCard.querySelector(".secure").innerHTML=window.ArshI18n.html('<i class="bi bi-shield-check"></i>Appointment details are sent securely / आपकी जानकारी सुरक्षित भेजी जाती है');
document.querySelector(".page-hero p").textContent=window.ArshI18n.t("Choose a speciality or doctor. Selecting a time slot is optional. Our team will help confirm your appointment.");
const processingModal=$("payModal");if(processingModal){processingModal.querySelector("h2").textContent=window.ArshI18n.t("Submitting appointment / अनुरोध भेजा जा रहा है");processingModal.querySelector("p").textContent=window.ArshI18n.t("Please wait while we save your request. / कृपया थोड़ी देर प्रतीक्षा करें।");}
renderSlots();

function selectedDoctor(){return doctors.find(doctor=>String(doctor.id)===docSel.value);}
function selectedConsultationType(){return $("consultationChoices")?.querySelector('input:checked')?.value||"normal";}
function appointmentApiType(){const key=selectedConsultationType().trim().toLowerCase();return {normal:"Normal",premium:"Premium",vip:"VIP",emergency:"Emergency"}[key]||key;}
function consultationFee(doctor,type){const fee=doctor?.fees?.[type];return fee!=null&&String(fee).trim()!==""&&Number.isFinite(Number(fee))&&Number(fee)>=0?Number(fee):null;}
function selectedFee(){return consultationFee(selectedDoctor(),selectedConsultationType());}
function renderConsultationOptions(reset=false){
  const box=$("consultationChoices");if(!box)return;
  const doctor=selectedDoctor(),preferred=reset?"normal":selectedConsultationType();
  const fees=doctor?.fees||{},keys=Object.keys(fees).filter(key=>consultationFee(doctor,key)!==null);
  const order=["normal","premium","vip","emergency"];
  const options=keys.length?[...order.filter(key=>keys.includes(key)),...keys.filter(key=>!order.includes(key))]:["normal"];
  const selected=options.includes(preferred)?preferred:options[0];
  const labels={normal:["Normal","सामान्य"],premium:["Premium","प्रीमियम"],vip:["VIP","वीआईपी"],emergency:["Emergency","आपातकालीन"]};
  box.innerHTML=window.ArshI18n.html(options.map((key,index)=>{
    const [english,hindi]=labels[key]||[key.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase()),""];
    const fee=consultationFee(doctor,key),id=`consultation-type-${index}`;
    const price=fee!==null?inr(fee):doctor?"Fee confirmed at hospital / शुल्क अस्पताल में बताया जाएगा":"Choose a doctor to view fees / शुल्क देखने के लिए डॉक्टर चुनें";
    return `<label class="consultation-choice" for="${id}"><input id="${id}" type="radio" name="consultationType" value="${esc(key)}" ${key===selected?"checked":""} ${doctor?"required":"disabled"}><span class="consultation-box"><span class="consultation-choice-top"><span><b>${esc(english)}</b></span><span class="consultation-radio" aria-hidden="true"></span></span><span class="consultation-price${fee===null?" consultation-price-hint":""}">${esc(price)}</span></span></label>`;
  }).join(""));
}
function slotValue(){return selectedSlot;}
function updateSummary(){
  const doctor=selectedDoctor(),slot=slotValue();
  $("sName").textContent=window.ArshI18n.t($("pName").value.trim()||"-");
  $("sSpec").textContent=window.ArshI18n.t(specialities.find(s=>String(s.id)===specSel.value)?.name||"-");
  $("sDoc").textContent=window.ArshI18n.t(doctor?.name||"-");$("sDate").textContent=window.ArshI18n.t(formatDate(dateInput.value));$("sTime").textContent=window.ArshI18n.t(slot?formatTime(slot):"-");
  $("sFee").textContent=window.ArshI18n.t(inr(selectedFee()));$("sPay").textContent=window.ArshI18n.t("Pay at hospital / अस्पताल में भुगतान");$("amtFull").textContent=window.ArshI18n.t(inr(selectedFee()));
}
function renderSlots(){
  const box=$("slotBox"),ticket=++availabilityTicket;selectedSlot="";updateSummary();
  if(!dateInput.value){box.innerHTML=window.ArshI18n.html('<div class="slot-hint"><i class="bi bi-info-circle me-1"></i>Select a doctor and date to see live availability. / उपलब्ध समय देखने के लिए डॉक्टर और तारीख चुनें।</div>');return;}
  if(!docSel.value){box.innerHTML=window.ArshI18n.html('<div class="slot-hint"><i class="bi bi-info-circle me-1"></i>Select a doctor first to see available times. / पहले डॉक्टर चुनें।</div>');return;}
  box.innerHTML=window.ArshI18n.html('<div class="slot-hint"><span class="spinner-border spinner-border-sm me-2"></span>Checking available times… / उपलब्ध समय देखा जा रहा है…</div>');
  api.get("appointments/availability",{doctor_id:docSel.value,date:dateInput.value}).then(response=>{
    if(ticket!==availabilityTicket)return;
    slots=Array.isArray(response.data?.slots)?response.data.slots:[];
    if(!slots.length){box.innerHTML=window.ArshI18n.html('<div class="slot-hint">No time slots are listed. You can request an appointment without selecting a time slot.</div>');return;}
    box.innerHTML=window.ArshI18n.html(`<div class="slot-group"><h3><i class="bi bi-clock"></i>Available times / उपलब्ध समय</h3><div class="slots">${slots.map((slot,index)=>{const value=slot.start||slot.time||"",disabled=Number(slot.remaining??1)<=0,id=`slot-${index}-${value.replace(/\W/g,"")}`;return `<input type="radio" class="btn-check" name="slot" id="${id}" value="${esc(value)}" ${disabled?"disabled":""} autocomplete="off"><label class="btn" for="${id}">${esc(formatTime(value))}</label>`;}).join("")}</div></div>`);
    box.querySelectorAll('input[name="slot"]').forEach(radio=>radio.addEventListener("change",()=>{selectedSlot=radio.value;$("slotErr").style.display="none";updateSummary();}));
  }).catch(error=>{if(ticket!==availabilityTicket||error?.name==="AbortError")return;box.innerHTML=window.ArshI18n.html(`<div class="slot-hint text-danger">${esc(error.message||"Could not load availability. Try again. / समय नहीं दिख पा रहा है। दोबारा कोशिश करें।")}</div>`);});
}
async function loadDoctors(selectedId=""){
  const ticket=++doctorTicket,filters=specSel.value?{speciality_id:specSel.value}:{};
  docSel.disabled=true;docSel.innerHTML=window.ArshI18n.html('<option value="">Loading doctors… / डॉक्टर लोड हो रहे हैं…</option>');doctors=[];
  const response=await api.get("doctors",{...filters,per_page:12,page:1});
  if(ticket!==doctorTicket)return;
  doctors=Array.isArray(response.data)?response.data:[];
  const pageSize=Number(response.meta?.per_page)||12,total=Number(response.meta?.total)||doctors.length;
  for(let nextPage=2;doctors.length<total;nextPage++){
    const next=await api.get("doctors",{...filters,per_page:pageSize,page:nextPage});
    if(ticket!==doctorTicket)return;
    const items=Array.isArray(next.data)?next.data:[];if(!items.length)break;doctors.push(...items);
  }
  docSel.innerHTML=window.ArshI18n.html('<option value="">Select a doctor / डॉक्टर चुनें</option>'+doctors.map(doctor=>`<option value="${esc(doctor.id)}">${esc(doctor.name)}${doctor.status?` — ${esc(doctor.status)}`:""}</option>`).join(""));
  if(selectedId&&doctors.some(doctor=>String(doctor.id)===selectedId))docSel.value=selectedId;
  docSel.disabled=false;
  renderConsultationOptions(true);
  updateSummary();
}

specSel.addEventListener("change",async()=>{docSel.value="";dateInput.value="";renderConsultationOptions(true);renderSlots();try{await loadDoctors();}catch(error){if(error?.name==="AbortError")return;docSel.innerHTML=window.ArshI18n.html('<option value="">Doctors could not be loaded / डॉक्टर की जानकारी नहीं मिल पाई</option>');docSel.disabled=true;}});
docSel.addEventListener("change",()=>{renderConsultationOptions(true);renderSlots();updateSummary();});
dateInput.addEventListener("change",renderSlots);
["pName","pMobile","pAge","pGender"].forEach(id=>$(id).addEventListener("input",updateSummary));
$("pMobile").addEventListener("input",event=>{event.target.value=event.target.value.replace(/\D/g,"").slice(0,10);});
dateInput.min=today();

function messageBox(text,isError){let box=$("bookingMessage");if(!box){box=document.createElement("div");box.id="bookingMessage";box.setAttribute("role","status");form.prepend(box);}box.className=`alert ${isError?"alert-danger":"alert-success"} mb-3`;box.textContent=window.ArshI18n.t(text);box.scrollIntoView({behavior:"smooth",block:"center"});}
function showThanks(response,request){
  const data=response.data||response,bookingId=data.booking_id||data.bookingId||data.appointment_id||data.id||"Request received",token=data.token_number??data.token??data.token_no;
  const doctorId=data.doctor_id||request.doctor_id,start=data.start||request.start;
  const confirmed=String(data.status||"").toLowerCase()==="confirmed"&&Boolean(doctorId&&start);
  const doctor=doctors.find(d=>String(d.id)===String(doctorId));
  const t=window.ArshI18n.t,set=(id,value)=>{$(id).textContent=String(value??"—");};
  currentBooking={...request,...data,booking_id:bookingId,token_number:token};
  $("thanksView").querySelector('.ty-head h2').textContent=t(confirmed?"Appointment confirmed":"Appointment request received");
  set("tyToken",token==null||token===""?t("To be assigned"):token);
  set("tyStatus",t(confirmed?"Confirmed appointment":"Pending confirmation"));
  set("tyMsg",`${t("Appointment reference")}: ${bookingId}. ${t(confirmed?"Your doctor and time slot are confirmed.":"Our team will contact you to confirm the doctor and time.")}`);
  set("tyDoctor",data.doctor_name||doctor?.name||t("To be assigned"));
  set("tyDate",formatDate(data.date||request.date));
  set("tyTime",start?formatTime(start):t("To be assigned"));
  set("tyPatientName",data.name||request.name);
  const phone=String(data.phone||request.phone||"");set("tyMobile",phone.startsWith("+")?phone:`+91 ${phone}`);
  const gender=data.gender??request.gender,age=data.age??request.age;
  set("tyGenderAge",[gender?t(gender):"",age!=null?`${age} ${t("years")}`:""].filter(Boolean).join(", ")||"—");
  set("tySpeciality",data.speciality_name||specialities.find(s=>String(s.id)===String(data.speciality_id||request.speciality_id))?.name||"—");
  set("tyVisitType",t(data.type||request.type));
  const fee=data.consultation_fee??selectedFee();
  set("tyFee",fee!=null&&fee!==""&&Number.isFinite(Number(fee))&&Number(fee)>=0?`${inr(fee)} (${t("Pay at hospital")})`:t("Fee confirmed at hospital"));
  $("tyEmergency").hidden=String(data.type||request.type).toLowerCase()!=="emergency";
  const steps=confirmed?["Please reach the hospital 15 minutes before your confirmed slot.","Carry previous reports and prescriptions, if any.","You visit the hospital and pay at the counter."]:["Our team calls you on your mobile number.","We confirm your doctor and time.","You visit the hospital and pay at the counter."];
  $("tyNextSteps").innerHTML=steps.map(step=>`<li>${esc(t(step))}</li>`).join("");
  document.querySelector(".page-hero")?.classList.add("d-none");
  $("thanksView").classList.remove("d-none");$("bookView").classList.add("d-none");window.scrollTo({top:0,behavior:"smooth"});
}
form.addEventListener("submit",async event=>{
  event.preventDefault();
  if($("payBtn").disabled)return;
  $("slotErr").style.display="none";
  form.classList.add("was-validated");
  if(!form.checkValidity()){const invalid=form.querySelector(":invalid");invalid?.scrollIntoView({behavior:"smooth",block:"center"});invalid?.focus?.({preventScroll:true});return;}
  const doctor=selectedDoctor();if(!doctor&&!specSel.value){messageBox("Choose a speciality or a doctor to continue.",true);specSel.focus();return;}
  const email=$("pEmail").value.trim();
  const request={...(doctor?{doctor_id:Number(doctor.id)}:{}),...(specSel.value?{speciality_id:Number(specSel.value)}:{}),date:dateInput.value,...(selectedSlot?{start:selectedSlot}:{}),name:$("pName").value.trim(),...(email?{email}:{}),phone:$("pMobile").value.trim(),age:Number($("pAge").value),...($("pGender").value?{gender:$("pGender").value}:{}),type:appointmentApiType(),consent:$("consent").checked?1:0,payment_method:hospitalConfig.payment_method||"pay_at_hospital"};
  const button=$("payBtn"),old=button.innerHTML;button.disabled=true;button.innerHTML=window.ArshI18n.html('<span class="spinner-border spinner-border-sm me-2"></span>Sending appointment… / अनुरोध भेजा जा रहा है…');$("bookingMessage")?.remove();
  try{const response=await api.post("appointments",request,{idempotencyKey:appointmentSubmissionKey(request)});showThanks(response,request);}
  catch(error){if(error?.name==="AbortError")return;messageBox(error.message||"Appointment could not be saved. Please try again or call the hospital. / अनुरोध नहीं भेजा जा सका। दोबारा कोशिश करें या अस्पताल से संपर्क करें।",true);}
  finally{button.disabled=false;button.innerHTML=window.ArshI18n.html(old);}
});
$("newBooking").addEventListener("click",()=>{document.querySelector(".page-hero")?.classList.remove("d-none");currentBooking=null;submissionKey="";submissionPayload="";form.reset();form.classList.remove("was-validated");$("bookingMessage")?.remove();specSel.value="";loadDoctors().catch(()=>{docSel.disabled=true;});dateInput.min=today();dateInput.value="";renderConsultationOptions(true);renderSlots();updateSummary();$("thanksView").classList.add("d-none");$("bookView").classList.remove("d-none");window.scrollTo({top:0,behavior:"smooth"});});

async function init(){
  try{
    const [specResponse,homeResponse]=await Promise.all([api.get("specialities"),api.get("home")]);
    specialities=Array.isArray(specResponse.data)?specResponse.data:[];hospitalConfig=homeResponse.data?.booking||hospitalConfig;
    const query=new URLSearchParams(location.search),requestedSpec=query.get("speciality_id");
    specSel.innerHTML=window.ArshI18n.html('<option value="">Select speciality / विभाग चुनें</option>'+specialities.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join(""));
    if(requestedSpec&&specialities.some(s=>String(s.id)===requestedSpec))specSel.value=requestedSpec;
    await loadDoctors(query.get("doctor")||"");
    const maxDate=new Date();maxDate.setDate(maxDate.getDate()+Number(hospitalConfig.max_advance_days||90));dateInput.max=`${maxDate.getFullYear()}-${pad(maxDate.getMonth()+1)}-${pad(maxDate.getDate())}`;
  }catch(error){if(error?.name==="AbortError")return;messageBox(error.message||"Appointment information could not be loaded. / अपॉइंटमेंट की जानकारी नहीं मिल पाई।",true);}
  updateSummary();renderSlots();
}
init();

const menuBtn=$("menuBtn"),setDrawer=open=>{document.body.classList.toggle("drawer-open",open);menuBtn.setAttribute("aria-expanded",String(open));};
menuBtn.addEventListener("click",()=>setDrawer(true));$("drawerClose").addEventListener("click",()=>setDrawer(false));$("scrim").addEventListener("click",()=>setDrawer(false));document.querySelectorAll("#drawer a").forEach(anchor=>anchor.addEventListener("click",()=>setDrawer(false)));
(()=>{const button=$("searchBtn"),modal=$("searchModal"),input=$("searchInput");const set=open=>{modal.classList.toggle("open",open);button.setAttribute("aria-expanded",String(open));document.body.style.overflow=open?"hidden":"";if(open)setTimeout(()=>input.focus(),30);};button.addEventListener("click",()=>set(true));$("searchClose").addEventListener("click",()=>set(false));modal.addEventListener("click",event=>{if(event.target===modal)set(false);});window.__arshRegisterEvent(document,"keydown",event=>{if(event.key==="Escape"){set(false);setDrawer(false);}});})();
})();
