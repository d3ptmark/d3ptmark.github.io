import { capturedFps, compatibilityKey, isRankable } from "./reports.js";

export function workloadPlacement(standing) {
  if (!standing) return null;
  const count = standing.group.runs.length;
  return count < 2 ? "No comparable runs yet" : `#${standing.rank} of ${count}`;
}

export function workloadRankings(entries, gpuHierarchy = false) {
  const grouped = new Map(), standings = new Map();
  for (const entry of entries) {
    if (!isRankable(entry.report)) continue;
    const key = compatibilityKey(entry.report);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(entry);
  }
  const groups = [...grouped.values()].map((runs, i) => {
    let ranked = runs.sort((a, b) => capturedFps(b.report) - capturedFps(a.report) || a.id.localeCompare(b.id));
    if (gpuHierarchy) {
      const seen = new Set();
      ranked = ranked.filter(({ report }) => {
        const gpu = report.gpu.trim().toLowerCase();
        if (seen.has(gpu)) return false;
        seen.add(gpu);
        return true;
      });
    }
    const group = { number: i + 1, runs: ranked, topFps: capturedFps(ranked[0].report) };
    let rank = 0, lastFps = null;
    ranked.forEach((entry, index) => {
      const fps = capturedFps(entry.report);
      if (fps !== lastFps) rank = index + 1;
      lastFps = fps;
      standings.set(entry.id, { rank, group });
    });
    return group;
  });
  return { groups, standings };
}
