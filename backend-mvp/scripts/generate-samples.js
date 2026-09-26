import fs from 'fs/promises';
import path from 'path';

const argv = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
const count = Number(argv['--count'] || argv['count'] || 10);
const prefix = argv['--prefix'] || argv['prefix'] || 'sample';
const out = path.resolve('./samples');

async function make() {
  try { await fs.rm(out, { recursive: true, force: true }); } catch (e) {}
  await fs.mkdir(out, { recursive: true });
  for (let i = 0; i < count; i++) {
    // Create highly compressible files: repeated patterns
    const size = 50_000; // 50KB each -> fast for CI
    const chunk = Buffer.from((prefix + '-' + i + '-').repeat(100));
    const buf = Buffer.alloc(size, 0);
    for (let j = 0; j < size; j += chunk.length) {
      chunk.copy(buf, j);
    }
    await fs.writeFile(path.join(out, `${prefix}-${i}.img`), buf);
  }
  console.log('generated', count, 'samples in', out);
}

make().catch(err => { console.error(err); process.exit(1); });
