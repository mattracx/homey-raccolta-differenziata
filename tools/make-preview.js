'use strict';
// Renders the widget / settings page with headless Chrome using the real computeState().
// usage: node tools/make-preview.js widget <iso-time> <dark|light> <out.png> [showWeekStrip=true]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const S = require('../lib/schedule');
const root = path.resolve(__dirname, '..');
const [kind, iso, theme, out, strip] = process.argv.slice(2);

let html; let size = '420,900';
if (kind === 'widget') {
  const state = S.computeState({}, new Date(iso), 'Europe/Rome');
  html = fs.readFileSync(path.join(root, 'widgets/raccolta-differenziata/public/index.html'), 'utf8')
    .replace('<script src="icons.js"></script>', `<script>${fs.readFileSync(path.join(root, 'lib/icons.js'), 'utf8')}</script>`)
    .replace('</body>', `<script>
var __STATE=${JSON.stringify(state)};
window.addEventListener('load',function(){onHomeyReady({getSettings:function(){return {showWeekStrip:${strip !== 'false'}};},ready:function(){},setHeight:function(){},api:function(){return Promise.resolve(__STATE);}});});
</script></body>`);
  size = '400,620';
} else {
  html = fs.readFileSync(path.join(root, 'settings/index.html'), 'utf8')
    .replace('<script type="text/javascript" src="/homey.js" data-origin="settings"></script>', '')
    .replace('<script src="icons.js"></script>', `<script>${fs.readFileSync(path.join(root, 'lib/icons.js'), 'utf8')}</script>`)
    .replace('</body>', `<script>
var __K={schedule:${JSON.stringify(S.DEFAULT_SCHEDULE)},customTypes:[{id:'c_x',label:'Ingombranti',color:'#0EA5E9'}],hiddenTypes:['pannolini'],eveningCutoffHour:18};
window.addEventListener('load',function(){onHomeyReady({get:function(k,cb){cb(null,__K[k]);},set:function(k,v,cb){cb(null);},ready:function(){}});});
</script></body>`);
  size = '480,1900';
}
const tmp = `/tmp/rd-preview-${process.pid}.html`;
fs.writeFileSync(tmp, html);
execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
  `--window-size=${size}`, '--virtual-time-budget=3000', `--screenshot=${out}`, `file://${tmp}?preview=1&theme=${theme}`], { stdio: 'ignore' });
fs.unlinkSync(tmp);
if (kind === 'widget') { // trim the empty bottom of the screenshot (keep 14px @2x padding)
  execFileSync('python3', ['-c', `
from PIL import Image
import sys
im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size; bg = im.getpixel((0, h - 1))
last = 0
for y in range(h - 1, -1, -1):
    if any(im.getpixel((x, y)) != bg for x in range(0, w, 2)): last = y; break
im.crop((0, 0, w, min(h, last + 28))).save(sys.argv[1])
`, out]);
}
console.log('wrote', out);
