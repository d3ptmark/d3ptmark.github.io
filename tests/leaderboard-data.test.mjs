import assert from "node:assert/strict";
import test from "node:test";
import { fetchBoardJson } from "../assets/js/leaderboard-data.js";

test("leaderboard data loads normally and surfaces HTTP errors", async t => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json([{ id: 1 }]));
  assert.deepEqual(await fetchBoardJson("/results", "Leaderboard"), [{ id: 1 }]);
  request.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  await assert.rejects(fetchBoardJson("/results", "Leaderboard"), /Leaderboard request failed \(503\)/);
});

test("leaderboard requests stop waiting for either headers or a stalled response body", async t => {
  function waitForAbort(signal) {
    return new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  }
  const request = t.mock.method(globalThis, "fetch", (_, { signal }) => waitForAbort(signal));
  await assert.rejects(fetchBoardJson("/results", "Leaderboard", 10), /Leaderboard request timed out/);
  request.mock.mockImplementation(async (_, { signal }) => ({ ok: true, json: () => waitForAbort(signal) }));
  await assert.rejects(fetchBoardJson("/archive", "Archive", 10), /Archive request timed out/);
});
