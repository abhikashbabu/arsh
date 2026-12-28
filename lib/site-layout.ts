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
