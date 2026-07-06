#!/usr/bin/env node
/**
 * Resolve domain member repos from vertical domain/manifest.json.
 * Use instead of flat fleet-wide repo enumeration in fabric deploy scripts.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FABRIC_ROOT = join(__dirname, '../..');
const ECOSYSTEM = resolve(FABRIC_ROOT, '../..');

function loadDomainManifest(domain) {
  const path = join(ECOSYSTEM, domain, 'domain/manifest.json');
  if (!existsSync(path)) {
    console.error(`missing domain manifest: ${path}`);
    process.exit(2);
  }
  return JSON.parse(readFileSync(path, 'utf8'));
}

function main() {
  const domainArg = process.argv.includes('--domain')
    ? process.argv[process.argv.indexOf('--domain') + 1]
    : 'gtcx.infrastructure';
  const manifest = loadDomainManifest(domainArg);
  const members = manifest.members ?? [];
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ domain: manifest.domain ?? domainArg, members }, null, 2));
  } else {
    console.log(`domain ${manifest.domain ?? domainArg}: ${members.join(', ')}`);
  }
}

main();
