import {copyFile, mkdir, rm, writeFile} from 'node:fs/promises';
import {dirname, resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
// Deliberate public-artifact list: never copy the repository, test reports or user files.
export const PUBLIC_FILES = Object.freeze([
  'index.html', 'app.js', 'styles.css', 'badges.js', 'mailbox.js', 'plus.js',
  'storage.js', 'formatting.js', 'i18n.js', 'locales.js', 'text.js', 'icon.svg',
  'verify.html', 'verify-page.js', 'verify.css', 'verification.js', 'service.html',
]);

export async function buildPages(destination = join(root, 'dist')) {
  await mkdir(destination, {recursive: true});
  for (const file of PUBLIC_FILES) await copyFile(join(root, 'demo', file), join(destination, file));
  await writeFile(join(destination, '.nojekyll'), '');
  return destination;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const destination = join(root, 'dist');
  await rm(destination, {recursive: true, force: true});
  await buildPages(destination);
  console.log(`Built ${PUBLIC_FILES.length} public demo files in dist/`);
}
