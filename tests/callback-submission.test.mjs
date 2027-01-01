import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function callbackHarness(post) {
  const handlers = {};
  const submit = { disabled:false, textContent:'Request Call Back' };
  const status = { style:{}, classList:{remove(){},add(){}}, textContent:'' };
  const values = {name:' Example Patient ',phone:' 9876543210 ',email:' patient@example.com '};
  const form = {
    reportValidity:()=>true, resets:0, reset(){this.resets++;},
    querySelector:selector=>selector==='[type="submit"]' ? submit : {selectedOptions:[{textContent:'Appointment / general call back'}]},
    setAttribute(){},removeAttribute(){},
    addEventListener:(event,fn)=>{handlers[event]=fn;},
  };
  const root = {querySelector:selector=>({'#cbForm':form,'#cbOk':status}[selector] || null),querySelectorAll:()=>[],addEventListener(){}};
  const context = {
    document:{querySelector:selector=>selector==='.source-page-home-v2' ? root : null},
    window:{ArshApi:{post},ArshI18n:{t:text=>text}},
    matchMedia:()=>({matches:true}),AbortController,
    FormData:class{get(key){return values[key] || null;}},
  };
  vm.runInNewContext(fs.readFileSync('public/page-scripts/home-v2.js','utf8'),context);
  return {form,submit,status,send:()=>handlers.submit({preventDefault(){}})};
}

test('callback posts required contact details to enquiries and clears only after success',async()=>{
  const sent=[];
  const h=callbackHarness(async(path,body)=>sent.push({path,body}));
  await h.send();
  assert.equal(sent[0].path,'enquiries');
  assert.equal(sent[0].body.email,'patient@example.com');
  assert.equal(sent[0].body.name,'Example Patient');
  assert.equal(sent[0].body.phone,'9876543210');
  assert.equal(sent[0].body.subject,'Request a call back');
  assert.match(sent[0].body.message,/Callback request:/);
  assert.equal(h.form.resets,1);
  assert.equal(h.submit.disabled,false);
});

test('callback preserves entered details after a failed API response',async()=>{
  const h=callbackHarness(async()=>{throw Error('Please try again later');});
  await h.send();
  assert.equal(h.form.resets,0);
  assert.equal(h.status.textContent,'Please try again later');
  assert.equal(h.submit.disabled,false);
});

test('all callback templates require the email that the backend requires',()=>{
  for(const page of ['home-v2','about','international-patients']) {
    const {body}=JSON.parse(fs.readFileSync(`content/${page}.json`,'utf8'));
    const form=body.slice(body.indexOf('<form id="cbForm"')).split('</form>')[0];
    assert.match(form,/<input[^>]*name="email"[^>]*type="email"[^>]*required/);
  }
});
