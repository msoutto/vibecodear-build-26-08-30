#!/usr/bin/env node
import fs from 'fs/promises';
import path from 'path';
import { loadImage, convertToWebP, compressBuffer, writeSidecarJson } from '../src/pipeline.js';
import { retry } from '../src/retry.js';

const OUT_DIR = './out';

async function ensureOut() {
  try { await fs.mkdir(OUT_DIR); } catch (e) { /* exists */ }
}

async function processFile(filePath) {
  const base = path.basename(filePath);
  const outPath = path.join(OUT_DIR, base + '.webp');
  const buf = await retry(() => loadImage(filePath), 3, 50);
  const webp = convertToWebP(buf);
  const compressed = compressBuffer(webp, 70);
  await fs.writeFile(outPath, compressed);
  const meta = { input: filePath, output: outPath, inputSize: buf.length, outputSize: compressed.length };
  await writeSidecarJson(outPath, meta);
}

async function main() {
  const dir = process.argv[2] || './samples';
  await ensureOut();
  const files = await fs.readdir(dir);
  for (const f of files) {
    const p = path.join(dir, f);
    const stat = await fs.stat(p);
    if (stat.isFile()) {
      try {
        await processFile(p);
        console.log('processed', f);
      } catch (e) {
        console.error('failed', f, e.message);
      }
    }
  }
}

import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) main();
