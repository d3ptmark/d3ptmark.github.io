export const VOGONS_SOURCE = "https://web.archive.org/web/20260308010749id_/https://www.vogons.org/viewtopic.php?t=40892#p381412";

export function vogonsEntries(data) {
  if (!Array.isArray(data)) throw new Error("Invalid VOGONS archive.");
  return data.map((row, index) => {
    if (!row || !["stock", "overclocked"].includes(row.category) ||
        typeof row.fps !== "string" || !/^\d+(?:\.\d+)?$/.test(row.fps) ||
        !Number.isFinite(Number(row.fps)) || Number(row.fps) <= 0 ||
        typeof row.cpu !== "string" || !row.cpu.trim() || typeof row.gpu !== "string" || !row.gpu.trim() ||
        (row.user != null && typeof row.user !== "string") ||
        (row.place != null && row.place !== "" && !/^[1-9]\d*$/.test(row.place))) {
      throw new Error(`Invalid VOGONS result at row ${index + 1}.`);
    }
    return { id: `vogons-${index}`, method: row.category, archive: row, author: row.user || "" };
  });
}
