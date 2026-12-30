const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
fs.rmSync(out, { recursive:true, force:true });
fs.mkdirSync(out, { recursive:true });
for (const dir of ['js','assets']) fs.cpSync(path.join(root,dir), path.join(out,dir), { recursive:true });
let html = fs.readFileSync(path.join(root,'index.html'),'utf8');
html = html.replace('<body>', '<body data-demo>');
html = html.replace('</head>', '<script>window.AETHEL_STATIC_DEMO = true;</script>\n</head>');
fs.writeFileSync(path.join(out,'index.html'),html);
fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log('Static solo demo built in dist/');

