import { describe, expect, test } from "bun:test";
import type { Page as IndraPage } from "ppu-indra-ocr";
import { figureHoldsText, indraIsEnough, paddleCannotRead } from "./page-route.ts";

const pageOf = (lines: { text: string; conf: number }[], labels: string[] = ["Text"]) =>
  ({ lines: lines.map((l) => ({ ...l, box: [0, 0, 1, 1] })), blocks: labels.map((label) => ({ label, bbox: [0, 0, 1, 1] })) }) as unknown as IndraPage;
const sure = { text: "plain words", conf: 0.99 };
const unsure = { text: "smudged", conf: 0.5 };

describe("indraIsEnough", () => {
  test("lets Indra read a page it is sure of", () => {
    expect(indraIsEnough(pageOf([sure, sure, sure, unsure]))).toBe(true);
  });
  test("sends a page with many unsure lines to the full pipeline", () => {
    expect(indraIsEnough(pageOf([sure, sure, unsure]))).toBe(false);
  });
  test("sends a page with math or currency to the full pipeline", () => {
    expect(indraIsEnough(pageOf([sure, { text: "costs $5", conf: 0.99 }]))).toBe(false);
  });
  test("sends a page without lines to the full pipeline", () => {
    expect(indraIsEnough(pageOf([]))).toBe(false);
  });
  test("sends a page where Indra's layout reports a table to the full pipeline", () => {
    expect(indraIsEnough(pageOf([sure, sure, sure], ["Text", "Table"]))).toBe(false);
  });
});

describe("paddleCannotRead", () => {
  test("a Hebrew page", () => {
    expect(paddleCannotRead(pageOf([{ text: "הרחבה לביטוח סיכוני מים", conf: 0.99 }, { text: "page 12", conf: 0.99 }]))).toBe(true);
  });
  test("an English page with a few Cyrillic names, and a Chinese page", () => {
    expect(paddleCannotRead(pageOf([{ text: "The report quotes Иванов twice in the opening section", conf: 0.99 }]))).toBe(false);
    expect(paddleCannotRead(pageOf([{ text: "人教新起点英语五年级下册", conf: 0.99 }]))).toBe(false);
  });
  test("a page with digits only", () => {
    expect(paddleCannotRead(pageOf([{ text: "2024 12 31", conf: 0.99 }]))).toBe(false);
  });
});

describe("figureHoldsText", () => {
  // A 1000 x 1000 page; Indra lines at [x0, y0, x1, y1].
  const placed = (lines: { text: string; box: number[] }[]) => ({ lines: lines.map((l) => ({ ...l, conf: 0.99 })), blocks: [] }) as unknown as IndraPage;
  const chart = { x0: 100, y0: 100, x1: 500, y1: 400 };
  const chartText = placed([{ text: "Luminance 100 0.01 50", box: [120, 120, 300, 140] }, { text: "Digital Driving Level", box: [120, 360, 400, 380] }]);

  test("a figure whose lines hold five words or more", () => {
    expect(figureHoldsText([chart], chartText, 1000, 1000)).toBe(true);
  });
  test("a figure with four words in it", () => {
    expect(figureHoldsText([chart], placed([{ text: "Ambient Light 0 50", box: [120, 120, 300, 140] }]), 1000, 1000)).toBe(false);
  });
  test("words outside every figure do not count", () => {
    expect(figureHoldsText([chart], placed([{ text: "Slide provided by David Clunie today", box: [120, 600, 600, 620] }]), 1000, 1000)).toBe(false);
  });
  test("a figure that covers most of the page prints its text, so it does not count", () => {
    expect(figureHoldsText([{ x0: 0, y0: 0, x1: 1000, y1: 900 }], chartText, 1000, 1000)).toBe(false);
  });
});
