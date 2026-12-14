# Model B feedback (2026-12-14)

Received from the user. Answer to the same prompt as Model A
(`frontier-review-prompt.md`). The full text, as given, is in
`model-b-review-full.md`; this file keeps its conclusions and proposals.
Model B's scripts and its 184-page run are copied to `bench/out/model-b-rev`
(gitignored).

## Conclusions

- Scan words: of 6,971 missing words on 112 ParseBench scans, 2,434 are
  printed and then removed by the scorer's `$...$` rule, all on paper8col.
  Held back as furniture 773 (1.59 page-points). Misread 952 to 1,938
  (2.02 to 4.03). Unpaired 1,826 to 2,812 (2.77 to 3.86).
- paper8col: 7,486 Markdown tokens for 7,020 reference words; the scorer
  counts 4,612. F1 0.691 as scored, 0.883 with dollar signs neutral.
- Recognizer swaps stay rejected, but they only test lines that Indra read
  under 0.90. 44 of 112 local scans are not English.
- Detector side 2,048 px: +0.74 on 111 scans without orientedtex, 27 up and
  27 down. Model B: file orientedtex as an Indra defect; no reason to adopt
  the larger side.
- Headers: no block feature separates ParseBench from DocParsingBench, except
  mid-page blocks and blocks of four lines or more.
- No block class gains when dropped. No page prints text twice by error.
- One-character words cost 17.5 on ParseBench; dropping them costs 24.3 on
  the other sets.
- Line recovery (an Indra line that Paddle drops under 0.5 confidence):
  +0.05 on 53 scans at best, 0 on 115 controls.

## Proposals

| # | Change | Measured | Expected | Test |
|---|---|---|---|---|
| 1 | Indra-route page goes to fusion when Paddle layout finds a held-back figure with text | dev +0.41, heldout +0.02, PB −0.02, DPB −0.04 (one page holds 0.38) | +0.7 (low) | layout on 502 Indra-route pages, 1–2 h |
| 2 | Print a furniture block outside the top and bottom 10% | PB +0.34, DPB +0.27 (8 up, 27 down), dev +0.06, heldout −0.01 | +0.3 | real reader, 1 h |
| 3 | Equation number moves into its formula as `\tag{}` | DPB +0.24, dev +0.12, heldout −0.02 | +0.15 | with 2 |
| 4 | Contrast normalization on degraded scans | not run | 0 to +0.4 | 20 scans, 30 min |
| 5 | Stamp and seal text | not run | unknown | tag 20 scans, 30 min |

Skip: tiles, line recovery, a one-character filter, diacritics, `$` read as `S`.

## Scorer and evaluation risks

1. Local ParseBench images (pdftoppm -r 200, JPEG q90) differ from the site's.
   A local 1.0.0 run matches the published Markdown on 18 of 40 PB sample
   pages, against 34 of 35 for DPB.
2. One literal `$` can move a page by 0.4 or more. Report each comparison as
   scored and with signs neutral.
3. 1.1.0 leads Unlimited-OCR-2 by +1.63 on the 122 sample pages outside the
   sealed half; the deficit is on pages with no published output.
4. Single-page gains may be absent from the site.

## Checked against the saved runs (2026-12-14)

- Proposal 2 rerun with Model B's script: band 0.10 gives the same sums
  (PB +0.34, DPB +0.27, dev +0.06, heldout −0.01) but other page counts:
  PB 26 up / 1 down against its 19 / 0, DPB 9 / 41 against its 8 / 27.
  Rejected: the halves disagree in sign, and DPB's sum comes from 9 pages.
- Proposal 3 adopted, scored with the real function on saved fused pages:
  DPB +0.200 (19 up, 0 down), dev +0.050, heldout −0.027, orig −0.007.
  A formula with two numbers keeps them as text, which costs 0.04 of
  Model B's +0.24 on DPB (bench/RESULTS.md, "Equation numbers").
- Glued words: Model B's count gives PB +0.93, dev +0.26, DPB +0.26,
  heldout +0.16, orig +0.14 (total 1.75). Our earlier oracle gave PB +0.93,
  dev +0.41, DPB +0.29, heldout +0.19, orig +0.14 (total 1.96). Model B
  counts only words of 4 letters or more and parts of 2 letters or more.
  PB's +0.93 holds 0.28 on two pages (norman +0.153, strikeUnderline
  +0.127). Model B also counts the opposite error, a reference word printed
  as two output words: PB +0.30, dev +0.45, DPB +0.33, heldout +0.24,
  orig +0.16 (total 1.48). A rule that prefers the split reading can lose
  on that second count.
- Proposal 4 (contrast) rejected: stretch -0.09, gray -0.14, stretch with
  gamma -1.50 on the 20 scans; clean scans unchanged.
- Line recovery on the 11 straightened scans that Model B's test left out:
  +0.026 (one page), controls -0.04. Model B's "skip" holds.
- Proposal 1 (figure gate) on all 502 local Indra-route pages, read as
  routed and forced through fusion on the Mac (bench/out/figgate). Gate
  "held-back figure text >= 5 words": dev +0.59 (7 pages, 4 up 1 down),
  heldout +0.17 (4, 3 up 0 down), PB +0.01, DPB -0.10, orig 0; +1.01 at
  site counts. `PPT_B14_Claeys` holds +0.38; without it +0.46. The same
  gate on layout boxes and Indra's lines alone: +0.97. Fusing every
  Indra-route page instead: -0.89. Cost: Paddle up to its layout takes
  about 480 ms a page on the Mac's CPU; Indra-route pages take 15.6% of
  all page time, so 0.156 x 480 / 994 = +7.5% in all.
