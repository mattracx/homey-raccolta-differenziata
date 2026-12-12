'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'lib/icons.js');
for (const dst of ['widgets/raccolta-differenziata/public/icons.js', 'settings/icons.js']) {
  fs.copyFileSync(src, path.join(root, dst));
  console.log('synced', dst);
}
