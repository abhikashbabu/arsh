import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const base=(process.env.CI4_API_BASE_URL||'https://arsh.appsredx.com/api/v1').replace(/\/+$/,'');
const resources={},assets={};
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function request(url,headers){
  for(let attempt=0;attempt<6;attempt++){
    let response;
    try{response=await fetch(url,{headers,signal:AbortSignal.timeout(30000)});}catch(error){if(attempt===5)throw error;await pause((attempt+1)*1500);continue;}
    if(response.status!==429)return response;
    const retry=response.headers.get('retry-after');
    await response.body?.cancel();
    const delay=/^\d+$/.test(retry||'')?Number(retry)*1000:Math.max(0,Date.parse(retry||'')-Date.now())||60000;
    console.log(`API rate limit: waiting ${Math.ceil(delay/1000)}s before retry.`);
    await pause(delay);
  }
  throw Error(`Rate limit retry exhausted: ${url}`);
}
async function get(resource){
  const response=await request(`${base}/${resource}`,{Accept:'application/json'});
  if(response.status===404||response.status===410)return {ok:true,data:null};
  if(!response.ok)throw Error(`${resource}: HTTP ${response.status}`);
  const payload=await response.json();
  if(payload.ok===false||!Object.hasOwn(payload,'data'))throw Error(`${resource}: invalid response`);
  return payload;
}
async function batch(items,work,concurrency=5){
  let index=0;
  await Promise.all(Array.from({length:Math.min(concurrency,items.length)},async()=>{
    while(index<items.length){const item=items[index++];await work(item);}
  }));
}
async function collection(resource){
  const items=[],seen=new Set();let meta;
  for(let page=1;page<=100;page++){
    const payload=await get(`${resource}?per_page=50&page=${page}`);
    if(!Array.isArray(payload.data))throw Error(`${resource}: expected a public list`);
    const before=items.length;
    for(const item of payload.data){const key=String(item.id??item.slug??JSON.stringify(item));if(!seen.has(key)){seen.add(key);items.push(item);}}
    meta=payload.meta;
    const total=Number(meta?.total);
    if(!payload.data.length){if(Number.isFinite(total)&&items.length<total)throw Error(`${resource}: incomplete list`);break;}
    if(Number.isFinite(total)?items.length>=total:payload.data.length<50)break;
    if(items.length===before)throw Error(`${resource}: repeated API page`);
    if(page===100)throw Error(`${resource}: pagination limit exceeded`);
  }
  resources[resource]={ok:true,data:items,...(meta?{meta:{...meta,total:items.length,page:1,per_page:items.length}}:{})};
  console.log(`${resource}: ${items.length} published entries`);
}
if(process.argv.includes('--media-only'))Object.assign(resources,JSON.parse(await readFile('content/api-snapshot/public-data.json','utf8')).resources);
else{
await batch(['specialities','facilities','doctors','blogs','patient-stories','sliders','popups'],collection);
await batch(['home','news-media','news-media/photo-gallery','news-media/press-releases','news-media/media-coverage','news-media/events-csr','careers'],async resource=>{resources[resource]=await get(resource);});
const details=[];
for(const kind of ['specialities','facilities','doctors','blogs']){
  for(const item of resources[kind].data){if(item.slug)details.push(`${kind}/${encodeURIComponent(item.slug)}`);if(kind==='specialities')details.push(`specialities/${encodeURIComponent(item.id)}/concerns`);}
}
await batch(details,async resource=>{resources[resource]=await get(resource);});
await mkdir('content/api-snapshot',{recursive:true});
await writeFile('content/api-snapshot/public-data.json',JSON.stringify({version:1,capturedAt:new Date().toISOString(),baseUrl:base,resources},null,2)+'\n');
}

const urls=new Set();
function collect(value,key=''){
  if(Array.isArray(value)){value.forEach(item=>collect(item,key));return;}
  if(value&&typeof value==='object'){Object.entries(value).forEach(([name,item])=>collect(item,name));return;}
  if(typeof value!=='string'||!/(image|icon|photo|banner|thumbnail|poster|main_image)/i.test(key)||/(video|youtube|canonical|button)/i.test(key))return;
  try{const url=new URL(value);if(url.protocol==='https:'&&url.hostname==='arsh.appsredx.com')urls.add(url.href);}catch{}
}
Object.values(resources).forEach(collect);
const assetDir=path.resolve('public/api-fallback-media');await mkdir(assetDir,{recursive:true});
const existing=new Set(await readdir(assetDir));
try{Object.assign(assets,JSON.parse(await readFile('content/api-snapshot/media.json','utf8')));}catch{}
let completed=0,bytes=0;
console.log(`Capturing ${urls.size} image/icon backups...`);
try{await batch([...urls],async url=>{
  const hash=createHash('sha256').update(url).digest('hex').slice(0,24);
  const saved=[hash+'.svg',hash+'.webp'].find(name=>existing.has(name));
  if(saved&&process.argv.includes('--media-only')){assets[url]=`/api-fallback-media/${saved}`;completed++;return;}
  const response=await request(url);
  if(!response.ok)throw Error(`Image backup failed: ${url} (${response.status})`);
  const mime=(response.headers.get('content-type')||'').split(';')[0];
  if(!mime.startsWith('image/'))throw Error(`Expected an image: ${url}`);
  const source=Buffer.from(await response.arrayBuffer());
  const svg=mime==='image/svg+xml';
  const data=svg?source:await sharp(source,{animated:false}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer();
  const name=hash+(svg?'.svg':'.webp');
  await writeFile(path.join(assetDir,name),data);
  assets[url]=`/api-fallback-media/${name}`;bytes+=data.length;completed++;
  if(completed%40===0){await writeFile('content/api-snapshot/media.json',JSON.stringify(assets,null,2)+'\n');console.log(`Saved ${completed}/${urls.size} media backups`);}
  await pause(1200);
},1);}finally{await writeFile('content/api-snapshot/media.json',JSON.stringify(assets,null,2)+'\n');}
console.log(`Saved ${Object.keys(resources).length} public API resources and ${completed} images/icons (${(bytes/1024/1024).toFixed(2)} MB).`);
