import assert from "node:assert/strict";
import test from "node:test";
import { vogonsEntries } from "../assets/js/vogons.js";

const row = { category: "stock", place: "1", fps: "106.0", user: "Test member", cpu: "Athlon 64", gpu: "GeForce 6800" };

test("VOGONS entries retain forum data without becoming capture reports", () => {
  const alternate = { ...row, category: "overclocked", place: null, user: null };
  const [stock, overclocked] = vogonsEntries([row, alternate]);
  assert.equal(stock.method, "stock");
  assert.equal(stock.archive.fps, "106.0");
  assert.equal(stock.archive.place, "1");
  assert.equal(stock.author, "Test member");
  assert.equal(overclocked.method, "overclocked");
  assert.equal(overclocked.archive.place, null);
  assert.equal(overclocked.author, "");
  assert.notEqual(stock.id, overclocked.id);
  assert.equal(stock.report, undefined);
});

test("invalid archive rows fail explicitly", () => {
  for (const change of [{ category: "capture" }, { fps: "0" }, { fps: "NaN" }, { place: "0" }, { gpu: "" }]) {
    assert.throws(() => vogonsEntries([{ ...row, ...change }]), /Invalid VOGONS result at row 1/);
  }
});
