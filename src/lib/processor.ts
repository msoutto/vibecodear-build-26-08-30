import fs from 'fs/promises';
import path from 'path';

let sharpModule: any = undefined;
function getSharp() {
  if (sharpModule !== undefined) return sharpModule;
  try {
    sharpModule = require('sharp');
  } catch (e) {
    sharpModule = null;
  }
  return sharpModule;
}

export interface ProcessResult {
  input: string;
  output: string;
  width: number;
  height: number;
  steps: string[];
}

export async function convertBufferToWebp(buffer: Buffer, quality = 80): Promise<{data: Buffer; info: any}> {
  const sharp = getSharp();
  if (!sharp) throw new Error('sharp module not available');
  const image = sharp(buffer, {limitInputPixels: false});
  const webp = image.webp({quality, effort: 6});
  const {data, info} = await webp.toBuffer({resolveWithObject: true});
  return {data, info};
}

async function writeSidecar(outPath: string, origName: string, width: number, height: number, steps: string[]) {
  const sidecar = {
    orig_name: origName,
    width,
    height,
    steps,
    timestamp: new Date().toISOString(),
  };
  await fs.writeFile(outPath, JSON.stringify(sidecar, null, 2), 'utf-8');
}

export async function processImageFile(filePath: string, outDir: string, maxRetries = 2): Promise<ProcessResult> {
  const sharp = getSharp();
  if (!sharp) throw new Error('sharp module not available');

  const basename = path.basename(filePath, path.extname(filePath));
  const outWebp = path.join(outDir, `${basename}.webp`);
  const outJson = path.join(outDir, `${basename}.json`);

  let attempts = 0;
  let lastErr: any = null;
  while (attempts <= maxRetries) {
    try {
      const inputBuf = await fs.readFile(filePath);
      const image = sharp(inputBuf, {limitInputPixels: false});
      const metadata = await image.metadata();
      const {data, info} = await convertBufferToWebp(inputBuf);
      await fs.mkdir(outDir, {recursive: true});
      await fs.writeFile(outWebp, data);
      await writeSidecar(outJson, path.basename(filePath), metadata.width || info.width || 0, metadata.height || info.height || 0, [
        'read',
        'convert:webp',
        'compress',
      ]);
      return {
        input: filePath,
        output: outWebp,
        width: metadata.width || info.width || 0,
        height: metadata.height || info.height || 0,
        steps: ['read', 'convert:webp', 'compress'],
      };
    } catch (err) {
      lastErr = err;
      attempts += 1;
      if (attempts > maxRetries) break;
    }
  }
  throw lastErr;
}

export async function processFolder(inputDir: string, outDir: string, concurrency = 2): Promise<{success: ProcessResult[]; failed: {file: string; error: string}[]}> {
  const entries = await fs.readdir(inputDir, {withFileTypes: true});
  const files = entries.filter(e => e.isFile()).map(e => path.join(inputDir, e.name));
  const imageFiles = files.filter(f => /\.(jpe?g|png)$/i.test(f));

  const success: ProcessResult[] = [];
  const failed: {file: string; error: string}[] = [];

  let idx = 0;
  async function worker() {
    while (true) {
      const i = idx++;
      if (i >= imageFiles.length) return;
      const file = imageFiles[i];
      try {
        const res = await processImageFile(file, outDir, 2);
        success.push(res);
      } catch (err: any) {
        failed.push({file, error: String(err && err.message ? err.message : err)});
      }
    }
  }

  const workers = Array.from({length: Math.max(1, concurrency)}, () => worker());
  await Promise.all(workers);

  // write failed.json
  if (failed.length > 0) {
    await fs.writeFile(path.join(outDir, 'failed.json'), JSON.stringify(failed, null, 2), 'utf-8');
  }

  return {success, failed};
}
