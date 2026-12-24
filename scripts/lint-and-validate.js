/**
 * MyLife 360 — Static Analyzer, Asset Verifier & Secret Leak Scanner
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

let errors = 0;
function fail(msg) {
  console.error(`[LINT ERROR] ${msg}`);
  errors += 1;
}

// 1. Validate required JSON files
for (const jsonRel of ['package.json', 'capacitor.config.json', 'manifest.webmanifest', 'data/discover-feed.json']) {
  const full = path.join(root, jsonRel);
  if (!fs.existsSync(full)) {
    fail(`Missing required JSON file: ${jsonRel}`);
    continue;
  }
  try {
    JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${jsonRel}: ${err.message}`);
  }
}

// 2. Verify all Service Worker precached assets exist
const swText = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const assetMatches = swText.match(/'\.\/[^']+'/g) || [];
for (const raw of assetMatches) {
  const cleaned = raw.slice(3, -1); // strip './' and trailing "'"
  if (!cleaned) continue;
  const target = path.join(root, cleaned);
  if (!fs.existsSync(target)) {
    fail(`Service Worker precache target missing on disk: ./${cleaned}`);
  }
}

// 3. Scan JS/HTML files for syntax & accidental hardcoded secrets
const secretPatterns = [
  { name: 'Google API Key', regex: /AIzaSy[A-Za-z0-9_-]{33}/ },
  { name: 'Private Key Header', regex: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/ }
];

function walkJsFiles(dir) {
  const list = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'android', 'www'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) list.push(...walkJsFiles(p));
    else if (ent.name.endsWith('.js') || ent.name.endsWith('.html')) list.push(p);
  }
  return list;
}

for (const file of walkJsFiles(root)) {
  const rel = path.relative(root, file);
  const content = fs.readFileSync(file, 'utf8');
  for (const pat of secretPatterns) {
    if (pat.regex.test(content)) {
      fail(`Potential hardcoded ${pat.name} detected in ${rel}`);
    }
  }
  if (file.endsWith('.js') && typeof vm.SourceTextModule === 'function') {
    try {
      new vm.SourceTextModule(content, { identifier: rel });
    } catch (err) {
      fail(`Syntax error in ${rel}: ${err.message}`);
    }
  }
}

if (errors > 0) {
  console.error(`Static analysis failed with ${errors} error(s).`);
  process.exit(1);
}

console.log('Static analysis passed: JSON schemas, Service Worker assets, and secret checks OK.');
