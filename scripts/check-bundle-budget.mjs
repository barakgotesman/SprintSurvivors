import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Gzipped size ceiling for the JavaScript the menu loads, in kilobytes. */
const MENU_JS_BUDGET_KB = 120;

/**
 * Strings that must never appear in the menu chunk: the engine is loaded lazily, so Three.js
 * and Rapier belong in their own chunks (CLAUDE.md section 4.4).
 */
const FORBIDDEN_IN_MENU = ['WebGLRenderer', 'rapier'];

const DIST = 'dist';

/**
 * Finds the JavaScript files the entry page loads before any lazy import.
 *
 * @returns {string[]} Paths of the entry scripts inside the build output.
 */
function entryScripts() {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  const matches = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)];
  return matches.map((m) => join(DIST, m[1] ?? ''));
}

/**
 * Checks the menu bundle against the size budget and the forbidden-content list.
 *
 * @returns {number} Process exit code: 0 when within budget, 1 otherwise.
 */
function main() {
  try {
    readdirSync(DIST);
  } catch {
    console.error('No dist/ folder. Run "npm run build" first.');
    return 1;
  }
  let failed = false;
  let totalKb = 0;
  for (const file of entryScripts()) {
    const source = readFileSync(file);
    totalKb += gzipSync(source).length / 1024;
    const text = source.toString('utf8');
    for (const word of FORBIDDEN_IN_MENU) {
      if (text.includes(word)) {
        console.error(`Menu chunk ${file} contains "${word}": the engine leaked into the menu.`);
        failed = true;
      }
    }
  }
  const verdict = totalKb <= MENU_JS_BUDGET_KB ? 'ok' : 'OVER BUDGET';
  console.log(
    `Menu JS: ${totalKb.toFixed(1)} KB gzip (budget ${MENU_JS_BUDGET_KB} KB): ${verdict}`,
  );
  return failed || totalKb > MENU_JS_BUDGET_KB ? 1 : 0;
}

process.exit(main());
