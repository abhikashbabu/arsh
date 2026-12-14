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
