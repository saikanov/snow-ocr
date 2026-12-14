# Model A feedback (2026-12-14)

Received from the user. Answer to the prompt in the session scratchpad
(`frontier-review-prompt.md`). Kept as given.

| Priority | Proposal | Expected gain (page-points) | Experiment time | Kill criterion |
|---|---|---|---|---|
| 0 (pre-work) | 5-bucket unread-word attribution script + audit +0.76 M1/GB10 offset | Diagnostic | 1–1.5 h | N/A (gates everything else) |
| 1 | Fix sparse-block.ts (2D cover + minGrowth) + orphan Indra line recovery | +0.8 to +1.8 | 1 h | < +0.4 net across 5 sets or DocParsingBench regression > 0.3 |
| 2 | 2x2 tiled Indra detection (triggered by ink coverage / p25 line height) | +1.2 to +2.5 | 1.5 h | Oracle gain < +1.0 on 40 hard scans/dense pages |
| 3 | Low-confidence standalone 1-char noise filter | +0.5 to +1.2 | 30 min | Recall loss > 0.15 on ODB dev or DocParsingBench |
| 4 | Local contrast normalization / color-channel pass on low-contrast scans & discs | +0.6 to +1.5 | 1 h | < +0.5 on 20 worst scans + ODB colored-disc pages |
| 5 | Recall-aware indraIsEnough + Paddle DBNet uncovered-region fallback | +0.4 to +1.0 | 1 h | Paddle DBNet adds < 3% word recall on 50 hard pages |
| 6 | Relative confidence comparison in fuse-page.ts (paddleConf < partner.conf) | +0.2 to +0.5 | 30 min | No gain on held-out / originals |

## Measured against it so far

- Proposal 2 (tiles): on `pb__text_ocr__paper8col`, Indra on 2x2 tiles
  scored 0.638 against 0.671 whole (3x3 0.592, 4x4 0.649). Painting every
  detected line box white leaves almost no print uncovered (1,553 lines), so
  detection is not what loses that page's words.
- Correction: an earlier note here said the cause was words glued by the
  recognizer. That was wrong. Indra reads the page: 7,715 words line by line
  for 7,020 reference words. The scorer removes text between literal `$`
  signs across lines, and the joined Markdown keeps only 4,411 words. The
  "9.6 characters a word" was 42,548 characters over those 4,411 words, so it
  measured the same removal (confirmed by Model B: F1 0.691 as scored, 0.883
  with dollar signs neutral). Tile scores on this page show where the `$`
  signs fall, not what detection reads.
- Proposal 6 (relative confidence) rejected: -0.26 on 64 scans, 0 with
  the floor kept (bench/RESULTS.md, 2026-12-15).
- Proposal 3 (one-character noise filter): Model B measured that leaving
  one-character words out costs 24.3 page-points on the other four sets.
- Proposal 4 (contrast) rejected: -0.09 to -1.50 on 20 scans.
- Proposal 1 (orphan line recovery) rejected on fused and straightened
  pages: +0.05 and +0.026, controls -0.04.
- Proposal 5 (Paddle detector fallback) rejected: own detector -1.78 on 64 scans; adding its extra words -0.70, controls -0.18 to -0.51.
