import fs from 'fs/promises';
import zlib from 'zlib';

export async function loadImage(path) {
  const buf = await fs.readFile(path);
  if (!buf || buf.length === 0) throw new Error('empty image');
  return buf;
}

export function convertToWebP(buffer) {
  // Simulated conversion: prepend small header and mark as webp
  const header = Buffer.from('WEBP');
  return Buffer.concat([header, buffer]);
}

export function compressBuffer(buffer, quality = 75) {
  // Simulated lossy compression: deflate then optionally slice depending on quality
  const deflated = zlib.deflateSync(buffer);
  // Simulate quality by slicing more for lower quality
  const keep = Math.max(1, Math.floor(deflated.length * (quality / 100)));
  return deflated.slice(0, keep);
}

export async function writeSidecarJson(outPath, meta) {
  const jsonPath = `${outPath}.json`;
  await fs.writeFile(jsonPath, JSON.stringify(meta, null, 2), 'utf8');
  return jsonPath;
}
