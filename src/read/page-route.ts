// Decides, from Indra's whole-page reading, whether a page needs Paddle's
// document pipeline at all. Measured on the 85 scored Benchmars pages
// (bench/page-gate.ts, results in bench/RESULTS.md, "Pages Indra reads alone"):
// Indra alone lost points mainly on pages with math or currency (`$` in a
// line, where pix2text-mfr and Paddle's reading of the `$` sign win) and on
// pages where Indra was unsure of many lines.
import type { Page as IndraPage } from "ppu-indra-ocr";
import type { Rect } from "../fusion/geometry.ts";
import { figureTextIsContent } from "../page/figure-text.ts";

/** A line Indra reads below this recognizer confidence counts as unsure. */
export const UNSURE_BELOW = 0.97;

/**
 * Indra alone reads a page when fewer than this share of its lines are
 * unsure. On the previews 0.3 read 34 of 85 pages at -0.0004 F1 on one half
 * and -0.0001 on the other. On the originals it cost 0.0007 against the full
 * pipeline on every page, and other values were no better on both halves
 * (bench/route-offline.ts); it buys about 10% more pages per minute.
 */
export const MAX_UNSURE_SHARE = 0.3;

/**
 * Indra's layout label for a table. It also gives this label to charts and
 * diagrams (5 charts on one DocParsingBench finance page), and Indra alone
 * then prints their axis numbers and legends as a table. Paddle's layout
 * tells a chart from a table, so such a page goes through its pipeline.
 */
const INDRA_TABLE = "Table";

const LETTER = /\p{L}/u;
/**
 * The scripts in the dictionary of Paddle's recognizer (PP-OCRv6 small):
 * Latin, Chinese, Japanese and the Greek letters. It has no Hebrew, Arabic,
 * Cyrillic, Indic or Thai letter.
 */
const PADDLE_SCRIPT = /[\p{Script=Latin}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Greek}]/u;

/**
 * True when most letters on the page are in a script Paddle's recognizer
 * cannot read. Such a page stays with Indra: Paddle's pipeline turned a Hebrew
 * ParseBench page upside down and read it as Latin letters, in 20 s (F1 0.96
 * with Indra alone, 0.01 fused; bench/RESULTS.md, "Pages Paddle cannot read").
 */
export function paddleCannotRead(page: IndraPage): boolean {
  let letters = 0, readable = 0;
  for (const line of page.lines) {
    for (const ch of line.text) {
      if (!LETTER.test(ch)) continue;
      letters++;
      if (PADDLE_SCRIPT.test(ch)) readable++;
    }
  }
  return letters > 0 && readable < letters / 2;
}

/** True when Indra's reading of the page is as good as the full pipeline's. */
export function indraIsEnough(page: IndraPage): boolean {
  if (page.lines.length === 0) return false;
  if (page.blocks.some((b) => b.label === INDRA_TABLE)) return false;
  let unsure = 0;
  for (const l of page.lines) {
    if (l.text.includes("$")) return false;
    if (l.conf < UNSURE_BELOW) unsure++;
  }
  return unsure / page.lines.length < MAX_UNSURE_SHARE;
}

/**
 * Indra prints a chart's ticks, legends and labels as body text; Paddle's
 * layout finds the chart and fusion holds that text back, as OmniDocBench's
 * references do. A page Indra reads well enough still goes through fusion
 * when this many of Indra's words sit in figures whose text is held back.
 * On the 502 local pages Indra read alone, at Benchmars' page counts: +0.97
 * page-points (development half +0.59, held-out +0.17, ParseBench -0.04,
 * DocParsingBench -0.10, whose picture books count speech bubbles); from 1
 * to 10 words the gain moved by 0.08 (bench/RESULTS.md, "Figures on pages
 * Indra reads alone").
 */
export const FIGURE_TEXT_MIN_WORDS = 5;

const WORD = /[\p{L}\p{N}]+/gu;

/**
 * True when Indra's lines with their centre in a figure hold at least
 * FIGURE_TEXT_MIN_WORDS words. A figure that covers most of the page counts
 * as content (figure-text.ts), so its text is printed anyway and is left out.
 */
export function figureHoldsText(figures: readonly Rect[], page: IndraPage, width: number, height: number): boolean {
  const held = figures.filter((f) => !figureTextIsContent(f, width, height));
  let words = 0;
  for (const l of page.lines) {
    const [x0, y0, x1, y1] = l.box as readonly number[];
    const cx = (x0! + x1!) / 2, cy = (y0! + y1!) / 2;
    if (held.some((f) => cx >= f.x0 && cx <= f.x1 && cy >= f.y0 && cy <= f.y1)) words += [...l.text.matchAll(WORD)].length;
  }
  return words >= FIGURE_TEXT_MIN_WORDS;
}
