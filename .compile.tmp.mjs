import * as sass from 'sass';
import { pathToFileURL } from 'url';
const root = process.cwd();
const importer = { findFileUrl(u) { return u.startsWith('@lucca-front/scss/') ? pathToFileURL(root + '/packages/scss/' + u.slice('@lucca-front/scss/'.length)) : null; } };
for (const c of ['footer', 'pageHeader']) {
  const css = sass.compile(`packages/scss/src/components/${c}/index.scss`, { importers: [importer], loadPaths: ['node_modules'] }).css;
  const out = process.argv[2] + '/' + c + '.css'; (await import('fs')).writeFileSync(out, css); console.log(c, css.length);
}
