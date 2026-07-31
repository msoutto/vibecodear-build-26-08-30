import fs from 'fs/promises';
import path from 'path';
let sharp: any;
try { sharp = require('sharp'); } catch (e) { sharp = null; }
import {processFolder} from '../../src/lib/processor';

async function makeSampleImages(dir: string, count = 10) {
  await fs.mkdir(dir, {recursive: true});
  const paths: string[] = [];
  for (let i = 0; i < count; i++) {
    const p = path.join(dir, `img-${i}.jpg`);
    if (!sharp) {
      // create a simple placeholder binary file if sharp isn't available
      const b = Buffer.alloc(1024 * 50, Math.floor(Math.random()*255));
      await fs.writeFile(p, b);
      paths.push(p);
      continue;
    }
    const img = sharp({create:{width:1600,height:1200,channels:3,background:{r:Math.floor(Math.random()*255),g:Math.floor(Math.random()*255),b:Math.floor(Math.random()*255)}}}).jpeg({quality:90});
    const buf = await img.toBuffer();
    await fs.writeFile(p, buf);
    paths.push(p);
  }
  return paths;
}

async function run() {
  const tmpIn = path.join('tests','tmp','integration','in');
  const out = path.join('tests','tmp','integration','out');
  await fs.rm('tests/tmp/integration', {recursive:true, force:true}).catch(()=>{});
  await makeSampleImages(tmpIn, 10);
  if (!sharp) {
    console.log('sharp module not available — skipping integration run (requires native sharp).');
    return;
  }
  const {success, failed} = await processFolder(tmpIn, out, 3);
  console.log(`processed: ${success.length} failed: ${failed.length}`);
  if (failed.length>0) process.exit(2);
  // verify size reduction >=30%
  for (const s of success) {
    const orig = s.input;
    const outp = s.output;
    const origStat = await fs.stat(orig);
    const outStat = await fs.stat(outp);
    const reduction = (origStat.size - outStat.size) / origStat.size;
    console.log(`${path.basename(orig)} -> ${path.basename(outp)} reduction=${(reduction*100).toFixed(1)}%`);
    if (reduction < 0.3) {
      console.error('Reduction below 30% for', orig);
      process.exitCode = 3;
    }
  }
}

run().then(()=>console.log('integration done')).catch(err=>{console.error(err); process.exit(1)});
