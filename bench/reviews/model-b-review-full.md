# snow-ocr review, 2026-12-14

**The brief's new diagnosis is wrong.** The scans do not lose most of their words to detection. On the 112 ParseBench scans, snow-ocr printed 2,434 of the 6,971 missing words, and the scorer then removed them as `$...$` math. All 2,434 are on `paper8col`. I found no general change worth 3.5 page-points. The proposals in section 3 add up to +1 to +2 (low confidence).

Figures come from the saved 1.1.0 run (`bench/out/nn/r14-*`) and `bench/benchmars-score.ts`. A cause's page-points are the F1 gain, summed over pages, when that cause alone is repaired.

## 1. Conclusions that are wrong or mis-measured

**Scan words (the 12-14 table).** 112 scans, 44,468 reference words, 6,971 missing:

| Part | Words | Share of reference | Page-points | Confidence |
|---|---|---|---|---|
| Printed, then removed by the scorer after a literal `\$` | 2,434 | 5.5% | 0.23, one page | high |
| Held back as furniture | 773 | 1.7% | 1.59 | high |
| Misread: the notebook's quarter-of-letters rule, up to pairing by count | 952 to 1,938 | 2.1% to 4.4% | 2.02 to 4.03 | bounds |
| No output word to pair with | 2,812 down to 1,826 | 6.3% to 4.1% | 3.86 to 2.77 | bounds |

The five pages the brief names:

| Page | Missing | Removed by the scorer | Paired with an extra word | Unpaired |
|---|---|---|---|---|
| `paper8col` | 3,004 | 2,434 | 294 | 276 |
| `012-25` | 401 | 0 | 6 | 391 (the notebook: its reference is longer than the page) |
| `lowq` | 388 | 0 | 358 | 25 |
| `zaposlitve` | 335 | 0 | 150 | 175 |
| `scanbook` | 257 | 0 | 62 | 192 |

- snow-ocr reads `paper8col`. Its Markdown holds 7,486 tokens of 4.6 characters for 7,020 reference words. Seven literal signs pair across the page, so the scorer counts 4,612 words: F1 0.691 as scored, 0.883 with the signs made neutral. The "9.6 characters a word" in `bench/reviews/model-a-feedback.md` is 42,548 characters over the scorer's 4,411 words, so it shows the same pairing. Tile scores on that page measure where the signs fall. The paint-over test holds.
- `lowq` is detected and misread: 1,183 output words for 1,103 reference words.
- The 12-14 table pools words, and the metric averages pages. `paper8col` holds 43% of the missing scan words (3,004 / 6,971) and 0.31 of the scans' 14.47 lost page-points.
- Without `paper8col` and `012-25`, unpaired words are 3.2% to 5.4% of the reference (2.3 to 3.4 page-points on 110 pages), and misreads are 2.2% to 4.5% (2.0 to 4.0). The two are the same size. Neither the 12-12 reading (recognizer) nor the 12-14 reading (detection) holds.

**"Recognizer limit" (12-12).** The 3.2 page-points are the remainder after headers. Nobody measured them as recognizer loss. On the site's 13 sampled scans, Unlimited-OCR-2 leads on recall, 0.971 against 0.920; precision is 0.909 against 0.895. It prints 152 reference words that 1.1.0 lacks: 66 are in held-back blocks and 86 in no block (court stamps, signatures, form marks). Moderate confidence: 13 pages.

**Recognizer swaps.** The rejections stand. With signs neutral, v6-medium is -0.50 and English-only is -0.84. "A limit of the engines available" does not follow from them, for two reasons (high confidence):

- Paddle's recognizer reads the lines Indra scored under 0.90, and fusion replaces a Paddle reading under 0.9 with Indra's (`KEEP_INDRA_MIN_CONFIDENCE`, `PADDLE_MIN_CONFIDENCE`). A swap tests that subset of lines and says little about the recognizer on a whole page.
- 44 of the 112 local scans are not English: French, Spanish, Czech, Polish, Indonesian and others, by reading the references. The site kept such pages; `italian2`, `cramer`, `ger` and `adm` are among its 13 sampled scans. An English-only model must lose there.

**Detector sizes.** "A larger side reads worse on most scans" comes from one page. `orientedtex` falls from 0.92 to 0.00 at both sizes (14 words become 4 to 8). Without it, 2,048 px is +0.74 on 111 scans (27 up, 27 down). File that page as an Indra defect. It gives no reason to adopt the larger side.

**"DocParsingBench is ahead."** True against Unlimited-OCR-2. It loses 24.1 page-points on 379 pages, 17.7 of them precision and 6.8 of those in table words. A page-point gained there counts the same as one on a scan.

**Conclusions I re-tested that hold** (high confidence):

- Headers. I added eight block features: text height against body text, gap to the next block, capitals, URLs, page-number pattern, line count, body words and seven position bands. ParseBench counts 0.6 to 0.9 of the words in each bucket and DocParsingBench under 0.25, except blocks in the middle of the page (0.30 and 0.54, proposal 2) and blocks of four lines or more (0.32, 12 blocks).
- No class of printed block gains across the sets when dropped, DocParsingBench included. One exception: fragments of three letters or fewer outside every layout region (+0.9 on the local sets, from two pages and from equation numbers, which proposal 3 covers).
- No page prints text twice by error. Removing the second copy of each repeated passage loses 6.1 page-points on ParseBench.
- One-character words cost 17.5 page-points on ParseBench, 4.4 of them on scans. Leaving them out costs 6.6 on the development half, 5.5 on held-out and 12.2 on DocParsingBench.

## 2. Telling the causes apart

| Cause | Test on saved outputs | Scans |
|---|---|---|
| Removed by the scorer | missing words inside a `$...$` span that an escaped `\$` opens or closes | 2,434 words, one page |
| Held back by role | missing words in furniture blocks, or in figures with `textIsContent` false | 773 words |
| Misread | missing word paired with an extra word by edit distance | 952 to 1,938 |
| Dropped between Indra and the Markdown | an Indra line whose centre no block covers | needs Indra's lines |
| Not read by Indra | a reference word in no Indra line | needs Indra's lines |
| Reading order | none; the metric counts a bag of words | 0 |
| Printed twice | repeated 8-word runs | 0 |

`.blocks.json` holds no Indra lines, so I ran the 1.1.0 reader on 184 fused pages (64 scans and handwriting, 120 controls) and kept the first Indra reading. One drop exists. ppu-paddle-ocr removes a line that its recognizer reads under 0.5 (`minimumConfidence`, `core/recognition/noise.js`; moderate confidence on the mechanism), and fusion has no fallback to Indra's reading. `cert_of_assistanvce` loses "This instrument was acknowledges before me on..." that way (Indra 0.79). Printing such lines gains +0.05 on 53 scans at best and nothing on 115 controls. That rules out line recovery on the fused route (high confidence: 168 pages that the reader did not turn, flatten or enlarge).

Next check: open the 20 scans with the most unpaired words and tag each word as stamp, handwriting, logo or body text. Paddle's layout has a `seal` label, and snow-ocr holds that text back as a figure.

## 3. Proposals, by gain per hour

| # | Change | Measured | Expected at site counts | Cheapest test | Kill it when |
|---|---|---|---|---|---|
| 1 | An Indra-route page goes to fusion when Paddle's layout finds a held-back figure with text | Offline on the 12-12 samples: development half +0.41 (4 of 25 pages fused), held-out +0.02, ParseBench -0.02, DocParsingBench -0.04; 19 of 130 pages fused | +0.7 (low). The sample gives 0.43 / 45 x 201 - 0.02 / 60 x 277 - 0.04 / 25 x 66 = +1.7, and one page holds 0.38 of the 0.43; 1.7 x the notebook's 0.4 = 0.7 | Layout on the 502 local Indra-route pages, fusion on the gated ones (about 75). 1 to 2 h | OmniDocBench under +0.5, or from one page; ParseBench below -0.1; the layout pass costs over 10% of page time |
| 2 | Print a furniture block that lies outside the top and bottom 10% of the page | Simulated: ParseBench +0.34 (19 up, 0 down), DocParsingBench +0.27 (8 up, 27 down), development half +0.06, held-out -0.01 | +0.3 (0.67 x 0.4) | The real reader on the five sets. 1 h | DocParsingBench below 0, or the two halves disagree in sign |
| 3 | An equation number moves into its formula as `\tag{}` | Simulated: DocParsingBench +0.24 (19 up, 0 down), development half +0.12 (13 up, 13 down), held-out -0.02 | +0.15 (0.38 x 0.4) | Same run as 2 | A set below -0.1 |
| 4 | Contrast normalization before recognition on degraded scans | Not run. Misreads hold 2.0 to 4.0; a median filter lost 2.4 | 0 to +0.4 (low) | The 20 scans with the most misreads, quick mode, 3 variants. 30 min | Under +0.3 on those 20, or a clean scan moves by 0.02 |
| 5 | Stamp and seal text | Not run. 86 unpaired words on 13 sample scans | unknown | The tagging in section 2. 30 min | Stamps are under a third of the unpaired words |

Skip these: tiles (the page that motivates them is a scorer artifact); line recovery (measured, 0); a one-character filter; diacritics (116 of 2,044 missing words on non-English scans differ from an extra word by diacritics alone); a repair for `$` read as `S` (5 local pages).

Expected total: +1 to +2 of the 3.5, most of it from proposal 1 and one sampled page. I put the chance that general changes close the gap at about one in five. That figure is a judgment with no arithmetic behind it (low confidence).

## 4. Scorer and evaluation risks

1. **Local ParseBench images differ from the site's.** `bench/make-page-sets.ts:21` renders them with `pdftoppm -r 200 -jpeg -jpegopt quality=90`; the site renders its own. A local 1.0.0 run gives the published Markdown on 18 of 40 ParseBench sample pages, against 34 of 35 for DocParsingBench. `reso` scores 0.208 on the local image and 0.619 on the site, because the local render reads one `$` as `S` in every run since 12-11. Thresholds set on local pixels (`protest`, `skewmac`, `scanbook`) have no test on the site's pixels. Ask Benchmars for its images or renderer, or choose the renderer that reproduces the published Markdown on the most sample pages.
2. **One literal sign can move a page by 0.4 or more.** Eight ParseBench pages hold 3,762 removed words (upper bound +1.78; the notebook rejected sign policies, so this is no proposal). An added line "$se" moved `paper8col` by -0.17 in my run. Report each comparison as scored and with signs neutral, and list the pages whose sign count changed.
3. **The sample pages do not show where the gap is.** 1.1.0 leads Unlimited-OCR-2 by +1.63 on the 122 sample pages outside the sealed half, against -3.5 projected. The deficit is on pages with no published output.
4. **Single-page gains may be absent from the site.** The site drops 10 of the 112 scans by a test that keeps non-English pages, so language does not identify them. `text_dense` has 10 site pages and 9 local ones. `2col` is white on the local disk.

**Strongest objection.** Pairing by count calls any extra word a misread, so unprinted text could dominate after all. Under the notebook's own rule, unpaired words are 5.4% on 110 pages, under half of the brief's 12.1%, and worth at most 3.4 page-points. On the sample those words are stamps and signatures. I infer that a detector setting does not read them (moderate confidence, 13 pages).

## State of the repo and the data

- The repo is unchanged. One experiment process ran on the Mac for 590 s and exited.
- I did not open the sealed final half. The sample-page script throws unless it finds 27 development-half pages.
- Scripts and experiment outputs: the folder /private/tmp/claude-501/s/534464754381/scratchpad/rev (a reboot can clear it).
