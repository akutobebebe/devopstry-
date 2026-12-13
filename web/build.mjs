import { cp, rm, readFile, appendFile } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist', { recursive: true, force: true });
await cp('public', 'dist', {recursive: true});
await build({
  entryPoints: ['src/App.jsx'],
  bundle: true,
  minify: true,
  jsx: 'automatic',
  format: 'esm',
  outfile: 'dist/tempo.js'
});
for (const name of ['react','react-dom','scheduler']) {
  const license = await readFile('node_modules/' + name + '/LICENSE', 'utf8');
  await appendFile('dist/credits.txt', '\n' + name + '\n' + license);
}
