// Builds ../simple.html from template.html. Run: node build.js
const fs = require('fs'), path = require('path');
const here = f => path.join(__dirname, f), read = f => fs.readFileSync(here(f), 'utf8');
const APK = 'https://caller-id-image.s3.eu-north-1.amazonaws.com/topic_01/CallRecorder-Connector.apk';
const PAGE = 'https://web-helper-page.vercel.app/helper/simple.html';
const icon = 'data:image/png;base64,' + fs.readFileSync(here('icon.png')).toString('base64');

const motion = '../../call-recorder-motion/concepts/';
const info = JSON.parse(read(motion + 'manifest.json')).animations;
const art = file => {
  const m = info.find(a => a.file === file + '.json');
  return { data: JSON.parse(read(motion + 'lottie/' + file + '.json')), from: m.loop[0], to: m.loop[1], still: m.still };
};

// Put the current app icon in the plug animation, in place of the older phone icon
function withIcon(a) {
  const j = a.data, scene = j.assets[0].layers, at = scene.findIndex(l => l.nm === 'Kept side'), side = scene[at];
  const group = side.shapes[0], find = g => g.nm === 'App Kept' ? g : (g.it || []).reduce((r, x) => r || find(x), null);
  const app = find(group), tr = app.it[app.it.length - 1], move = group.it[group.it.length - 1].p;
  app.it = app.it.filter(x => !['Icon phone', 'Record dot', 'Tile'].includes(x.nm));
  const shift = v => [v[0] + tr.p.k[0], v[1] + tr.p.k[1], 0], size = v => [v[0] * 84 / 224, v[1] * 84 / 224, 100];
  const map = (p, f) => p.a ? { a: 1, k: p.k.map(k => ({ ...k, s: f(k.s), ...(k.e ? { e: f(k.e) } : {}) })) } : { a: 0, k: f(p.k) };
  j.assets.push({ id: 'icon', w: 224, h: 224, u: '', p: icon, e: 1 });
  scene.splice(at, 0, { ddd: 0, ty: 2, nm: 'App icon', refId: 'icon', sr: 1, ip: side.ip, op: side.op, st: 0, bm: 0,
    ks: { o: { a: 0, k: 100 }, r: { a: 0, k: 0 }, p: map(move, shift), a: { a: 0, k: [112, 112, 0] }, s: map(tr.s, size) } });
  scene.forEach((l, i) => { l.ind = i + 1; });
  return a;
}
const ART = { plug: withIcon(art('06_plug_in')), drop: art('07_parachute'), allow: art('06b_flip_the_switch'), wake: art('13_wakes_up') };

const safe = s => s.replace(/<\/script/gi, '<\\/script');
const parts = { ICON: icon, APK, PAGE, QRLIB: safe(read('vendor/qrcode.min.js')), LOTTIE: safe(read('vendor/lottie_light.min.js')), ART: safe(JSON.stringify(ART).replace(/Kept/g, 'Main app')) };
const html = read('template.html').replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k]);
fs.writeFileSync(here('../simple.html'), html);
console.log('simple.html', Math.round(html.length / 1024) + ' KB, gzip ' + Math.round(require('zlib').gzipSync(html).length / 1024) + ' KB');
