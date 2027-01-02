import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');
function compile(filename,dependencies={}){
  const m={exports:{}};
  const code=swc.transformSync(fs.readFileSync(filename,'utf8'),{filename,jsc:{parser:{syntax:'typescript'}},module:{type:'commonjs'}}).code;
  new Function('require','module','exports',code)(name=>name in dependencies?dependencies[name]:require(name),m,m.exports);
  return m.exports;
}
const helper=compile('lib/appointment-request.ts');

test('all four consultation choices match the case-sensitive API contract',()=>{
  for(const [type,expected] of [['normal','Normal'],['premium','Premium'],['vip','VIP'],['emergency','Emergency'],[' Normal ','Normal'],['VIP','VIP']]){
    const result=helper.normalizeAppointmentRequest({doctor_id:1,type,consent:true,payment_method:'pay_at_hospital'});
    assert.equal(result.type,expected);assert.equal(result.consent,1);assert.equal(result.doctor_id,1);
    assert.equal(result.payment_method,'pay_at_hospital');
  }
});

test('consent is never manufactured for unchecked, missing or false values',()=>{
  for(const consent of [false,0,'0','false','',null,undefined])assert.throws(()=>helper.normalizeAppointmentRequest({type:'Normal',consent}),helper.AppointmentRequestError);
  for(const consent of [true,1,'1'])assert.equal(helper.normalizeAppointmentRequest({type:'Normal',consent}).consent,1);
  for(const type of ['',undefined,'unsupported','constructor','__proto__'])assert.throws(()=>helper.normalizeAppointmentRequest({type,consent:true}),helper.AppointmentRequestError);
});

test('the actual POST proxy corrects cached client payloads without sending any real booking',async()=>{
  const {NextRequest}=require('next/server');
  const route=compile('app/api/ci4/[...path]/route.ts',{
    '@/lib/appointment-request':helper,
    '@/lib/public-api':{readPublicApi:()=>assert.fail('POST must not use a public-data fallback'),PublicApiError:class extends Error{}},
    '@/lib/public-api-snapshot':{isPublicApiResource:()=>false},
    '@/lib/request-language':{getRequestLanguage:async()=> 'en'},
  });
  const original=global.fetch;let calls=0,captured,capturedHeaders;
  global.fetch=async(_url,options)=>{calls++;captured=JSON.parse(options.body);capturedHeaders=new Headers(options.headers);return new Response(JSON.stringify({ok:true,data:{id:'test-only'}}),{headers:{'Content-Type':'application/json'}});};
  const send=(value,key)=>route.POST(new NextRequest('http://localhost/api/ci4/appointments',{method:'POST',headers:{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(value)}),{params:Promise.resolve({path:['appointments']})});
  try{
    const key='fb2f2576-842a-487b-9320-8b927e5f3f9e';
    const result=await send({doctor_id:1,type:'normal',consent:true},key);
    assert.equal(result.status,200);assert.equal(calls,1);assert.equal(captured.type,'Normal');assert.equal(captured.consent,1);
    assert.equal(capturedHeaders.get('Idempotency-Key'),key);
    const rejected=await send({doctor_id:1,type:'normal',consent:false});
    assert.equal(rejected.status,400);assert.equal(calls,1);
    const bad=await send({doctor_id:1,type:'invalid',consent:1});
    assert.equal(bad.status,400);assert.equal(calls,1);
  }finally{global.fetch=original;}
});
