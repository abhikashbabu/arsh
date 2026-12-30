import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');
const saved=JSON.parse(fs.readFileSync('content/api-snapshot/public-data.json','utf8'));
function modules(){
  const cache=new Map();
  function load(name){
    if(!name.startsWith('@/'))return require(name);
    if(cache.has(name))return cache.get(name).exports;
    const filename=path.resolve(name.replace(/^@\//,''));
    if(filename.endsWith('.json'))return JSON.parse(fs.readFileSync(filename,'utf8'));
    const file=filename+'.ts',m={exports:{}};cache.set(name,m);
    const code=swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript'}},module:{type:'commonjs'}}).code;
    new Function('require','module','exports',code)(load,m,m.exports);return m.exports;
  }
  return {api:load('@/lib/public-api'),snapshot:load('@/lib/public-api-snapshot')};
}
const response=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});
async function withFetch(fetcher,work){const original=global.fetch;global.fetch=fetcher;try{return await work();}finally{global.fetch=original;}}

test('a cold backend outage serves current published lists, details and concerns',async()=>{
  const {api}=modules();
  await withFetch(async()=>{throw Error('offline');},async()=>{
    for(const resource of ['home','specialities','facilities','doctors','blogs','patient-stories','sliders','news-media','news-media/photo-gallery','careers']){
      const result=await api.readPublicApi(resource);
      assert.equal(result.ok,true,resource);assert(result.data,resource);
    }
    for(const kind of ['specialities','facilities','doctors','blogs']){
      const item=saved.resources[kind].data[0];
      const result=await api.readPublicApi(`${kind}/${encodeURIComponent(item.slug)}`);
      assert.equal(result.data.id,item.id,kind);
    }
    const department=saved.resources.specialities.data[0];
    assert.equal(String((await api.readPublicApi(`specialities/${department.id}/concerns`)).data.speciality_id),String(department.id));
    assert.equal((await api.readPublicApi('specialities/3-orthopaedics')).data.id,3);
  });
});

test('fallback lists honor search, department, category and pagination',()=>{
  const {snapshot}=modules();
  const all=saved.resources.doctors.data;
  const result=snapshot.getPublicApiSnapshot('doctors?per_page=5&page=2');
  assert.equal(result.data.length,5);assert.equal(result.meta.total,all.length);
  assert.deepEqual(result.data.map(d=>d.id),all.slice(5,10).map(d=>d.id));
  const doctor=all[0];
  const matches=snapshot.getPublicApiSnapshot(`doctors?speciality_id=${doctor.speciality_id}&q=${encodeURIComponent(doctor.name)}&per_page=50`);
  assert(matches.data.some(d=>d.id===doctor.id));
  assert(matches.data.every(d=>String(d.speciality_id)===String(doctor.speciality_id)));
  assert.equal(snapshot.getPublicApiSnapshot('blogs?category=not-a-category').data.length,0);
  assert(snapshot.getPublicApiSnapshot(`search?q=${encodeURIComponent(doctor.name)}`).data.doctors.some(d=>d.id===doctor.id));
});

test('new live data becomes the fallback and intentional empty responses stay empty',async()=>{
  const {api}=modules();let current=response({ok:true,data:[{id:999,title:'Latest published entry',slug:'latest'}]});
  await withFetch(async()=>{if(current instanceof Error)throw current;return current;},async()=>{
    await api.readPublicApi('facilities');current=Error('offline');
    assert.equal((await api.readPublicApi('facilities')).data[0].id,999);
    current=response({ok:true,data:[]});assert.deepEqual((await api.readPublicApi('facilities')).data,[]);
    current=Error('offline');assert.deepEqual((await api.readPublicApi('facilities')).data,[]);
    assert.deepEqual((await api.readPublicApi('facilities?per_page=5')).data,[]);
  });
});

test('404, authorization failures and removed items never resurrect snapshot records',async()=>{
  for(const status of [400,401,403,404,410]){
    const {api}=modules();
    const resource=`doctors/${saved.resources.doctors.data[0].slug}`;
    await withFetch(async()=>response({},status),()=>assert.rejects(api.readPublicApi(resource),error=>error.status===status));
    await withFetch(async()=>{throw Error('offline');},()=>assert.rejects(api.readPublicApi(resource),/offline/));
  }
});

test('a cached first page cannot hide records on later fallback pages',async()=>{
  const {api}=modules(),all=saved.resources.doctors.data;
  await withFetch(async()=>response({ok:true,data:all.slice(0,12),meta:{total:all.length,page:1,per_page:12}}),()=>api.readPublicApi('doctors'));
  await withFetch(async()=>{throw Error('offline');},async()=>{
    const result=await api.readPublicApi('doctors?page=2&per_page=12');
    assert.deepEqual(result.data.map(d=>d.id),all.slice(12,24).map(d=>d.id));
    assert.equal(result.meta.total,all.length);
  });
});

test('5xx, rate limits and malformed payloads fall back without replacing valid live content',async()=>{
  for(const upstream of [response({},503),response({},429),response({ok:true,data:'bad'}),response({ok:false,errors:['failure']}),{ok:true,status:200,json:async()=>{throw Error('bad JSON');}}]){
    const {api}=modules();
    await withFetch(async()=>upstream,async()=>assert.equal((await api.readPublicApi('specialities')).data.length,saved.resources.specialities.data.length));
  }
});

test('booking availability, submissions and unknown content have no snapshot fallback',async()=>{
  const {api,snapshot}=modules();
  for(const resource of ['appointments','appointments/availability?doctor_id=1&date=2030-01-01','enquiries','careers/apply','facilities/unknown-entry']){
    assert.equal(snapshot.getPublicApiSnapshot(resource),null);
    await withFetch(async()=>{throw Error('offline');},()=>assert.rejects(api.readPublicApi(resource),/offline/));
  }
});

test('image fallback uses local backups and returned data cannot mutate the saved snapshot',()=>{
  const {snapshot}=modules();
  const media=JSON.parse(fs.readFileSync('content/api-snapshot/media.json','utf8'));
  const first=Object.keys(media)[0];
  if(first)assert.equal(snapshot.withLocalMedia({image_url:first}).image_url,media[first]);
  const result=snapshot.getPublicApiSnapshot('specialities');const title=result.data[0].name;
  result.data[0].name='mutated';assert.equal(snapshot.getPublicApiSnapshot('specialities').data[0].name,title);
});
