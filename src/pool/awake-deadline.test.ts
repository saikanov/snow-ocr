import { expect, test } from "bun:test";
import { AwakeDeadline } from "./awake-deadline.ts";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("expires after the limit when the machine stays awake", async () => {
  let expired = false;
  const d = new AwakeDeadline(60, () => (expired = true), Date.now, 10);
  await wait(30);
  expect(expired).toBe(false);
  await wait(80);
  expect(expired).toBe(true);
  d.stop();
});

test("does not count time the machine was asleep", async () => {
  // The clock jumps ten minutes between two ticks, as after a sleep.
  let offset = 0;
  const now = () => Date.now() + offset;
  let expired = false;
  const d = new AwakeDeadline(100, () => (expired = true), now, 10);
  await wait(20);
  offset = 600_000;
  await wait(40);
  expect(expired).toBe(false);
  await wait(120);
  expect(expired).toBe(true);
  d.stop();
});

test("a stopped deadline never expires", async () => {
  let expired = false;
  const d = new AwakeDeadline(30, () => (expired = true), Date.now, 10);
  d.stop();
  await wait(80);
  expect(expired).toBe(false);
});
