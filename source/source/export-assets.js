// Pulls every animation and icon out of ../simple.html into ../assets. Run after build.js: node export-assets.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'assets'), safe = s => s.replace(/<\/script/gi, '<\\/script');
for (const d of ['animations', 'icons']) fs.mkdirSync(path.join(out, d), { recursive: true });
const html = fs.readFileSync(path.join(root, 'simple.html'), 'utf8');
const line = html.split('\n').find(l => l.trim().startsWith('var ART = ')).trim();
const ART = JSON.parse(line.slice(10, -1));
const A = [['plug', '1_plug_in', 'Top of the page'], ['drop', '2_download', 'Step 1, Download and open'], ['allow', '3_allow', 'Step 2, Allow and install'], ['wake', '4_turn_on', 'Step 3, Turn it on']];
const I = [['down', 'download', 'Download buttons and the message after tapping'], ['chev', 'chevron-down', 'Fold-out questions'], ['x', 'close', 'It never reads'], ['phone', 'phone', 'Whether a call is showing, and the iPhone note'], ['mic', 'microphone', 'Call audio'], ['user', 'person', 'The name on the call screen'], ['vol', 'volume', 'Volume buttons'], ['time', 'clock', 'The call timer'], ['book', 'contacts', 'The caller’s number']];
const used = [...new Set([...html.matchAll(/href="#i-(\w+)"/g)].map(m => m[1]))], miss = used.filter(u => !I.some(i => i[0] === u));
if (miss.length || Object.keys(ART).length !== A.length) throw new Error('Not listed: ' + miss);

const anims = A.map(([k, f, where]) => {
  const a = ART[k]; fs.writeFileSync(path.join(out, 'animations', f + '.json'), JSON.stringify(a.data));
  return { file: f + '.json', where, width: a.data.w, height: a.data.h, fps: a.data.fr, frames: a.data.op, loop: [a.from, a.to], still: a.still };
});
const icons = I.map(([k, f, where]) => {
  const body = html.match(new RegExp(`<symbol id="i-${k}"[^>]*>(.*?)</symbol>`))[1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#17181a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  fs.writeFileSync(path.join(out, 'icons', f + '.svg'), svg + '\n'); return { file: f + '.svg', where, svg };
});
fs.copyFileSync(path.join(__dirname, 'icon.png'), path.join(out, 'icons', 'app-icon.png'));
const png = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'icon.png')).toString('base64');

fs.writeFileSync(path.join(out, 'animations.json'), JSON.stringify({ note: 'Play from frame 0 once, then repeat the loop range. Show the still frame when reduced motion is on.', animations: anims }, null, 1));
fs.writeFileSync(path.join(out, 'README.md'), `# Website animations and icons

## Animations (Lottie JSON, 60 fps)

| File | Where it is used | Loop frames | Still frame |
|---|---|---|---|
${anims.map(a => `| ${a.file} | ${a.where} | ${a.loop[0]} to ${a.loop[1]} | ${a.still} |`).join('\n')}

Play each file from the start once, then repeat only the loop frames.

## Icons (SVG, 24 by 24, 2 px line)

| File | Where it is used |
|---|---|
${icons.map(i => `| ${i.file} | ${i.where} |`).join('\n')}
| app-icon.png | Header, closing card and browser tab (224 by 224) |
`);

const player = fs.readFileSync(path.join(__dirname, 'vendor', 'lottie_light.min.js'), 'utf8');
fs.writeFileSync(path.join(out, 'preview.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website animations and icons</title><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#17181a;font:400 16px/1.5 "Google Sans Flex","Google Sans",system-ui,"Segoe UI",sans-serif}
main{max-width:1080px;margin:0 auto;padding:48px 20px 80px}h1{font-size:32px;line-height:1.2;margin:0 0 32px;font-weight:600;letter-spacing:-.02em}h2{font-size:22px;margin:56px 0 20px;font-weight:600}h2.first{margin-top:0}
.a{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:36px 24px}.s{border-radius:32px;overflow:hidden;background:#f0f0ec}
.i{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:28px 24px}.i>div{display:flex;gap:16px;align-items:center}
.t{width:56px;height:56px;border-radius:50%;background:#f0f0ec;display:grid;place-items:center;flex:none}.i img{width:56px;height:56px;border-radius:15px;flex:none}
b{display:block;font-weight:600;overflow-wrap:anywhere}.a b{margin-top:14px}span{color:#5e6066;font-size:14px;line-height:1.4;display:block}
</style></head><body><main><h1>Website animations and icons</h1>
<h2 class="first">Animations</h2><div class="a">${anims.map((a, i) => `<div><div class="s" style="aspect-ratio:${a.width}/${a.height}" data-i="${i}"></div><b>${a.file}</b><span>${a.where}</span></div>`).join('')}</div>
<h2>Icons</h2><div class="i"><div><img src="${png}" alt=""><div><b>app-icon.png</b><span>Header, closing card and browser tab</span></div></div>${icons.map(i => `<div><div class="t">${i.svg}</div><div><b>${i.file}</b><span>${i.where}</span></div></div>`).join('')}</div></main>
<script>${safe(player)}</script><script>
var M=${JSON.stringify(anims)},D=${safe(JSON.stringify(A.map(a => ART[a[0]].data)))},still=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-i]').forEach(function(e){var m=M[e.dataset.i],a=lottie.loadAnimation({container:e,renderer:'svg',loop:false,autoplay:!still,animationData:D[e.dataset.i]});
if(still)a.goToAndStop(m.still,true);else a.addEventListener('complete',function(){a.playSegments(m.loop,true)})});
</script></body></html>`);
console.log(anims.map(a => `${a.file} loop ${a.loop} still ${a.still} of ${a.frames}`).join('\n'), '\n' + icons.length + ' svg icons + app icon');
