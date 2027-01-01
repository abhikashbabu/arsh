// Keep room beside the content on laptops as well as larger desktop screens.
export const responsivePageSpacingCss = `
@media(min-width:992px){
  html:root{--site-content-inset:clamp(40px,5vw,80px)}
  body .source-page .wrap,
  body .doctor-profile-page .wrap,
  body .doctor-profile-page .dp-main,
  body .api-content-page .wrap,
  body .api-content-page .container{
    width:calc(100% - var(--site-content-inset) - var(--site-content-inset));
    margin-inline:auto;
  }
}
`;

export const backToTopCss = `
#arsh-back-to-top{position:fixed;right:20px;bottom:24px;z-index:1025;display:grid;place-items:center;width:42px;height:42px;padding:0;border:1px solid rgba(255,255,255,.7);border-radius:50%;background:#073d78;color:#fff;box-shadow:0 4px 16px rgba(7,61,120,.24);cursor:pointer;transition:background .2s,transform .2s}
#arsh-back-to-top:hover{background:#d7192e;transform:translateY(-3px)}
#arsh-back-to-top:focus-visible{outline:3px solid #d7192e;outline-offset:3px}
@media(max-width:767.98px){#arsh-back-to-top{right:14px;bottom:calc(82px + env(safe-area-inset-bottom,0px));width:40px;height:40px}}
@media(prefers-reduced-motion:reduce){#arsh-back-to-top{transition:none}}
`;

export const languageSwitcherCss = `
#arsh-language-toggle[hidden]{display:none!important}
#arsh-language-toggle{position:fixed;right:12px;top:calc(var(--header-h,94px) + 8px);z-index:1060;display:grid;grid-template-columns:1fr 1fr;gap:3px;width:140px;padding:4px;border:1px solid #dce9f4;border-top:3px solid #d7192e;border-radius:12px;background:#fff;box-shadow:0 4px 18px rgba(7,61,120,.15);font:700 12px/1.5 'DM Sans','Noto Sans Devanagari',sans-serif}
#arsh-language-toggle button{display:grid;place-items:center;min-width:0;min-height:38px;border:0;border-radius:7px;padding:5px 3px;background:transparent;color:#073d78;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
#arsh-language-toggle button[aria-pressed="true"]{background:#305293;color:#fff}
#arsh-language-toggle button:hover{background:#edf2fa;color:#073d78}
#arsh-language-toggle button[aria-pressed="true"]:hover{background:#244276;color:#fff}
#arsh-language-toggle button:focus-visible{outline:2px solid #d7192e;outline-offset:1px}
@media(max-width:767.98px){
 #arsh-site-header>#arsh-language-toggle{display:none}
 .drawer-language{flex:none;box-sizing:border-box;margin:12px 16px 8px;padding:12px;border:1px solid #dce9f4;border-radius:14px;background:#f4f8fc}
 .drawer-language-label{display:flex;align-items:center;gap:8px;margin-bottom:9px;color:#073d78;font:600 13px/1.5 'DM Sans','Noto Sans Devanagari',sans-serif}
 .drawer-language-label>i{font-size:17px}
 .drawer-language #arsh-language-toggle{position:static;display:grid;box-sizing:border-box;width:100%;margin:0;padding:3px;gap:4px;border:1px solid #dce9f4;border-radius:10px;box-shadow:none;background:#fff}
 .drawer-language #arsh-language-toggle button{min-height:40px;padding:6px 8px;font-size:13px}
}
@media(prefers-reduced-motion:reduce){#arsh-language-toggle button{transition:none}}
`;
