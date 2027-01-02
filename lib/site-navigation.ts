function removeElementsByClass(html: string, tagName: string, className: string) {
  const opening = new RegExp(`<${tagName}\\b(?=[^>]*\\bclass=["'][^"']*\\b${className}\\b[^"']*["'])[^>]*>`, "i");
  let result = html;
  let match: RegExpExecArray | null;
  while ((match = opening.exec(result))) {
    const tags = new RegExp(`<${tagName}\\b[^>]*>|<\\/${tagName}\\s*>`, "gi");
    tags.lastIndex = match.index;
    let depth = 0;
    let tag: RegExpExecArray | null;
    while ((tag = tags.exec(result))) {
      depth += tag[0].startsWith(`</`) ? -1 : 1;
      if (depth === 0) {
        result = result.slice(0, match.index) + result.slice(tags.lastIndex);
        break;
      }
    }
    if (depth !== 0) break;
  }
  return result;
}

function removeElementById(html: string, tagName: string, id: string) {
  const opening = new RegExp(`<${tagName}\\b(?=[^>]*\\bid=["']${id}["'])[^>]*>`, "i");
  let result = html;
  const match = opening.exec(result);
  if (!match) return result;
  const tags = new RegExp(`<${tagName}\\b[^>]*>|<\\/${tagName}\\s*>`, "gi");
  tags.lastIndex = match.index;
  let depth = 0;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(result))) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return result.slice(0, match.index) + result.slice(tags.lastIndex);
  }
  return result;
}

/** The root layout owns the shared header, footer and mobile action bar. */
export function stripLegacySiteChrome(body: string) {
  let result = removeElementsByClass(body, "div", "topbar");
  result = removeElementsByClass(result, "header", "site-header");
  result = removeElementById(result, "div", "searchModal");
  result = removeElementById(result, "div", "scrim");
  result = removeElementById(result, "aside", "drawer");
  result = removeElementsByClass(result, "div", "mobile-bar");
  result = removeElementsByClass(result, "div", "mbar");
  result = removeElementsByClass(result, "div", "wave");
  result = result.replace(/<footer\b[^>]*>[\s\S]*?<\/footer\s*>/gi, "");
  result = result.replace(/<section\b(?=[^>]*\bid=["']emergency["'])(?=[^>]*\bclass=["'][^"']*\bstrip\b[^"']*["'])[^>]*>[\s\S]*?<\/section\s*>/gi, "");
  return result;
}

export const siteNavigationCss = `
#arsh-ai-strip{display:block;position:relative;height:26px;overflow:hidden;background:#d7192e;color:#fff;font-family:'DM Sans',Arial,sans-serif;font-size:11.5px;font-weight:700;line-height:26px;letter-spacing:.025em;text-decoration:none}
#arsh-ai-strip .ai-strip-track{display:flex;width:max-content;animation:arsh-ai-ticker 42s linear infinite}
#arsh-ai-strip .ai-strip-group{display:flex;align-items:center;justify-content:space-around;gap:clamp(36px,6vw,100px);min-width:100vw;padding-inline:24px;box-sizing:border-box}
#arsh-ai-strip .ai-strip-group>span{flex:none;white-space:nowrap}
#arsh-ai-strip .ai-strip-arrow{display:inline-block;margin-left:8px;color:#fff}
#arsh-ai-strip:hover .ai-strip-track,#arsh-ai-strip:focus-visible .ai-strip-track{animation-play-state:paused}
#arsh-ai-strip:focus-visible{outline:2px solid #fff;outline-offset:-3px}
@keyframes arsh-ai-ticker{to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){#arsh-ai-strip .ai-strip-track{animation:none}}
html:root{--header-h:94px}
.site-header{position:sticky;top:0;z-index:1030;isolation:isolate}
.site-header>.wrap{height:var(--header-h);gap:.7rem}
body .site-header{height:var(--header-h)}
.site-header .logo{display:block;flex:none}
.site-header .logo img{width:116px;height:68px;object-fit:contain}
.site-header .main-nav{white-space:nowrap}
.site-header .arsh-menu-panel{position:absolute;left:0;right:0;top:100%;z-index:1031;background:#fff;border-top:1px solid #dce9f4;box-shadow:0 28px 55px rgba(7,61,120,.16);opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility .2s;max-height:calc(100vh - var(--header-h));overflow:auto}
.site-header .arsh-menu-panel.open{opacity:1;visibility:visible;transform:none}
.source-page-facilities .page-hero{padding:clamp(2rem,4.5vw,4rem) 0 clamp(2.4rem,5vw,4.4rem)}
.source-page-facilities .page-hero .breadcrumb{margin-bottom:1rem}
.site-header .arsh-menu-panel>.wrap.arsh-menu-inner{display:grid;grid-template-columns:240px minmax(0,1fr);height:auto;align-items:stretch;gap:1.25rem;padding-block:1.25rem}
.site-header .arsh-menu-panel .arsh-menu-summary{background:linear-gradient(145deg,#073d78,#1267bd);color:#fff;border-radius:18px;padding:1.2rem;display:flex;flex-direction:column;align-items:flex-start;align-self:stretch;width:100%;max-width:240px;height:100%;min-width:0;box-sizing:border-box}
.site-header .arsh-menu-count{font-size:.72rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#d8ebfb;margin-bottom:.7rem}
.site-header .arsh-menu-summary h3{color:#fff;font-size:1.2rem;font-weight:800;margin:0 0 .35rem}
.site-header .arsh-menu-summary p{font-size:.82rem;color:#d8ebfb;margin:0 0 .9rem}
.site-header .arsh-menu-summary .btn{width:100%;font-size:.8rem;padding:.65rem .85rem;box-shadow:none}
.site-header .arsh-menu-doctors{margin-top:auto;padding-top:.85rem;color:#fff;font-size:.82rem;font-weight:700}
.site-header .arsh-menu-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%;min-width:0;gap:.3rem;align-content:start}
.site-header .arsh-menu-item{display:flex;min-width:0;gap:.6rem;align-items:center;padding:.55rem;border-radius:12px;text-decoration:none}
.site-header .arsh-menu-item>span:last-child{min-width:0;overflow-wrap:anywhere}
.site-header .arsh-menu-item:hover{background:#eef7fd}
.site-header .arsh-menu-icon{width:38px;height:38px;border-radius:11px;background:#eef7fd;color:#1267bd;display:grid;place-items:center;flex:none}
.site-header .arsh-menu-icon .menu-entry-image{display:block;width:22px;height:22px;object-fit:contain}
.site-header .arsh-menu-item b{display:block;color:#073d78;font-size:.82rem;line-height:1.25}
.site-header .arsh-menu-item small{display:block;color:#5f7387;font-size:.69rem;line-height:1.3;margin-top:.1rem}
.site-header .mega-trigger{border:0;background:transparent;display:flex;align-items:center;gap:.35rem;padding:.5rem .65rem;border-radius:10px;color:#244665;font-family:inherit;font-size:.88rem;font-weight:600;cursor:pointer}
.site-header .mega-trigger:hover,.site-header .mega-trigger.active,.site-header .mega-trigger[aria-expanded=true]{background:#eef7fd;color:#1267bd}
.site-header .mega-trigger i{font-size:.68rem;transition:transform .2s}
.site-header .mega-trigger[aria-expanded=true] i{transform:rotate(180deg)}
.site-header .header-emergency{display:flex;align-items:center;flex:none;gap:.55rem;min-height:50px;width:auto;padding:.5rem .75rem;border:1px solid #f2c9ce;border-radius:12px;background:#fff8f8;color:#d7192e;font-size:.78rem;font-weight:700;line-height:1.25;white-space:nowrap}
.site-header .header-emergency>i{width:32px;height:32px;flex:none;border-radius:10px;background:#ffe7e9;display:grid;place-items:center;font-size:1rem;color:#d7192e}
.site-header .header-emergency>span{display:block}
.site-header .header-emergency small{display:block;color:#7c8997;font-size:.65rem;font-weight:600;margin-bottom:.15rem}
.site-header .header-emergency:hover{background:#fff0f1;color:#b9132a;border-color:#edabb3}
.ditem{display:block}
.drawer-links .dacc{width:100%;display:flex;align-items:center;gap:.9rem;padding:.65rem .7rem;border:0;background:transparent;border-radius:14px;font-family:inherit;font-size:.95rem;font-weight:600;color:#073d78;text-align:left;cursor:pointer}
.drawer-links .dacc>i{width:38px;height:38px;border-radius:12px;background:#eef7fd;color:#1267bd;display:grid;place-items:center;font-size:1.05rem}
#drawer .dacc::after{content:none;display:none}
.drawer-links .dacc-label{flex:1;min-width:0}
.drawer-links .dacc>i{flex:none}
.drawer-links .dacc-arrow{width:32px;height:32px;flex:none;margin-left:auto;display:grid;place-items:center;border:1px solid #dce9f4;border-radius:50%;background:#f4f9fd;color:#073d78;transition:background .2s,border-color .2s,color .2s}
.drawer-links .dacc-arrow svg{display:block;transition:transform .25s ease}
.drawer-links .dacc[aria-expanded=true]{background:#eef7fd}
.drawer-links .dacc[aria-expanded=true] .dacc-arrow{background:#073d78;border-color:#073d78;color:#fff}
.drawer-links .dacc[aria-expanded=true] .dacc-arrow svg{transform:rotate(180deg)}
.drawer-links .dacc:focus-visible{outline:2px solid #1267bd;outline-offset:2px}
.drawer-links .dsub{display:grid;grid-template-rows:0fr;transition:grid-template-rows .25s ease}
.drawer-links .dsub.open{grid-template-rows:1fr}
.drawer-links .dsub>div{overflow:hidden;padding-left:1rem}
.drawer-links .dsub a{display:flex;align-items:center;gap:.6rem;padding:.55rem .65rem;font-size:.86rem;font-weight:500;color:#244665;border-radius:10px}
.drawer-links .dsub a::after{display:none}
.drawer-links .drawer-entry-icon{width:32px;height:32px;flex:0 0 32px;display:grid;place-items:center;border-radius:9px;background:#eef7fd}
.drawer-links .dsub a .drawer-entry-icon>i{width:20px;height:20px;border-radius:0;background:transparent;color:#073d78;display:grid;place-items:center;font-size:20px;line-height:1}
.drawer-links .dsub a .menu-entry-image{display:block;width:20px;height:20px;max-width:none;flex:none;padding:0;border:0;border-radius:0;background:transparent;object-fit:contain;box-sizing:border-box}
.drawer-links .drawer-entry-label{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.4}
.drawer-links .dsub a.dall{color:#1267bd;font-weight:700}
@media(min-width:1200px) and (max-width:1599.98px){
 .site-header>.wrap{width:calc(100% - 48px);max-width:1320px;padding-inline:0;gap:10px}
 .site-header .logo img{width:108px;height:64px}
 .site-header .main-nav{display:flex;flex:1 1 auto;min-width:0;justify-content:center;gap:4px;margin:0}
 .site-header .main-nav a,.site-header .mega-trigger{display:flex;align-items:center;justify-content:center;flex:none;min-height:42px;padding:8px;font-size:14px;line-height:1.5;letter-spacing:0}
 .site-header .search-btn{width:38px;height:38px;margin-left:0}
 .site-header .header-emergency{padding:8px;gap:6px;min-height:46px;font-size:12px}
 .site-header .header-emergency>i{width:28px;height:28px}
 .site-header .header-emergency small{font-size:10px}
 .site-header .header-cta{display:inline-flex;align-items:center;justify-content:center;flex:none;min-height:46px;padding:10px 12px;font-size:13px;line-height:1.5;white-space:nowrap}
 .site-header .menu-btn{display:none}
}
@media(min-width:1200px) and (max-width:1279.98px){
 .site-header>.wrap{gap:8px}
 .site-header .logo img{width:104px}
 .site-header .main-nav{gap:3px}
 .site-header .main-nav a,.site-header .mega-trigger{padding-inline:6px;font-size:13.5px}
 .site-header .header-emergency{font-size:11.5px}
 .site-header .header-cta{padding-inline:10px;font-size:12.5px}
}
@media(max-width:1199.98px){.site-header .arsh-menu-panel{display:none}.site-header .main-nav{display:none}.site-header .menu-btn{display:flex;flex:none}.site-header .search-btn{margin-left:auto}}
@media(max-width:991.98px){html:root{--header-h:84px}.site-header .header-cta{display:none}.site-header .logo img{width:108px;height:64px}}
@media(max-width:575.98px){.site-header>.wrap{gap:6px;padding-inline:12px}.site-header .logo img{width:100px;height:62px}.site-header .search-btn{width:36px;height:36px}.site-header .menu-btn{width:38px;height:40px}.site-header .header-emergency{min-height:44px;padding:6px;gap:6px;font-size:11.5px;border-radius:10px}.site-header .header-emergency>i{width:26px;height:28px;border-radius:8px;font-size:14px}.site-header .header-emergency small{font-size:9.5px;margin-bottom:2px}}
@media(max-width:359.98px){html:root{--header-h:128px}body .site-header>.wrap{display:grid;grid-template-columns:1fr 36px 38px;grid-template-rows:68px 42px;gap:4px 8px;padding-block:6px}.site-header .logo{grid-column:1;grid-row:1}.site-header .search-btn{grid-column:2;grid-row:1;margin:0}.site-header .menu-btn{grid-column:3;grid-row:1}.site-header .header-emergency{grid-column:1/-1;grid-row:2;justify-content:center;min-height:40px;padding:4px 10px}.site-header .header-emergency>span{display:flex;align-items:center;gap:8px}.site-header .header-emergency small{margin:0;font-size:11px}}
@media(prefers-reduced-motion:reduce){.site-header .arsh-menu-panel,.drawer-links .dsub,.drawer-links .dacc-arrow,.drawer-links .dacc-arrow svg{transition:none}}
`.replaceAll(".site-header", "#arsh-site-header");
