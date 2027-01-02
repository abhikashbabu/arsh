import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),swc=require('next/dist/build/swc');
function compile(filename,dependencies={}){
  const m={exports:{}};
  const code=swc.transformSync(fs.readFileSync(filename,'utf8'),{filename,jsc:{parser:{syntax:'typescript',tsx:filename.endsWith('.tsx')},transform:{react:{runtime:'automatic'}}},module:{type:'commonjs'}}).code;
  new Function('require','module','exports',code)(name=>name in dependencies?dependencies[name]:require(name),m,m.exports);
  return m.exports;
}
const api=compile('lib/appointment-status-client.ts');

test('lookup sends only phone and pagination in uncached POST bodies, never URLs or cookies',async()=>{
  const original=global.fetch,requests=[];
  global.fetch=async(url,options)=>{requests.push({url,options});return Response.json({ok:true,data:[],meta:{last_page:1}});};
  try{
    await api.appointmentStatusPost('history',{phone:'9000000000',page:1,per_page:10});
    assert.equal(requests[0].url,'/api/ci4/appointments/status/history');
    assert(!requests[0].url.includes('9000000000'));
    assert.deepEqual(JSON.parse(requests[0].options.body),{phone:'9000000000',page:1,per_page:10});
    for(const {options}of requests){assert.equal(options.method,'POST');assert.equal(options.cache,'no-store');assert.equal(options.credentials,'omit');}
  }finally{global.fetch=original;}
});

test('validation errors, rate limits and unavailable services do not automatically retry',async()=>{
  const original=global.fetch;
  try{
    for(const status of [401,410,422,429,404]){
      let calls=0;global.fetch=async()=>{calls++;return Response.json({ok:false},{status});};
      await assert.rejects(api.appointmentStatusPost('history',{phone:'9000000000'}),error=>error instanceof api.AppointmentStatusError&&error.status===status);
      assert.equal(calls,1);
    }
  }finally{global.fetch=original;}
});

test('detail requests include the selected appointment and phone in a POST body',async()=>{
  const original=global.fetch;
  global.fetch=async(url,options)=>{
    assert.equal(url,'/api/ci4/appointments/status/details');
    assert.deepEqual(JSON.parse(options.body),{phone:'9000000000',appointment_id:123,token_number:'TEST-123'});
    return Response.json({ok:true,data:{id:123,token_number:'TEST-123',status:'pending'}});
  };
  try{const result=await api.appointmentStatusPost('details',{phone:'9000000000',appointment_id:123,token_number:'TEST-123'});assert.equal(result.data.id,123);}finally{global.fetch=original;}
});

test('history receipt uses returned data, escapes patient text, and preserves completed/cancelled status',()=>{
  const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
  const {AppointmentHistoryReceipt}=compile('components/AppointmentHistoryReceipt.tsx',{
    '@/components/LanguageProvider':{useLanguage:()=>({language:'en'})},
    '@/lib/language':{localizeText:value=>value},
    '@/content/appointment-thank-you.json':JSON.parse(fs.readFileSync('content/appointment-thank-you.json','utf8')),
    'next/link':({children,...props})=>React.createElement('a',props,children),
  });
  for(const status of ['completed','cancelled']){
    const html=renderToStaticMarkup(React.createElement(AppointmentHistoryReceipt,{appointment:{id:123,token_number:'TEST-123',status,name:'<script>patient</script>',doctor_name:'Example Doctor',speciality_name:'Example Department',age:0,date:'2027-01-03',consultation_fee:500},phone:'9000000000',busy:false,error:'',back(){},reload(){}}));
    assert(html.includes('TEST-123'));assert(html.includes('Example Doctor'));assert(html.includes('₹500'));
    assert(html.includes('&lt;script&gt;patient&lt;/script&gt;'));assert(!html.includes('<script>patient'));
    assert(html.includes('Back to appointments'));assert(html.includes('Print or save as PDF'));assert(!html.includes('We confirm your doctor and time.'));
    assert(html.includes(status==='completed'?'Completed':'Cancelled'));
  }
});

test('private history proxy rejects GET and forwards POST without public snapshots or response caching',async()=>{
  const {NextRequest}=require('next/server');
  const route=compile('app/api/ci4/[...path]/route.ts',{
    '@/lib/appointment-request':compile('lib/appointment-request.ts'),
    '@/lib/public-api':{readPublicApi:()=>assert.fail('Private history must not use CMS cache'),PublicApiError:class extends Error{}},
    '@/lib/public-api-snapshot':{isPublicApiResource:()=>false},
    '@/lib/request-language':{getRequestLanguage:async()=> 'en'},
  });
  const original=global.fetch;let calls=0;
  global.fetch=async(url,options)=>{calls++;assert.equal(new URL(url).pathname,'/api/v1/appointments/status/history');assert.equal(options.cache,'no-store');assert.equal(JSON.parse(Buffer.from(options.body).toString()).phone,'9000000000');return Response.json({ok:true,data:[],meta:{last_page:1}});};
  const context={params:Promise.resolve({path:['appointments','status','history']})};
  try{
    const rejected=await route.GET(new NextRequest('http://localhost/api/ci4/appointments/status/history'),context);
    assert.equal(rejected.status,405);assert.equal(calls,0);
    const accepted=await route.POST(new NextRequest('http://localhost/api/ci4/appointments/status/history',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:'9000000000',page:1})}),context);
    assert.equal(accepted.status,200);assert.equal(calls,1);assert.equal(accepted.headers.get('Cache-Control'),'private, no-store');
  }finally{global.fetch=original;}
});
