import { describe, expect, test } from "bun:test";
import { toMarkdown } from "../page/markdown.ts";
import type { Block, Line } from "../page/types.ts";
import type { Rect } from "./geometry.ts";
import { tagEquationNumbers } from "./equation-numbers.ts";

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const line = (text: string, box: Rect): Line => ({ segments: [{ kind: "text", text, box }] });
const para = (box: Rect, lines: Line[]): Block => ({ kind: "text", role: "paragraph", box, lines });
const formula = (box: Rect, latex: string): Block => ({ kind: "formula", box, latex });

describe("tagEquationNumbers", () => {
  test("a number beside a formula goes into the formula as a tag", () => {
    const blocks = tagEquationNumbers([
      formula(r(100, 100, 400, 140), "E = mc^2"),
      para(r(500, 110, 540, 130), [line("(3.62)", r(500, 110, 540, 130))]),
      para(r(100, 160, 540, 180), [line("where E is energy.", r(100, 160, 540, 180))]),
    ]);
    expect(toMarkdown(blocks)).toBe("$$\nE = mc^2 \\tag{3.62}\n$$\n\nwhere E is energy.");
  });

  test("a number on another row stays text", () => {
    const blocks = tagEquationNumbers([formula(r(100, 100, 400, 140), "x"), para(r(500, 200, 540, 220), [line("(2)", r(500, 200, 540, 220))])]);
    expect(toMarkdown(blocks)).toBe("$$\nx\n$$\n\n(2)");
  });

  test("a line with words beside a formula stays text", () => {
    const blocks = tagEquationNumbers([formula(r(100, 100, 400, 140), "x"), para(r(500, 110, 600, 130), [line("(see 2)", r(500, 110, 600, 130))])]);
    expect(toMarkdown(blocks)).toBe("$$\nx\n$$\n\n(see 2)");
  });

  test("a formula with two numbers keeps both as text, since one formula holds one tag", () => {
    const blocks = tagEquationNumbers([
      formula(r(100, 100, 400, 200), "a \\\\ b"),
      para(r(500, 100, 540, 200), [line("(1)", r(500, 110, 540, 130)), line("(2)", r(500, 170, 540, 190))]),
    ]);
    expect(toMarkdown(blocks)).toBe("$$\na \\\\ b\n$$\n\n(1) (2)");
  });

  test("a formula that has a tag keeps it, and the number stays text", () => {
    const blocks = tagEquationNumbers([formula(r(100, 100, 400, 140), "x \\tag{1}"), para(r(500, 110, 540, 130), [line("(1)", r(500, 110, 540, 130))])]);
    expect(toMarkdown(blocks)).toBe("$$\nx \\tag{1}\n$$\n\n(1)");
  });

  test("the number's line leaves its block and the block's other lines stay", () => {
    const blocks = tagEquationNumbers([
      formula(r(100, 100, 400, 140), "x"),
      para(r(100, 110, 540, 180), [line("(A.3)", r(500, 110, 540, 130)), line("so it holds.", r(100, 160, 540, 180))]),
    ]);
    expect(toMarkdown(blocks)).toBe("$$\nx \\tag{A.3}\n$$\n\nso it holds.");
  });
});
