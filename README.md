# VibeCodear Image Pipeline (MVP)

CLI to convert JPG/PNG images to WebP and compress them, writing outputs to ./out and a sidecar JSON per image.

Requirements: Node 18+, npm install required native sharp binaries.

Quickstart:

1. npm install
2. npm run cli -- --input ./some-images --out ./out --concurrency 2

Run unit tests: npm test
Run integration (sample set validation): npm run integration

Outputs: for each image input.jpg -> out/input.webp and out/input.json. Failures are recorded to out/failed.json.
