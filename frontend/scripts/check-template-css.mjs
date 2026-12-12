// Validate declaration names too: permissive CSS builders can silently drop malformed properties.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const requireNext = createRequire(import.meta.resolve('next/package.json'));
const postcss = requireNext('postcss');
export function validateTemplateCss(source, file = 'template.css') {
  const stylesheet = postcss.parse(source, { from: file });
  stylesheet.walkDecls(declaration => {
    if (!/^(?:--[a-z0-9_-]+|-?[a-z][a-z0-9-]*)$/i.test(declaration.prop)) {
      throw declaration.error(`Invalid CSS property "${declaration.prop}". Color variables belong in values, not property names.`);
    }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = new URL('../components/templates/', import.meta.url);
  const files = readdirSync(directory).filter(file => file.endsWith('.module.css'));
  for (const file of files) validateTemplateCss(readFileSync(new URL(file, directory), 'utf8'), file);
  console.log(`Validated ${files.length} template stylesheets.`);
}
