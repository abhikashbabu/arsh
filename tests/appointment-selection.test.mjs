import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);

async function harness() {
  const nodes=new Map(), sent=[],getCalls=[];
  function node(id='') {
    if(nodes.has(id))return nodes.get(id);
    const item={id,value:'',innerHTML:'',textContent:'',style:{},disabled:false,handlers:{},classList:{add(){},remove(){},toggle(){}},
      addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(){},removeAttribute(){},remove(){},scrollIntoView(){},focus(){},prepend(){},
      closest:()=>node('summary'),querySelector:s=>s.includes('payType')||s==='input:checked'?null:node('query:'+s),querySelectorAll:()=>[],checkValidity:()=>true};
    nodes.set(id,item);return item;
  }
  const get=id=>id==='consultationChoices'?null:node(id);
  const api={get:async(path,params)=>{
    getCalls.push({path,params});
    return {data:path==='specialities'?[{id:3,name:'Orthopaedics'}]:path==='doctors'?[{id:7,name:'Example Doctor'}]:{},meta:{total:1}};
  },post:async(path,payload)=>{sent.push({path,payload});return {ok:true,data:{id:'mock-only'}};}};
  const context={window:{ArshApi:api,ArshI18n:{t:x=>x,html:x=>x},__arshRegisterEvent(){},scrollTo(){}},
    document:{getElementById:get,querySelector:s=>node('query:'+s),querySelectorAll:()=>[],body:{classList:{toggle(){}}}},
    location:{search:''},URLSearchParams,Date,setTimeout};
  vm.runInNewContext(fs.readFileSync('public/page-scripts/book-appointment.js','utf8'),context);
  await new Promise(resolve=>setImmediate(resolve));
  node('pName').value='Example Patient';node('pMobile').value='9876543210';node('pAge').value='42';
  node('pDate').value='2030-01-01';node('consent').checked=true;
  return {node,sent,getCalls,submit:()=>node('bookForm').handlers.submit({preventDefault(){}})};
}

test('speciality-only, doctor-only and combined requests can be sent without a slot',async()=>{
  for(const [speciality,doctor] of [['3',''],['','7'],['3','7']]){
    const h=await harness();h.node('pSpec').value=speciality;h.node('pDoc').value=doctor;
    await h.submit();
    assert.equal(h.sent.length,1);
    const {path,payload}=h.sent[0];assert.equal(path,'appointments');
    assert.equal(payload.speciality_id,speciality?3:undefined);
    assert.equal(payload.doctor_id,doctor?7:undefined);
    assert(!Object.hasOwn(payload,'start'));assert(!Object.hasOwn(payload,'gender'));
    assert.equal(payload.age,42);assert.equal(payload.consent,1);
    assert(h.getCalls.some(call=>call.path==='doctors' && !Object.hasOwn(call.params,'speciality_id')));
  }
});

test('an appointment cannot be sent with neither speciality nor doctor',async()=>{
  const h=await harness();await h.submit();assert.equal(h.sent.length,0);
});

test('rendered patient fields preserve required name, mobile and age and original gender codes',()=>{
  const swc=require('next/dist/build/swc'),m={exports:{}};
  const code=swc.transformSync(fs.readFileSync('lib/appointment-page.ts','utf8'),{filename:'appointment-page.ts',jsc:{parser:{syntax:'typescript'}},module:{type:'commonjs'}}).code;
  new Function('module','exports',code)(m,m.exports);
  const body=m.exports.renderAppointmentBody(JSON.parse(fs.readFileSync('content/book-appointment.json','utf8')).body);
  for(const id of ['pName','pMobile','pAge'])assert.match(body,new RegExp(`<input[^>]*id="${id}"[^>]*required`));
  for(const id of ['pSpec','pDoc','pGender'])assert(!new RegExp(`<select[^>]*id="${id}"[^>]*required`).test(body));
  assert(body.includes('value="Male">Male / पुरुष'));assert(body.includes('value="Female">Female / महिला'));
  assert(body.includes('Time slot (optional)'));
});
