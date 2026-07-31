import {expect} from 'chai';
let sharp: any;
try { sharp = require('sharp'); } catch (e) { sharp = null; }
import fs from 'fs/promises';
import path from 'path';
import {convertBufferToWebp, processImageFile} from '../../src/lib/processor';

describe('processor unit', () => {
  it('convertBufferToWebp should produce webp buffer and info', async function () {
    if (!sharp) this.skip();
    const img = sharp({create:{width:800,height:600,channels:3,background:{r:200,g:100,b:50}}}).jpeg({quality:90});
    const buf = await img.toBuffer();
    const {data, info} = await convertBufferToWebp(buf, 80);
    expect(data).to.be.instanceof(Buffer);
    expect(info).to.have.property('format');
  });

  it('processImageFile should write webp and json', async function () {
    if (!sharp) this.skip();
    const tmpDir = path.join('tests','tmp','unit');
    await fs.mkdir(tmpDir, {recursive:true});
    const inPath = path.join(tmpDir, 'sample.jpg');
    const img = sharp({create:{width:640,height:480,channels:3,background:{r:10,g:20,b:30}}}).jpeg({quality:90});
    const buf = await img.toBuffer();
    await fs.writeFile(inPath, buf);
    const outDir = path.join(tmpDir, 'out');
    const res = await processImageFile(inPath, outDir, 2);
    expect(res.output).to.match(/sample\.webp$/);
    const webpExists = await fs.stat(res.output);
    expect(webpExists.size).to.be.greaterThan(0);
    const jsonPath = path.join(outDir, 'sample.json');
    const json = JSON.parse(await fs.readFile(jsonPath,'utf-8'));
    expect(json).to.have.property('orig_name', 'sample.jpg');
  });
});
