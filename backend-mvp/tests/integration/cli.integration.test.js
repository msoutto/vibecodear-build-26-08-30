import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
const execp = promisify(exec);

const ROOT = path.resolve('.');
const SAMPLES = path.join(ROOT, 'samples');
const OUT = path.join(process.cwd(), 'out');

beforeAll(async () => {
  // Skip integration if env variable set
  if (process.env.SKIP_INTEGRATION === 'true' || process.env.SKIP_INTEGRATION === '1') {
    console.warn('SKIP_INTEGRATION set; skipping integration tests');
    return;
  }
  // generate samples
  await execp(`${process.execPath} ${path.join(ROOT, 'scripts', 'generate-samples.js')}`);
  // ensure out is clean
  await fs.rm(OUT, { recursive: true, force: true });
});

afterAll(async () => {
  if (process.env.SKIP_INTEGRATION === 'true' || process.env.SKIP_INTEGRATION === '1') return;
  await fs.rm(OUT, { recursive: true, force: true });
});

test('cli processes samples and writes sidecars with size reduction', async () => {
  if (process.env.SKIP_INTEGRATION === 'true' || process.env.SKIP_INTEGRATION === '1') return;
  await execp(`${process.execPath} ${path.join(ROOT, 'bin', 'cli.js')} ${path.join(ROOT, 'samples')}`);
  const files = await fs.readdir(SAMPLES);
  expect(files.length).toBeGreaterThanOrEqual(1);
  const outFiles = await fs.readdir(OUT);
  // expect at least as many outputs as inputs
  expect(outFiles.length).toBeGreaterThanOrEqual(files.length);

  for (const f of files.slice(0, 10)) {
    const outName = f + '.webp';
    const outPath = path.join(OUT, outName);
    const sidecar = outPath + '.json';
    const sexists = await fs.stat(sidecar).then(() => true).catch(() => false);
    expect(sexists).toBe(true);
    const meta = JSON.parse(await fs.readFile(sidecar, 'utf8'));
    expect(meta.input).toContain('samples');
    expect(meta.outputSize).toBeGreaterThan(0);
    // assert reduction >=30% when possible: compare sizes
    if (meta.inputSize > 0) {
      const reduction = 1 - (meta.outputSize / meta.inputSize);
      expect(reduction).toBeGreaterThanOrEqual(0);
      // for our compressible inputs we expect >=30% reduction
      expect(reduction).toBeGreaterThanOrEqual(0.3);
    }
  }
}, 20000);
