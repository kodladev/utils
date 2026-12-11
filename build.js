import { createBundle } from 'dts-buddy';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.', import.meta.url));
const pkg = JSON.parse(fs.readFileSync(`${dir}/package.json`, 'utf-8'));
// The subpaths `exports` lists (`.`, `./is`, …), so a new one is added in one place only.
const subpaths = Object.keys(pkg.exports);

async function dts() {
  for (const path of subpaths) {
    const name = path === '.' ? 'index' : path.slice(2);
    fs.writeFileSync(`${dir}/${name}.d.ts`, `import './type/index.js';`);
  }
}

async function types() {
  await createBundle({
    project: 'jsconfig.json',
    output: `${dir}/type/index.d.ts`,
    compilerOptions: {
      strict: true,
    },
    // `.` is the package itself, `./is` is `@kodla/utils/is`; each points at the source it exports.
    modules: Object.fromEntries(
      subpaths.map(path => [
        pkg.name + path.slice(1),
        `${dir}/${pkg.exports[path].default.slice(2)}`,
      ])
    ),
  });
}

(async () => {
  await dts();
  await types();
})();
