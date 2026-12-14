// Paddle's layout reads an equation number, "(3.62)", as its own region beside
// the formula. Printed as text it becomes a stray paragraph after the formula;
// in the formula as \tag{} it renders where the page prints it.
// DocParsingBench's references keep the number inside the formula (19 pages
// up, 0 down on the saved run); OmniDocBench's are mixed
// (bench/RESULTS.md, "Equation numbers").
import type { Block, FormulaBlock, Line } from "../page/types.ts";
import { boundingRect, type Rect } from "./geometry.ts";

/** A line that is only a label in parentheses: "(15)", "(3.62)", "(A.3)", "(2-1a)". */
const EQUATION_NUMBER = /^\(\s*([A-Za-z]{0,2}\.?\s*\d{1,3}(?:\s*[.\-–]\s*\d{1,3}){0,2}\s*[a-z]?)\s*\)$/;
const HAS_TAG = /\\tag\b/;
const WHITESPACE = /\s+/g;

type Found = { block: number; line: number; label: string; box: Rect };

function labelOf(line: Line): string | null {
  if (line.segments.length !== 1 || line.segments[0]!.kind !== "text") return null;
  return EQUATION_NUMBER.exec(line.segments[0]!.text.trim())?.[1]?.replace(WHITESPACE, "") ?? null;
}

const rowOverlap = (a: Rect, b: Rect) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);

/**
 * Moves each equation number into the formula on its row as `\tag{}`. A
 * formula with two numbers on its rows, or one with a tag already, keeps the
 * numbers as text, because one formula holds one tag.
 */
export function tagEquationNumbers(blocks: readonly Block[]): Block[] {
  const byFormula = new Map<number, Found[]>();
  blocks.forEach((b, bi) => {
    if (b.kind !== "text" || b.role === "furniture" || b.role === "unread-formula") return;
    b.lines.forEach((l, li) => {
      const label = labelOf(l);
      if (label === null) return;
      const box = boundingRect(l.segments.map((s) => s.box));
      let best = -1, bestOverlap = 0;
      blocks.forEach((f, fi) => {
        if (f.kind !== "formula") return;
        const o = rowOverlap(f.box, box);
        if (o > bestOverlap) [best, bestOverlap] = [fi, o];
      });
      if (best >= 0) byFormula.set(best, [...(byFormula.get(best) ?? []), { block: bi, line: li, label, box }]);
    });
  });

  const tags = new Map<number, Found>();
  for (const [fi, found] of byFormula) {
    if (found.length === 1 && !HAS_TAG.test((blocks[fi] as FormulaBlock).latex)) tags.set(fi, found[0]!);
  }
  const moved = new Set([...tags.values()].map((f) => `${f.block}:${f.line}`));

  return blocks.flatMap((b, bi): Block[] => {
    const tag = tags.get(bi);
    if (b.kind === "formula" && tag) return [{ ...b, latex: `${b.latex} \\tag{${tag.label}}`, box: boundingRect([b.box, tag.box]) }];
    if (b.kind !== "text" || !b.lines.some((_, li) => moved.has(`${bi}:${li}`))) return [b];
    const lines = b.lines.filter((_, li) => !moved.has(`${bi}:${li}`));
    return lines.length ? [{ ...b, lines }] : [];
  });
}
