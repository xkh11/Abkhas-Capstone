// Exports the falcon characters (frontend/js/characters.js) as standalone editable SVG files.  node design/tools/export_characters.js
const fs = require('fs'), path = require('path');
const { falconVectorSVG: falconSVG } = require('../../frontend/js/characters.js');
const out = path.join(__dirname, '../../frontend/assets/characters');
fs.mkdirSync(out, { recursive: true });
let n = 0;
for (const kind of ['shaheen', 'hurr'])
  for (const crop of ['portrait', 'avatar', 'icon'])
    for (const state of ['idle', 'welcome', 'thinking']) {
      if (crop === 'icon' && state !== 'idle') continue;
      const id = `${kind}-${crop}-${state}`;
      let svg = falconSVG(kind, { crop, state, id: id.replace(/-/g, '') });
      if (state === 'thinking') svg = svg.replace('<defs>', '<style>.f-orbit{animation:o 3.2s linear infinite}@keyframes o{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.f-orbit{animation:none}}</style><defs>');
      fs.writeFileSync(path.join(out, `${id}.svg`), svg.replace('<svg ', '<svg ').trim() + '\n');
      n++;
    }
console.log('wrote', n, 'character SVGs');
