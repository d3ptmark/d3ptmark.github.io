import assert from "node:assert/strict";
import test from "node:test";
import { workloadPlacement, workloadRankings } from "../assets/js/rankings.js";

const run = (id, wall_ms, overrides) => ({
  id,
  report: {
    revision: "123abcd", model: "PT_PHYSICAL", source: "demos/demo1.demo",
    fingerprint: "b3debb3af436474b", frames: 2148, width: 1280, height: 1024,
    spp: 1, batch: 1, dispatches_per_frame: 1, backend: "cuda", pacing: "uncapped",
    save_images: false, settings: { r_ptRenderScale: 1 }, omitted_settings: [],
    gpu: "Quadro RTX 4000", wall_ms, ...overrides
  }
});

test("only comparable workloads display a placement, including in best-per-GPU mode", () => {
  const entries = [run("best", 100), run("repeat", 200), run("other-workload", 150, { width: 800 })];
  const regular = workloadRankings(entries).standings;
  assert.equal(workloadPlacement(regular.get("best")), "#1 of 2");
  assert.equal(workloadPlacement(regular.get("other-workload")), "No comparable runs yet");
  assert.equal(workloadPlacement(regular.get("missing")), null);
  const hierarchy = workloadRankings(entries, true).standings;
  assert.equal(workloadPlacement(hierarchy.get("best")), "No comparable runs yet");
});

test("workload rankings retain repeat submissions and share exact ties", () => {
  const entries = [
    run("slow", 7000), run("fast", 4000), run("tied", 4000, { gpu: "Quadro K5000" }),
    run("different-backend", 1000, { backend: "opencl" }),
    run("different-resolution", 1000, { width: 448, height: 358 }),
    run("different-settings", 1000, { settings: { r_ptRenderScale: 0.5 } }),
    run("image-writes", 1000, { save_images: true }),
    run("dirty", 500, { revision: "123abcd-dirty" }),
    run("incomplete", 500, { omitted_settings: ["r_ptDevice"] })
  ];
  const { groups, standings } = workloadRankings(entries);
  assert.equal(groups.length, 5);
  assert.equal(standings.size, 7);
  assert.deepEqual(groups[0].runs.map(({ id }) => id), ["fast", "tied", "slow"]);
  assert.deepEqual(["fast", "tied", "slow"].map(id => standings.get(id).rank), [1, 1, 3]);
  assert.equal(standings.get("different-backend").rank, 1);
  assert.equal(standings.has("dirty"), false);
  assert.equal(standings.has("incomplete"), false);
  assert.equal(entries.length, 9);
});

test("GPU hierarchy keeps the fastest eligible result per GPU and workload", () => {
  const entries = [
    run("repeat", 4200, { gpu: "quadro RTX 4000 " }), run("best", 4000),
    run("another-gpu", 5000, { gpu: "Quadro K5000" }),
    run("other-workload", 1000, { save_images: true }),
    run("dirty", 500, { revision: "123abcd-dirty" })
  ];
  const { groups, standings } = workloadRankings(entries, true);
  assert.deepEqual(groups.map(group => group.runs.map(({ id }) => id)), [["best", "another-gpu"], ["other-workload"]]);
  assert.equal(standings.get("another-gpu").rank, 2);
  assert.equal(workloadRankings(entries).standings.get("another-gpu").rank, 3);
});
