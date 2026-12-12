'use strict';
const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.resolve(__dirname, '..');
const icons = require('../lib/icons');
const dots = [['umido', '#8B5A2B'], ['plastica', '#EAB308'], ['carta', '#2563EB'], ['vetro', '#16A34A'], ['indifferenziato', '#6B7280']];
const html = `<!DOCTYPE html><html><body style="margin:0;width:1000px;height:700px;background:linear-gradient(135deg,#15803D,#16A34A 55%,#4ADE80);font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#fff;position:relative;overflow:hidden">
<div style="position:absolute;left:70px;top:150px;width:260px;height:260px;color:#fff">${icons.svg('indifferenziato').replace('<svg ', '<svg style="width:260px;height:260px;stroke-width:1.4" ')}</div>
<div style="position:absolute;left:400px;top:170px;font-size:84px;font-weight:800;line-height:1.02;letter-spacing:-1px">Raccolta<br>Differenziata</div>
<div style="position:absolute;left:404px;top:392px;font-size:34px;font-weight:500;opacity:.92">Calendario settimanale · widget · Flow</div>
<div style="position:absolute;left:404px;top:470px;display:flex;gap:18px">${dots.map(([k, c]) => `<div style="width:84px;height:84px;border-radius:50%;background:${c};border:5px solid rgba(255,255,255,.9);display:flex;align-items:center;justify-content:center;color:${k === 'plastica' ? '#1c1c1e' : '#fff'}"><div style="width:44px;height:44px">${icons.svg(k).replace('<svg ', '<svg style="width:44px;height:44px" ')}</div></div>`).join('')}</div>
</body></html>`;
fs.writeFileSync('/tmp/rd-store.html', html);
execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1000,700', '--virtual-time-budget=2000', '--screenshot=' + path.join(root, 'assets/images/xlarge.png'), 'file:///tmp/rd-store.html'], { stdio: 'ignore' });
execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('${root}/assets/images/xlarge.png').convert('RGB')
im.resize((500,350), Image.LANCZOS).save('${root}/assets/images/large.png')
im.resize((250,175), Image.LANCZOS).save('${root}/assets/images/small.png')
`]);
console.log('store images written');
