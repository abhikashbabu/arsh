export const blogStyles = `
.source-page-blog .feat,.source-page-blog .bcard{border-radius:18px;box-shadow:0 8px 28px rgba(7,61,120,.07)}
.source-page-blog .feat .ph,.source-page-blog .bcard .ph,.source-page-blog-detail .bcard .ph{display:block;position:relative;width:100%;height:auto;min-height:0;aspect-ratio:16/9;background:#f7f9fc;overflow:hidden;line-height:0}
.source-page-blog .feat .ph img,.source-page-blog .bcard .ph img,.source-page-blog-detail .bcard .ph img{display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;transform:none}
.source-page-blog .feat>.row{align-items:center}
.source-page-blog .feat .body{display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:clamp(20px,2.5vw,36px);min-width:0}
.source-page-blog .feat .kicker{margin:0;font-size:13px}
.source-page-blog .feat h2{font-size:clamp(20px,1.8vw,28px);line-height:1.6;margin:0;font-weight:700;overflow-wrap:anywhere}
.source-page-blog .feat p{font-size:15px;line-height:1.8;margin:0}
.source-page-blog .feat p:empty,.source-page-blog .bcard p:empty{display:none}
.source-page-blog .feat .btn{margin-top:4px;padding:10px 18px;font-size:14px;box-shadow:none}
.source-page-blog .bcard .body{padding:18px 20px 20px;gap:10px}
.source-page-blog .bcard h3,.source-page-blog-detail .bcard h3{font-size:18px;line-height:1.65;overflow-wrap:anywhere;margin:0}
.source-page-blog .bcard p{font-size:14px;line-height:1.75;margin:0}
.source-page-blog .bmeta{align-items:center;gap:8px 12px;line-height:1.5;margin:0;font-size:12px}
.source-page-blog .bmeta .cat{position:static;display:inline-block;background:#eef5fc;color:#073d78;border-radius:6px;padding:3px 8px;box-shadow:none;font-size:12px;text-transform:capitalize}
.source-page-blog .feat h2 a,.source-page-blog .bcard h3 a,.source-page-blog .read{color:#073d78}
.source-page-blog .read{min-height:36px;padding-top:4px;font-size:14px}
.source-page-blog #featBox:empty,.source-page-blog #grid:empty{display:none}
.source-page-blog #empty{margin-top:20px}
.source-page-blog-detail .post-title{line-height:1.5;overflow-wrap:anywhere}
.source-page-blog-detail .post-hero{height:auto;aspect-ratio:16/9;object-fit:contain;background:#f7f9fc}
.source-page-blog-detail .post-body{overflow-wrap:anywhere}
.source-page-blog-detail .post-body h2,.source-page-blog-detail .post-body h3{line-height:1.6}
@media(max-width:991.98px){.source-page-blog .feat .ph{border-bottom:1px solid #e4edf5}.source-page-blog .feat .body{padding:22px}.source-page-blog .feat h2{font-size:23px}}
@media(max-width:575.98px){.source-page-blog .page-hero{padding-bottom:24px}.source-page-blog .finder-box{margin-top:0;padding:14px;box-shadow:none}.source-page-blog .finder-box .row{row-gap:12px!important}.source-page-blog .feat .body,.source-page-blog .bcard .body{padding:18px;gap:10px}.source-page-blog .feat h2{font-size:20px;line-height:1.65}.source-page-blog .bcard h3{font-size:17px}.source-page-blog .feat p{font-size:14px}.source-page-blog .count{margin:18px 0 14px}.source-page-blog-detail .post-title{font-size:24px;line-height:1.55}}
`;
