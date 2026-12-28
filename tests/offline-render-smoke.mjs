// Render the actual server page components with every CMS fetch disconnected.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require=createRequire(import.meta.url),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const swc=require('next/dist/build/swc'),cache=new Map(),root=process.cwd();
const saved=JSON.parse(fs.readFileSync('content/api-snapshot/public-data.json','utf8'));
const media=JSON.parse(fs.readFileSync('content/api-snapshot/media.json','utf8'));
const navigation={notFound(){throw Error('NOT_FOUND');},redirect(url){throw Error('REDIRECT:'+url);},usePathname:()=>'/'};
function load(name,from=path.join(root,'entry.ts')){
  if(name==='next/navigation')return navigation;
  if(name==='next/link')return {__esModule:true,default:({children,href,...props})=>React.createElement('a',{...props,href},children)};
  if(name==='@/components/PageBehavior')return {PageBehavior:()=>null};
  if(name==='@/components/InlinePatientStories')return {InlinePatientStories:()=>null};
  if(!name.startsWith('@/')&&!name.startsWith('.'))return require(name);
  let filename=name.startsWith('@/')?path.join(root,name.slice(2)):path.resolve(path.dirname(from),name);
  if(!fs.existsSync(filename))filename=['.ts','.tsx','.js','.json'].map(ext=>filename+ext).find(file=>fs.existsSync(file));
  if(!filename)throw Error('Unresolved module '+name);
  if(filename.endsWith('.css'))return {__esModule:true,default:new Proxy({},{get:(_target,key)=>String(key)})};
  if(filename.endsWith('.json'))return JSON.parse(fs.readFileSync(filename,'utf8'));
  if(cache.has(filename))return cache.get(filename).exports;
  const m={exports:{}};cache.set(filename,m);
  const code=swc.transformSync(fs.readFileSync(filename,'utf8'),{filename,jsc:{parser:{syntax:filename.endsWith('.js')?'ecmascript':'typescript',tsx:filename.endsWith('.tsx')},transform:{react:{runtime:'automatic'}}},module:{type:'commonjs'}}).code;
  new Function('require','module','exports',code)(key=>load(key,filename),m,m.exports);return m.exports;
}
const originalFetch=global.fetch;global.fetch=async()=>{throw Error('CMS disconnected for fallback verification');};
try{
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pages=[['app/page.tsx',{},'What do you need help with?'],['app/specialities/page.tsx',{},'Clinical Departments'],['app/facilities/page.tsx',{},'World-class facilities'],['app/doctors/page.tsx',{},'Find a Doctor'],['app/blog/page.tsx',{},'Health'],['app/patient-stories/page.tsx',{},'Patient'],['app/news-media/page.tsx',{},'News &amp; Media'],['app/careers/page.tsx',{},'Open positions']];
  for(const slug of ['about','international-patients','contact','book-appointment'])pages.push(['app/[slug]/page.tsx',{slug},slug==='contact'?'Contact ':slug==='book-appointment'?'Book an ':'ARSH']);
  for(const kind of ['specialities','facilities','doctors','blogs'])for(const item of saved.resources[kind].data){
    const detail=saved.resources[`${kind}/${encodeURIComponent(item.slug)}`]?.data;
    if(detail)pages.push([`app/${kind==='blogs'?'blog':kind}/[slug]/page.tsx`,{slug:item.slug},esc(detail.title||detail.name)]);
  }
  for(const [filename,params,expected] of pages){
    const page=await load('@/'+filename).default({params:Promise.resolve(params)});
    const html=renderToStaticMarkup(page);
    assert(html.includes(expected),`${filename} ${params.slug||''}: expected published content ${expected}`);
    if(filename==='app/page.tsx')assert(html.includes('/api-fallback-media/'),'local banner images');
  }
  const header=renderToStaticMarkup(await load('@/components/SharedSiteHeader').SharedSiteHeader());
  const footer=renderToStaticMarkup(await load('@/components/SiteFooter').SiteFooter());
  assert(header.includes('arsh-site-header'));assert(footer.includes('foot-social'));
  assert(Object.values(media).every(url=>fs.existsSync('public'+url)));
  console.log(`PASS: ${pages.length} server page renders, shared header/footer and ${Object.keys(media).length} local image/icon backups with every CMS request failing.`);
}finally{global.fetch=originalFetch;}
