import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const swc = require('next/dist/build/swc');
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const module = { exports: {} };
const code = swc.transformSync(fs.readFileSync('lib/home-popup.ts', 'utf8'), { filename:'lib/home-popup.ts', jsc:{parser:{syntax:'typescript'}}, module:{type:'commonjs'} }).code;
new Function('require', 'module', 'exports', code)(name => name === '@/lib/server-page-data' ? { escapeHtml } : require(name), module, module.exports);
const { renderHomePopup } = module.exports;
const popup = { id:1, is_active:true, badge:'Health camp', title:'Hospital camp', location:'Gaya', date_text:'31 Dec', time_text:'9 AM', description:'Meet our team.', button_text:'Call', button_url:'tel:+919262260554' };

test('popup uses the active API record and renders all supplied fields', () => {
  const html = renderHomePopup([{...popup, id:2, is_active:false, title:'Hidden'}, popup]);
  for (const text of ['Health camp', 'Hospital camp', 'Gaya', '31 Dec', '9 AM', 'Meet our team.', 'tel:+919262260554']) assert(html.includes(text));
  assert(!html.includes('Hidden'));
  assert(html.includes('data-cb="callback"'));
  assert(html.includes('Have a query about this?'));
  assert.notEqual(html, renderHomePopup([{...popup, updated_at:'2026-12-31 12:00:00'}]));
});
test('empty and disabled feeds show no popup or placeholder announcement', () => {
  assert.equal(renderHomePopup([]), '');
  assert.equal(renderHomePopup([{...popup, is_active:0}]), '');
  assert.equal(renderHomePopup([{...popup, title:'  '}]), '');
});
test('optional metadata and buttons disappear; content is escaped and unsafe links are omitted', () => {
  const html = renderHomePopup([{...popup, location:'', date_text:'', time_text:'', title:'<script>alert(1)</script>', button_url:'javascript:alert(1)'}]);
  assert(!html.includes('class="pr-meta"'));
  assert(!html.includes('popup-cta'));
  assert(!html.includes('<script>'));
  assert(html.includes('&lt;script&gt;'));
});
