const fs = require('node:fs');
const postcss = require('postcss');
const sharp = require('sharp');

const aliases = { 'orthopaedic-department': 'orthopaedics' };
function siteLinks(html) {
  return html.replace(/href="(?:service-pages\/)?arsh-([a-z0-9-]+)\.html(#[^"]*)?"/g, (_, name, hash = '') => {
    if (name === 'homepage-v2') return `href="${hash === '#appointment' ? '/book-appointment' : hash === '#doctors' ? '/doctors' : hash === '#specialities' ? '/specialities' : `/${hash}`}"`;
    if (['about-us', 'international-patients', 'news-media'].includes(name)) return `href="/${name === 'about-us' ? 'about' : name}${hash}"`;
    const section = /^(?:cath-lab|angiography|angioplasty|valvuloplasty|pacemaker|echo-tmt|mri|ct-scan|ultrasound|digital-x-ray|endoscopy|colonoscopy|bronchoscopy|dialysis|arthroscopy|neurosurgery-microscope|orthopaedic-surgery)$/.test(name) ? 'facilities' : 'specialities';
    return `href="/${section}/${aliases[name] || name}${hash}"`;
  }).replace('<a href="#">TheBsocial</a>', '<a href="https://thebsocial.in/" target="_blank" rel="noopener">TheBsocial</a>');
}

function scopedCss(css, slug) {
  const scope = `.source-page-${slug}`, tree = postcss.parse(css);
  const keyframes = new Map();
  tree.walkAtRules(/keyframes$/i, rule => { const name = rule.params.trim(); keyframes.set(name, `${slug}-${name}`); rule.params = `${slug}-${name}`; });
  tree.walkDecls(/^animation(?:-name)?$/, declaration => {
    for (const [name, renamed] of keyframes) declaration.value = declaration.value.replace(new RegExp(`\\b${name}\\b`, 'g'), renamed);
  });
  tree.walkRules(rule => {
    for (let parent = rule.parent; parent; parent = parent.parent) if (parent.type === 'atrule' && /keyframes$/i.test(parent.name)) return;
    // Use the site's shared responsive container instead of the HTML mockup's 1180px width.
    if (rule.selector.trim() === '.wrap') { rule.remove(); return; }
    if (['.ab-visit', '.ip-contact'].includes(rule.selector.trim())) {
      rule.walkDecls(/^(?:width|max-width)$/, declaration => declaration.remove());
    }
    rule.selectors = rule.selectors.map(selector => {
      if (/^(?::root|html|body)(?=[\s.#:[>+~]|$)/.test(selector)) return selector.replace(/^(?::root|html|body)/, scope);
      return `${scope} ${selector}`;
    });
  });
  return `${tree.toString()}\n${scope}{display:block;min-width:0;overflow-x:clip}\n${scope} .wrap:is(.ab-hero-in,.ip-hero-in){padding-inline:1.25rem}\n${scope} section[id]{scroll-margin-top:calc(var(--header-h,94px) + 16px)}\n${scope} .success.is-error{background:#fff0f0;color:#a71e2d}\n${scope} button:disabled{opacity:.65;cursor:wait}\n${scope} :is(a,button,input,select,textarea,summary):focus-visible{outline:3px solid #dd9b39;outline-offset:3px}\n`;
}

async function importPage(slug, source) {
  const html = fs.readFileSync(source, 'utf8');
  let body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)[1]
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<header\b[\s\S]*?<\/header>/i, '')
    .replace(/<div class="mobile-drawer"[\s\S]*?<\/div>/i, '')
    .replace(/<div class="mobile-bar"[\s\S]*?<\/div>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  let imageIndex = 0;
  const images = [...body.matchAll(/<img\b[^>]*src="data:image\/(jpeg|png|webp);base64,([^"]+)"[^>]*>/g)];
  fs.mkdirSync('public/images/information', { recursive: true });
  for (const match of images) {
    const buffer = Buffer.from(match[2], 'base64'), extension = match[1] === 'jpeg' ? 'jpg' : match[1];
    // Leadership portraits are small enough to load ahead of scrolling to them.
    // Encode them once at import time, avoiding full-size originals at runtime.
    const optimized = slug === 'about';
    const output = optimized
      ? await sharp(buffer).rotate().resize({ width: 560, withoutEnlargement: true }).webp({ quality: 80, effort: 6 }).toBuffer()
      : buffer;
    const file = `${slug}-${++imageIndex}.${optimized ? 'webp' : extension}`, metadata = await sharp(output).metadata();
    fs.writeFileSync(`public/images/information/${file}`, output);
    const image = match[0].replace(/src="[^"]+"/, `src="/images/information/${file}"`).replace(/>$/, ` width="${metadata.width}" height="${metadata.height}" loading="${optimized ? 'eager' : 'lazy'}" decoding="async">`);
    body = body.replace(match[0], image);
  }
  body = siteLinks(body).replace('<strong>Patient care</strong>', '<strong>Patient care</strong><p><a href="/about">About ARSH</a></p>');
  body = body.replace('<form id="cbForm">', '<form id="cbForm" method="post" action="/api/ci4/enquiries"><input type="hidden" name="source" value="' + slug + '">')
    .replace('<form class="ip-form" id="ipForm">', '<form class="ip-form" id="ipForm" method="post" action="/api/ci4/enquiries">')
    .replace('<label>Full name</label><input required', '<label for="cbName">Full name</label><input id="cbName" name="name" required')
    .replace('<label>Phone number</label><input required', '<label for="cbPhone">Phone number</label><input id="cbPhone" name="phone" required')
    .replace('<label>I need help with</label><select id="cbType">', '<label for="cbType">I need help with</label><select id="cbType" name="reason">')
    .replace(/<div class="success" id="(cbOk|ipOk)"/g, '<div class="success" role="status" aria-live="polite" id="$1"');
  const names = ['name', 'country', 'phone', 'email', 'speciality', 'travel_month', 'message'];
  names.forEach((name, i) => { body = body.replace(`id="n${i + 1}"`, `id="n${i + 1}" name="${name}"`); });
  const data = {
    title: html.match(/<title>([\s\S]*?)<\/title>/i)[1],
    description: html.match(/<meta name="description" content="([^"]*)"/i)?.[1] || '',
    body: body.trim(),
    css: scopedCss([...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(match => match[1]).join('\n'), slug),
    jsonLd: [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1].trim()),
    slug, needsBootstrap: false,
  };
  fs.writeFileSync(`content/${slug}.json`, JSON.stringify(data, null, 2) + '\n');
  console.log(`Imported ${slug}: ${imageIndex} photos, ${data.jsonLd.length} structured data blocks`);
}

async function main() {
  const [about, international] = process.argv.slice(2);
  if (!about || !international) throw new Error('Pass the About Us and International Patients HTML paths.');
  await importPage('about', about);
  await importPage('international-patients', international);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
