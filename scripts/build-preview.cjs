const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.resolve(__dirname, '../public');
const read = name => fs.readFileSync(path.join(publicDir, name), 'utf8');
const source = read('index.html');
const collageURI = read('gallery-collage.svg').match(/href="(data:image\/png;base64,[^"]+)"/)[1];
const maskURI = 'data:image/png;base64,' + fs.readFileSync(path.join(publicDir,'gallery-cutout.png')).toString('base64');
const css = read('botanical.css')
  .replace("url('gallery-collage.svg')", `url('${collageURI}')`)
  .replace("url('gallery-cutout.png')", `url('${maskURI}')`);
const scripts = [];
const page = source
  .replace('<link rel="stylesheet" href="theme.css">', `<style>\n${read('theme.css')}</style>`)
  .replace('<link rel="stylesheet" href="botanical.css">', `<style>\n${css}</style>`)
  .replace(/<script defer src="([^"]+)"><\/script>/g, (_, name) => {
    scripts.push(`<script>\n${read(name)}</script>`);
    return '';
  })
  .replace('<body data-view="flower">', '<body data-view="flower" data-standalone>')
  .replace('</body>', `\n${scripts.join('\n')}\n</body>`);

for (const name of ['preview.html', 'preview_fixed.html', 'preview_loop.html']) {
  fs.writeFileSync(path.join(publicDir, name), page);
}
