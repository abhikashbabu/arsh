import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {localizedApiUrl,publicGet,setApiLanguage} from '../public/page-scripts/localized-api.js';
import {normalizeDoctorDirectory,loadDoctorDirectory,readDoctorDirectoryCache,storeDoctorDirectoryCache,filterDirectoryDoctors} from '../public/page-scripts/doctor-directory.js';

const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');
function modules(language='en'){
  const cache=new Map();
  function load(name,from=path.resolve('entry.ts')){
    if(name==='next/headers')return {cookies:async()=>({get:()=>({value:language})})};
    if(!name.startsWith('@/')&&!name.startsWith('.'))return require(name);
    let file=name.startsWith('@/')?path.resolve(name.slice(2)):path.resolve(path.dirname(from),name);
    if(!fs.existsSync(file))file=['.ts','.tsx','.js','.json'].map(ext=>file+ext).find(fs.existsSync);
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    if(cache.has(file))return cache.get(file).exports;
    const m={exports:{}};cache.set(file,m);
    const code=swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:file.endsWith('.js')?'ecmascript':'typescript',tsx:file.endsWith('.tsx')},transform:{react:{runtime:'automatic'}}},module:{type:'commonjs'}}).code;
    new Function('require','module','exports',code)(key=>load(key,file),m,m.exports);return m.exports;
  }
  return load;
}

test('insurance popup uses active API names, escapes content and handles empty/unavailable feeds',()=>{
  const {renderTpaInsurance}=modules()('@/lib/tpa-insurance');
  const data=[{id:1,name:'Example Insurer',value:'Original insurer',is_active:true},{id:2,name:'Hidden insurer',is_active:false},{id:1,name:'Duplicate insurer',is_active:true},{id:3,name:'<img onerror=bad>',is_active:true}];
  const html=renderTpaInsurance(data);
  assert(html.includes('Example Insurer'));assert(html.includes('data-tpa-search="Example Insurer Original insurer"'));
  assert(!html.includes('Hidden insurer'));assert(!html.includes('Duplicate insurer'));
  assert(html.includes('&lt;img onerror=bad&gt;'));assert(!html.includes('<img onerror=bad>'));
  assert(html.includes('id="tpaSearch"'));assert(html.includes('id="tpaList"'));assert(html.includes('No matching insurer or TPA found.'));
  assert(renderTpaInsurance([]).includes('No insurers or TPAs are currently listed.'));
  assert(renderTpaInsurance(null).includes('Insurance information is temporarily unavailable.'));
});

test('TPA public API accepts lists and preserves its last successful response on outage',async()=>{
  const api=modules()('@/lib/public-api'),original=global.fetch;
  global.fetch=async url=>{assert.equal(new URL(url).pathname.endsWith('/tpa-insurance'),true);assert.equal(new URL(url).searchParams.get('lang'),'en');return new Response(JSON.stringify({ok:true,data:[{id:1,name:'API insurer',value:'API insurer',is_active:true}]}));};
  try{
    assert.equal((await api.readPublicApi('tpa-insurance')).data[0].name,'API insurer');
    global.fetch=async()=>{throw Error('offline');};
    assert.equal((await api.readPublicApi('tpa-insurance')).data[0].name,'API insurer');
  }finally{global.fetch=original;}
});

test('insurance cards prefer API image_url, support logo_url and reject unsafe image URLs',()=>{
  const {renderTpaInsurance}=modules()('@/lib/tpa-insurance');
  const html=renderTpaInsurance([
    {id:1,name:'Translated name',value:'Niva Bupa Health Insurance',image_media_id:555,image_url:'https://arsh.appsredx.com/media/file/555',logo_url:'https://example.com/older-logo.png'},
    {id:2,name:'API insurer',logo_url:'https://example.com/uploaded-logo.png'},
    {id:3,name:'Unknown insurer',logo_url:'javascript:alert(1)'},
  ]);
  assert(html.includes('src="https://arsh.appsredx.com/media/file/555"'));
  assert(!html.includes('older-logo.png'));
  assert(!html.includes('/images/insurance/'));
  assert(html.includes('https://example.com/uploaded-logo.png'));
  assert(!html.includes('javascript:'));
  assert(html.includes('bi-shield-check'));
});

test('home health card has the requested heading and website subtitle',()=>{
  const home=modules()('@/lib/home-v2').renderHomeV2({specialities:[],doctors:[],facilities:[],blogs:[],stories:[],sliders:[]});
  assert(home.includes('<b>Know Your Health Instantly</b><small>arshhospitals.ai</small>'));
  assert(!home.includes('<b>arshhospitals.ai</b><small>Open in a new tab</small>'));
});

test('imported home styles cannot pin the animated side booking button to blue',()=>{
  const template=JSON.parse(fs.readFileSync('content/home-v2.json','utf8'));
  const {homeV2Css}=modules()('@/lib/home-v2');
  const postcss=require('postcss');
  const css=postcss.parse(template.css+'\n'+homeV2Css);
  css.walkRules(rule=>{
    if(!rule.selector.split(',').some(selector=>selector.trim().endsWith('.side-book')))return;
    rule.walkDecls(declaration=>{
      if(['background','background-color','color','box-shadow'].includes(declaration.prop)) {
        assert(!declaration.important,`Side button animation blocked by ${declaration.toString()}`);
      }
    });
  });
  const frames=css.nodes.find(node=>node.type==='atrule' && node.name==='keyframes' && node.params==='appointment-attention');
  const colours=[];
  frames.walkDecls('background-color',declaration=>colours.push(declaration.value));
  assert.deepEqual(colours,['#d71932','#ffd34e']);
});

test('home, speciality and profile render the badge only for doctors with the API flag enabled',async()=>{
  const load=modules(),doctors=[{id:1,slug:'enabled',name:'Enabled doctor',surgeries_performed:24},{id:2,slug:'disabled',name:'Disabled doctor',surgeries_performed:0}];
  const home=load('@/lib/home-v2').renderHomeV2({specialities:[],doctors,facilities:[],blogs:[],stories:[],sliders:[]});
  assert.equal((home.match(/class="doctor-surgeries"/g)||[]).length,1);
  assert(home.includes('24 <span>Surgeries performed</span>'));
  const template=JSON.parse(fs.readFileSync('content/orthopedic-doctor-in-gaya-bihar.json','utf8'));
  const speciality=load('@/lib/speciality-page').renderSpecialityBody(template.body,{id:3,slug:'orthopaedics',name:'Orthopaedics'},doctors);
  assert.equal((speciality.match(/class="doctor-surgeries"/g)||[]).length,1);
  const {renderToStaticMarkup}=require('react-dom/server');
  const {DoctorProfile}=load('@/components/DoctorProfile');
  assert(renderToStaticMarkup(await DoctorProfile({doctor:doctors[0]})).includes('Surgeries performed'));
  assert(!renderToStaticMarkup(await DoctorProfile({doctor:doctors[1]})).includes('Surgeries performed'));
});

test('localized URLs preserve search, original filters and pagination',()=>{
  const url=new URL(localizedApiUrl('/api/ci4/blogs?page=3&q=heart%20care&category=Health',{per_page:6},'hi'),'https://test.local');
  assert.equal(url.searchParams.get('q'),'heart care');assert.equal(url.searchParams.get('category'),'Health');
  assert.equal(url.searchParams.get('page'),'3');assert.equal(url.searchParams.get('per_page'),'6');assert.equal(url.searchParams.get('lang'),'hi');
});

test('language switches abort stale GETs, including a late response, and do not retry fallback errors',async()=>{
  const original=global.fetch;let calls=0,resolve,signal;
  setApiLanguage('en');
  global.fetch=async(_url,options)=>{calls++;signal=options.signal;return new Promise(done=>{resolve=done;});};
  try{
    const pending=publicGet('/api/ci4/specialities');setApiLanguage('hi');
    assert.equal(signal.aborted,true);
    resolve(new Response(JSON.stringify({ok:true,data:[{title:'Old English'}]})));
    await assert.rejects(pending,{name:'AbortError'});
    global.fetch=async url=>{calls++;assert.equal(new URL(url,'https://test.local').searchParams.get('lang'),'hi');return new Response(JSON.stringify({ok:true,data:[{title:'English fallback'}],language:{requested:'hi',status:'fallback',content:'en',reason:'not_configured'}}));};
    assert.equal((await publicGet('/api/ci4/specialities')).data[0].title,'English fallback');
    assert.equal(calls,2);
    global.fetch=async()=>{calls++;return new Response(JSON.stringify({ok:false,message:'Please try again later.'}),{status:429});};
    await assert.rejects(publicGet('/api/ci4/popups'),/try again later/);assert.equal(calls,3);
  }finally{global.fetch=original;setApiLanguage('en');}
});

test('static HTML translates labels while preserving enum codes, IDs, URLs, media and script data',()=>{
  const {localizeHtml,localizeText}=modules()('@/lib/language');
  const source='<label for="type">Visit type</label><select id="type" name="type"><option value="Normal">Normal</option><option value="VIP">VIP</option></select><a href="/doctors/navneet">View Profile</a><img src="/media/1"><script>{"name":"Name","type":"Normal"}</script>';
  const hi=localizeHtml(source,'hi');
  assert(hi.includes('सामान्य'));assert(hi.includes('प्रोफ़ाइल'));assert(hi.includes('value="Normal"'));assert(hi.includes('name="type"'));assert(hi.includes('id="type"'));assert(hi.includes('/doctors/navneet'));assert(hi.includes('/media/1'));assert(hi.includes('{"name":"Name","type":"Normal"}'));
  assert.equal(localizeText('Patient details / मरीज की जानकारी','en'),'Patient details');
  assert.equal(localizeText('Unknown API English fallback','hi'),'Unknown API English fallback');
  assert.equal(localizeHtml(source,'en'),source);
  assert.equal(localizeHtml('<h1>Book an <span>Appointment</span></h1>','hi'),'<h1><span>अपॉइंटमेंट</span> बुक करें</h1>');
  assert.equal(localizeText('Specialities (','hi'),'विशेषज्ञताएँ (');
  assert(localizeHtml('<span>(optional / <span lang="hi">वैकल्पिक</span>)</span>','hi').includes('(वैकल्पिक)'));
});

test('English and Hindi public caches never substitute one another; Hindi outages have explicit fallback metadata',async()=>{
  const load=modules('hi'),api=load('@/lib/public-api'),original=global.fetch,urls=[];
  global.fetch=async url=>{urls.push(url);const lang=new URL(url).searchParams.get('lang');return new Response(JSON.stringify({ok:true,data:[{id:1,slug:'cardiology',title:lang==='hi'?'हृदय रोग':'Cardiology'}],language:{requested:lang,status:'complete',content:lang}}));};
  try{
    assert.equal((await api.readPublicApi('specialities')).data[0].title,'हृदय रोग');
    assert.equal((await api.readPublicApi('specialities?lang=en')).data[0].title,'Cardiology');
    global.fetch=async()=>{throw Error('offline');};
    assert.equal((await api.readPublicApi('specialities?lang=hi')).data[0].title,'हृदय रोग');
    assert.equal((await api.readPublicApi('specialities?lang=en')).data[0].title,'Cardiology');
    const snapshot=await api.readPublicApi('facilities?lang=hi');assert.equal(snapshot.language.content,'en');assert.equal(snapshot.language.status,'fallback');
    assert(urls.every(url=>new URL(url).searchParams.has('lang')));
  }finally{global.fetch=original;}
});

test('doctor browser caches are language-scoped and Hindi display still matches English search',async()=>{
  const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
  const make=language=>normalizeDoctorDirectory({language,savedAt:Date.now(),doctors:[{id:1,slug:'doctor',name:language==='hi'?'डॉक्टर':'Doctor',search_text:'Dr Navneet Orthopaedics'}],specialities:[]});
  storeDoctorDirectoryCache(storage,make('en'));storeDoctorDirectoryCache(storage,make('hi'));
  assert.equal(readDoctorDirectoryCache(storage,'en').doctors[0].name,'Doctor');
  assert.equal(readDoctorDirectoryCache(storage,'hi').doctors[0].name,'डॉक्टर');
  assert.equal(filterDirectoryDoctors(readDoctorDirectoryCache(storage,'hi'),{query:'Navneet Orthopaedics'}).length,1);
  let calls=0;
  await loadDoctorDirectory({language:'hi',seed:make('en'),storage:null,fetchDirectory:async()=>{calls++;return make('hi');},onUpdate:next=>assert.equal(next.language,'hi')});
  assert.equal(calls,1);
});

test('Hindi career labels keep canonical position, job ID and configured option values',()=>{
  const {careersConfig,validateCareerApplication}=modules()('@/lib/careers');
  const config=careersConfig({fields:[{name:'resume',required:false},{name:'registration_no',required:false},{name:'qualification',required:false},{name:'experience',options:['तीन वर्ष से अधिक'],option_values:['3+']}],openings:[{id:7,position:'वरिष्ठ चिकित्सक',position_value:'Senior Physician',title:'वरिष्ठ चिकित्सक'}]});
  assert.deepEqual(config.fields.find(field=>field.name==='experience').options,[{label:'तीन वर्ष से अधिक',value:'3+'}]);
  const data=new FormData();for(const [key,value] of Object.entries({name:'Test',mobile:'9999999999',email:'test@example.com',position:'Senior Physician',experience:'3+'}))data.set(key,value);
  assert.deepEqual(validateCareerApplication(data,config),{});assert.equal(data.get('job_id'),'7');assert.equal(data.has('position'),false);assert.equal(data.get('experience'),'3+');
});

test('concern labels come from concern_options while submitted values remain English',async()=>{
  const load=modules('hi'),original=global.fetch;
  global.fetch=async url=>{assert.equal(new URL(url).searchParams.get('lang'),'hi');return new Response(JSON.stringify({ok:true,data:{speciality_id:24,concern_options:[{value:'Urinary problem',label:'पेशाब संबंधी समस्या'}]},language:{requested:'hi',status:'complete',content:'hi'}}));};
  try{
    const result=await load('@/lib/speciality-page').getSpecialityConcerns(24);
    assert.equal(result.unavailable,false);assert.deepEqual(result.items,['Urinary problem']);assert.equal(result.options[0].label,'पेशाब संबंधी समस्या');
    const html=load('@/lib/language').localizeHtml('<select name="concern"><option value="Urinary problem">पेशाब संबंधी समस्या</option></select>','hi');
    assert(html.includes('value="Urinary problem"'));assert(html.includes('पेशाब संबंधी समस्या'));
  }finally{global.fetch=original;}
});

test('menu caches separate languages without changing slugs or icon media URLs',()=>{
  const {readHeaderMenuCache,storeHeaderMenuCache}=modules()('@/lib/header-menu-cache');
  const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
  for(const [language,title] of [['en','Cardiology'],['hi','हृदय रोग']])storeHeaderMenuCache(storage,'specialities',{savedAt:Date.now(),items:[{id:1,slug:'cardiology',title,header_icon_url:'https://test.local/media/1.svg'}]},language);
  assert.equal(readHeaderMenuCache(storage,'specialities','en').items[0].title,'Cardiology');
  const hi=readHeaderMenuCache(storage,'specialities','hi').items[0];assert.equal(hi.title,'हृदय रोग');assert.equal(hi.slug,'cardiology');assert.equal(hi.header_icon_url,'https://test.local/media/1.svg');
});

test('partial translations and configuration/budget/service fallbacks remain usable without automatic retries',async()=>{
  const original=global.fetch;setApiLanguage('hi');let calls=0;
  try{
    for(const [status,content,reason] of [['complete','hi',null],['partial','mixed','budget_exceeded'],['fallback','en','not_configured'],['fallback','en','service_error']]){
      global.fetch=async()=>{calls++;return new Response(JSON.stringify({ok:true,data:{title:'Available content'},language:{requested:'hi',status,content,reason}}));};
      const result=await publicGet('/api/ci4/careers');assert.equal(result.data.title,'Available content');assert.equal(result.language.status,status);
    }
    assert.equal(calls,4);
  }finally{global.fetch=original;setApiLanguage('en');}
});
