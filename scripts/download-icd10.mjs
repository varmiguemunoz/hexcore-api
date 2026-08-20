/**
 * Downloads and converts the CMS ICD-10-CM billable codes to JSON.
 * Run this script each October when CMS publishes the new fiscal year dataset.
 *
 * Usage: node scripts/download-icd10.mjs [year]
 * Example: node scripts/download-icd10.mjs 2026
 *
 * Output: src/shared/data/icd10/codes.json
 * Source: https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Publications/ICD10CM/
 */

import { mkdirSync, writeFileSync, readFileSync, openSync, closeSync, rmSync } from 'fs';
import { get } from 'https';
import { execFileSync } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '../src/shared/data/icd10/codes.json');

const year = process.argv[2] || '2026';
if (!/^\d{4}$/.test(year)) {
  console.error('Usage: node scripts/download-icd10.mjs [year]  (year must be 4 digits, e.g. 2026)');
  process.exit(1);
}
const ZIP_URL = `https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Publications/ICD10CM/${year}/icd10cm-Code%20Descriptions-${year}.zip`;
const FILE_IN_ZIP = `icd10cm-codes-${year}.txt`;

console.log(`Downloading ICD-10-CM FY${year} from CDC...`);
console.log(`URL: ${ZIP_URL}`);

async function fetchZip(url, redirectsLeft = 10) {
  if (redirectsLeft === 0) throw new Error('Too many redirects fetching ICD-10 ZIP');
  return new Promise((resolve, reject) => {
    get(url, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode)) {
        if (!res.headers.location) return reject(new Error(`Redirect with no Location header from ${url}`));
        return fetchZip(res.headers.location, redirectsLeft - 1)
          .then(resolve)
          .catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      resolve(res);
    }).on('error', reject);
  });
}

const res = await fetchZip(ZIP_URL);

const tmpZip = `${tmpdir()}/icd10_${year}.zip`;
const tmpTxt = `${tmpdir()}/icd10_codes_${year}.txt`;

const chunks = [];
for await (const chunk of res) chunks.push(chunk);
const zipBuffer = Buffer.concat(chunks);
writeFileSync(tmpZip, zipBuffer);
console.log(`Downloaded ${(zipBuffer.length / 1024 / 1024).toFixed(1)} MB`);

try {
  const outFd = openSync(tmpTxt, 'w');
  execFileSync('unzip', ['-p', tmpZip, FILE_IN_ZIP], { stdio: ['ignore', outFd, 'inherit'] });
  closeSync(outFd);

  const content = readFileSync(tmpTxt, 'utf8');
  const lines = content.split('\n');
  const codes = [];

  for (const line of lines) {
    const trimmed = line.trimEnd();
    if (!trimmed) continue;
    const spaceIdx = trimmed.search(/\s/);
    if (spaceIdx < 2) continue;
    const code = trimmed.slice(0, spaceIdx);
    const description = trimmed.slice(spaceIdx).trim();
    if (code && description) codes.push({ code, description });
  }

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(codes));
  console.log(`✓ Written ${codes.length} codes to ${OUTPUT_PATH}`);
  console.log(`  File size: ${(readFileSync(OUTPUT_PATH).length / 1024 / 1024).toFixed(1)} MB`);
} finally {
  for (const f of [tmpZip, tmpTxt]) {
    try {
      rmSync(f);
    } catch {}
  }
}
