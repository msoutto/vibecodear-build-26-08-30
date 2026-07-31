#!/usr/bin/env node
import {processFolder} from './lib/processor';

function parseArgs() {
  const argv = process.argv.slice(2);
  const out: any = {concurrency: 2, out: './out'};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' && argv[i+1]) { out.input = argv[++i]; }
    else if (a === '--concurrency' && argv[i+1]) { out.concurrency = Number(argv[++i]); }
    else if (a === '--out' && argv[i+1]) { out.out = argv[++i]; }
    else if (a === '--help') { printHelp(); process.exit(0); }
  }
  return out;
}

function printHelp() {
  console.log(`Usage: vibepipe --input <folder> [--concurrency <n>] [--out <folder>]

Flags:
  --input <folder>       Required. Folder containing JPG/PNG images
  --concurrency <n>      Optional. Number of parallel workers (default 2)
  --out <folder>         Optional. Output folder (default ./out)
`);
}

async function main() {
  const args = parseArgs();
  if (!args.input) {
    console.error('Error: --input <folder> is required');
    printHelp();
    process.exit(1);
  }
  const concurrency = Number.isFinite(Number(args.concurrency)) ? Number(args.concurrency) : 2;
  console.log(`Processing input=${args.input} out=${args.out} concurrency=${concurrency}`);
  try {
    const res = await processFolder(args.input, args.out, concurrency);
    console.log(`Done. succeeded=${res.success.length} failed=${res.failed.length}`);
    if (res.failed.length > 0) {
      console.log(`See ${args.out}/failed.json for details`);
      process.exitCode = 2;
    }
  } catch (err:any) {
    console.error('Fatal error:', err && err.message ? err.message : err);
    process.exit(1);
  }
}

main();
