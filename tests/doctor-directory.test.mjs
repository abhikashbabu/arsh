import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDoctorDirectory, normalizeDoctorDirectory, filterDirectoryDoctors, doctorDirectoryCard, readDoctorDirectoryCache, storeDoctorDirectoryCache, DIRECTORY_CACHE_KEY, DIRECTORY_CACHE_TTL } from '../public/page-scripts/doctor-directory.js';
import {hasSurgeriesPerformed,doctorSurgeriesBadge,doctorSurgeryCount} from '../public/page-scripts/doctor-surgeries.js';

const now=Date.now();
const snapshot=(savedAt=now)=>({savedAt,doctors:[
  {id:2,name:'Dr. Heart',slug:'dr-heart',speciality_id:1,speciality:'Cardiology',designation:'Senior Consultant',photo_url:'https://arsh.appsredx.com/api/v1/doctors/dr-heart/photo'},
  {id:1,name:'Dr. Navneet Nischal',slug:'dr-navneet',speciality_id:3,speciality:'Orthopaedics'},
],specialities:[{id:1,name:'Cardiology',slug:'cardiology'},{id:3,name:'Orthopaedics',slug:'orthopaedics',concerns:['Knee pain']}]});
const storage=()=>{
  const values=new Map();
  return {getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
};

test('surgery counts survive browser storage and zero removes the badge',()=>{
  for(const flag of [1,24,'1','2400'])assert(hasSurgeriesPerformed({surgeries_performed:flag}));
  for(const flag of [true,false,0,'0','true','false',null,undefined,'',-1,1.5,'24.5','<script>',Infinity,NaN])assert.equal(doctorSurgeriesBadge({surgeries_performed:flag}),'');
  const cache=storage(),source=snapshot();source.doctors[0].surgeries_performed=24;
  storeDoctorDirectoryCache(cache,normalizeDoctorDirectory(source));
  let doctor=readDoctorDirectoryCache(cache).doctors.find(item=>item.id===2);
  assert.equal(doctor.surgeries_performed,24);
  assert.equal(doctorSurgeryCount({surgeries_performed:'2400'}),2400);
  assert(doctorDirectoryCard(doctor).includes('24 <span>Surgeries performed</span>'));
  source.doctors[0].surgeries_performed=0;
  storeDoctorDirectoryCache(cache,normalizeDoctorDirectory(source));
  doctor=readDoctorDirectoryCache(cache).doctors.find(item=>item.id===2);
  assert(!doctorDirectoryCard(doctor).includes('Surgeries performed'));
  cache.setItem(DIRECTORY_CACHE_KEY,JSON.stringify({version:1,...snapshot()}));
  assert.equal(readDoctorDirectoryCache(cache),null,'pre-feature caches are refreshed');
  cache.setItem(DIRECTORY_CACHE_KEY,JSON.stringify({version:2,...source}));
  assert.equal(readDoctorDirectoryCache(cache),null,'boolean-only caches are refreshed');
});

test('server seed and subsequent stored visits need no directory API calls',async()=>{
  const cache=storage();let calls=0,shown;
  const fetchDirectory=async()=>{calls++;throw Error('No network expected');};
  await loadDoctorDirectory({seed:snapshot(),storage:cache,fetchDirectory,onUpdate:d=>{shown=d;},now});
  assert.equal(shown.doctors.length,2);
  await loadDoctorDirectory({seed:null,storage:cache,fetchDirectory,onUpdate:d=>{shown=d;},now:now+1000});
  assert.equal(calls,0);
  assert.equal(shown.doctors[0].id,1);
});

test('expired cache renders immediately, shares one refresh and stores new records',async()=>{
  const cache=storage();storeDoctorDirectoryCache(cache,snapshot(now-DIRECTORY_CACHE_TTL-1));
  const updates=[];let calls=0,resolve;
  const fetchDirectory=()=>{calls++;return new Promise(done=>{resolve=done;});};
  const a=loadDoctorDirectory({storage:cache,fetchDirectory,onUpdate:d=>updates.push(d),now});
  const b=loadDoctorDirectory({storage:cache,fetchDirectory,onUpdate:d=>updates.push(d),now});
  assert.equal(updates.length,2); // Both visits see old cards before the network resolves.
  await Promise.resolve();assert.equal(calls,1);
  const next=snapshot();next.doctors.push({id:4,name:'New doctor',slug:'new-doctor'});resolve(next);
  await Promise.all([a,b]);
  assert.equal(readDoctorDirectoryCache(cache).doctors.length,3);
  assert.equal(updates.at(-1).doctors.length,3);
});

test('API failure or malformed refresh preserves the last successful snapshot',async()=>{
  for(const fetchDirectory of [async()=>{throw Error('offline');},async()=>({doctors:'bad'})]){
    const cache=storage();storeDoctorDirectoryCache(cache,snapshot(now-DIRECTORY_CACHE_TTL-1));
    const updates=[];
    const result=await loadDoctorDirectory({storage:cache,fetchDirectory,onUpdate:d=>updates.push(d),now});
    assert.equal(result.doctors.length,2);assert.equal(updates.length,1);
    assert.equal(readDoctorDirectoryCache(cache).doctors.length,2);
  }
});

test('empty published lists replace old cards and storage failures do not block loading',async()=>{
  const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('quota');}};
  let result;
  await loadDoctorDirectory({seed:{...snapshot(),doctors:[]},storage:blocked,fetchDirectory:()=>assert.fail('fresh seed'),onUpdate:d=>{result=d;},now});
  assert.deepEqual(result.doctors,[]);
  assert.equal(readDoctorDirectoryCache({getItem:()=>'{broken'}),null);
  assert.equal(readDoctorDirectoryCache({getItem:()=>JSON.stringify({version:99,...snapshot()})}),null);
});

test('filters combine department, selected doctor, designation and API concern text locally',()=>{
  const directory=normalizeDoctorDirectory(snapshot());
  assert.deepEqual(filterDirectoryDoctors(directory,{query:'senior consultant',department:'1'}).map(d=>d.id),[2]);
  assert.deepEqual(filterDirectoryDoctors(directory,{query:'knee pain'}).map(d=>d.id),[1]);
  assert.deepEqual(filterDirectoryDoctors(directory,{department:'3',doctor:'2'}),[]);
  assert.equal(filterDirectoryDoctors(directory,{doctor:'2'}).length,1);
});

test('stored data omits unrelated fields; cards escape text and use optimized public photos',()=>{
  const source=snapshot();source.doctors[0].private_note='do not persist';
  const directory=normalizeDoctorDirectory(source);
  assert(!JSON.stringify(directory).includes('private_note'));
  assert.equal(DIRECTORY_CACHE_KEY,'arsh:doctor-directory:v1');
  const html=doctorDirectoryCard({...source.doctors[0],name:'<script>bad</script>'});
  assert(html.includes('&lt;script&gt;bad&lt;/script&gt;'));
  assert(html.includes('/_next/image?url='));assert(html.includes('Senior Consultant'));
  assert(html.includes('Book Appointment'));assert(html.includes('View Profile'));
  const missing=doctorDirectoryCard({id:5,name:'No photo',slug:'no-photo',photo_url:'javascript:bad'});
  assert(missing.includes('/images/doctor-placeholder.svg'));assert(!missing.includes('javascript:bad'));
  assert(!missing.includes('speciality_id=undefined'));
  assert(!doctorDirectoryCard({...source.doctors[0],experience:0}).includes('0+ years'));
});
