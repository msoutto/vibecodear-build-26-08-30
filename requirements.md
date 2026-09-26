Image Processor Agen/
Tech stack: TypeScript
Batch processes images: background removal (FeyNoBg), resize, convert (e.g., JPEG → WebP), compress, and save to an output folder.
Models: lightweight vision + task logic using Phi-2 or similar; FeyNoBg for background removal.

---

1) MVP scope
- Minimal — convert + compress only; skip background removal for MVP to save time.

2) Input / output formats, filenames, metadata
- Accept JPG/PNG; output WebP to ./out with same basename; write sidecar JSON per image with {orig_name, width, height, steps, timestamp}.

3) Performance targets
- CPU target — 5–10 images/min for ≤5MB images.

4) Failure modes & retry policy
- Fail-fast — log and skip; retry up to 2 times; record failures in failed.json.

5) Acceptance criteria / automated tests
- Unit tests for each step; integration test on a sample set (100 images); assert output presence and ≥30% size reduction.

6) Storage & deployment
- Local filesystem output (./out) — fastest for hackathon.

7) API / CLI surface & auth
- CLI tool with flags (process folder, concurrency) — no auth.

8) Dependencies, model sizes & licensing
- Option A: Host lightweight FeyNoBg + Phi-2 small locally (check licenses).
- Option B (Faster): Use hosted inference (Replicate/OpenAI vision endpoints) to avoid local model hosting (costs apply).

9) Resource constraints
- CPU-only, low memory (<4GB) — safest for limited hardware.

10) Timeline & milestones (3-day hackathon)
- Milestone 1 (Day 1): Core pipeline (convert + compress + local output).
- Milestone 2 (Day 2): Add background removal + tests.
- Milestone 3 (Day 3): Add API/demo, polish, and prepare presentation.

11) Roles & ownership
- Solo owner with Squad
- Squad members:
  - 1 backend dev
  - 1 frontend dev
  - 1 AI engineer

12) Success metrics & demo plan
- Demo processes 20 images in <2 minutes; show before/after and size reduction percent.

