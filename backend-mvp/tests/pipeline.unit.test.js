import fs from 'fs/promises';
import path from 'path';
import { loadImage, convertToWebP, compressBuffer, writeSidecarJson } from '../src/pipeline.js';
import { retry } from '../src/retry.js';

const TMP = path.resolve('./backend-mvp/tests/tmp');

beforeAll(async () => {
  await fs.rm(TMP, { recursive: true, force: true });
  await fs.mkdir(TMP, { recursive: true });
  await fs.writeFile(path.join(TMP, 'a.img'), Buffer.from('AAAA'.repeat(1024)));
});

afterAll(async () => {
  await fs.rm(TMP, { recursive: true, force: true });
});

test('loadImage reads file', async () => {
  const buf = await loadImage(path.join(TMP, 'a.img'));
  expect(buf.length).toBeGreaterThan(0);
});

test('convertToWebP prepends header', () => {
  const inBuf = Buffer.from('hello');
  const out = convertToWebP(inBuf);
  expect(out.slice(0,4).toString()).toBe('WEBP');
});

test('compressBuffer reduces size depending on quality', () => {
  const buf = Buffer.from('A'.repeat(1000));
  const high = compressBuffer(buf, 90);
  const low = compressBuffer(buf, 30);
  expect(low.length).toBeLessThanOrEqual(high.length);
});

test('writeSidecarJson writes json file', async () => {
  const outPath = path.join(TMP, 'out.img');
  const meta = { foo: 'bar' };
  const jsonPath = await writeSidecarJson(outPath, meta);
  const content = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
  expect(content.foo).toBe('bar');
});

test('retry succeeds after transient failures and logs', async () => {
  let calls = 0;
  const makeSpy = () => { const calls = []; const fn = (...args) => { calls.push(args); }; fn.calls = calls; fn.called = () => calls.length > 0; return fn; };
  const logger = { warn: makeSpy(), error: makeSpy() };
  const res = await retry(async () => {
    calls++;
    if (calls < 3) throw new Error('fail');
    return 'ok';
  }, 5, 10, logger);
  expect(res).toBe('ok');
  expect(logger.warn.called()).toBe(true);
});

test('retry eventually throws and logs error', async () => {
  const makeSpy = () => { const calls = []; const fn = (...args) => { calls.push(args); }; fn.calls = calls; fn.called = () => calls.length > 0; return fn; };
  const logger = { warn: makeSpy(), error: makeSpy() };
  await expect(retry(async () => { throw new Error('bad'); }, 2, 1, logger)).rejects.toThrow('bad');
  expect(logger.error.called()).toBe(true);
});
