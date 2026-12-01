import { validateSubmission, isRankable, capturedFps, safePreviewUrl, reportId } from "./reports.js";
import { reportProfile } from "./benchmark-config.js";
import { reportCharts } from "./charts.js";
import { element, downloadText } from "./ui.js";
import { workloadPlacement, workloadRankings } from "./rankings.js";
import { VOGONS_SOURCE, vogonsEntries } from "./vogons.js";
import { fetchBoardJson } from "./leaderboard-data.js";

const MODEL_NAMES = { PT_PHYSICAL: "Physical PT", legacy: "Legacy PT", OpenGL: "OpenGL" };
const BACKEND_NAMES = { cuda: "CUDA", opencl: "OpenCL", opengl: "OpenGL" };
const PRESETS = Object.freeze(["low", "med", "high", "ultra", "custom",
  ...["gameplay", "cinematic"].flatMap(kind => ["low", "med", "high", "ultra", "custom"].map(level => `${kind}_${level}`))]);
const presetOf = report => {
  const preset = report.settings?.r_ptPreset;
  return PRESETS.includes(preset) ? preset : "other";
};
const presetName = report => presetOf(report) === "other" ? "preset not reported" : `preset ${presetOf(report)}`;
const pacingName = report => report.pacing === "uncapped" ? "uncapped" : "capped 30 Hz";
// what the captured FPS includes, which depends on how the run was made
const fpsNote = report => report.pacing === "uncapped" && !report.save_images
  ? "Uncapped run without image writes: captured FPS is rendering throughput (plus CPU work), but every frame converges fully, so it is not gameplay FPS."
  : `Captured FPS includes ${report.pacing === "uncapped" ? "" : "30 Hz playback pacing and "}${report.save_images ? "image writes" : "CPU work"}, not just rendering. It is not gameplay FPS.`;
const LOCAL_REPORT = "doom3-pt-local-report";
const format = (value, digits = 3) => value === null || value === undefined ? "unavailable" :
  value.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const gpuTime = report => report.gpu_ms === null ? Infinity : report.gpu_ms / report.frames;
const date = report => report.recorded_unix_s ? new Date(report.recorded_unix_s * 1000).toISOString().slice(0, 10) : "not reported";

function localReport() {
  const saved = sessionStorage.getItem(LOCAL_REPORT);
  if (!saved) throw new Error("No local report is prepared in this tab. Check your files on the Submit page first.");
  return validateSubmission(JSON.parse(saved));
}

async function loadEntries(source, local = false) {
  if (local) return [{ id: "local-preview", author: "local-preview", report: localReport() }];
  const data = await fetchBoardJson(source, "Leaderboard");
  if (!Array.isArray(data)) throw new Error("Invalid leaderboard data.");
  const ids = new Set();
  return data.map(entry => {
    const id = reportId(entry);
    if (ids.has(id)) throw new Error("Duplicate report ID.");
    ids.add(id);
    if (typeof entry.author !== "string" || !/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(entry.author)) throw new Error("Invalid report author.");
    if (entry.details !== undefined && entry.details !== `reports/issue_${id.split("/").at(-1)}.json`) {
      throw new Error("Invalid report detail path.");
    }
    return { ...entry, report: validateSubmission(entry.report), id };
  });
}

function description(report) {
  return `${reportProfile(report)} / ${MODEL_NAMES[report.model]} / ${BACKEND_NAMES[report.backend]} / ${presetName(report)} / ${report.width}x${report.height} / ` +
    `${report.spp} spp / ${pacingName(report)}${report.save_images ? " + images" : ""} / ${report.revision}`;
}

function summary(values) {
  const list = element("dl", undefined, "summary");
  for (const [key, value] of Object.entries(values)) list.append(element("dt", key), element("dd", String(value)));
  return list;
}

function configuration(report) {
  const details = element("details");
  details.append(element("summary", "Exact benchmark configuration"), element("pre", JSON.stringify({
    source: report.source, fingerprint: report.fingerprint, revision: report.revision, frames: report.frames,
    width: report.width, height: report.height, spp: report.spp, batch: report.batch,
    dispatches_per_frame: report.dispatches_per_frame, backend: report.backend, pacing: report.pacing,
    save_images: report.save_images, settings: report.settings,
    omitted_settings: report.omitted_settings
  }, null, 2)));
  return details;
}

const rowFps = entry => entry.archive ? Number(entry.archive.fps) : capturedFps(entry.report);
const rowHardware = entry => entry.archive ?? entry.report;
const rowMethod = entry => entry.method ?? "capture";
const rowModel = entry => entry.archive ? "OpenGL" : entry.report.model;

function hardwareCell(entry, local = false) {
  const { gpu, cpu, platform, driver } = rowHardware(entry);
  const submitter = entry.archive ? entry.author || "Member not listed" :
    local ? "not submitted" : `@${entry.author}`;
  const hardware = element("td");
  hardware.append(element("strong", gpu), element("small", cpu), element("small", submitter));
  if (!entry.archive) {
    const system = element("details", undefined, "run-system");
    system.append(element("summary", "System details"),
      summary({ Platform: platform, Driver: driver, Recorded: date(entry.report) }));
    hardware.append(system);
  }
  return hardware;
}

function vogonsRow(entry) {
  const { archive } = entry;
  const row = element("tr"), placement = element("td", archive.place ? `#${archive.place}` : "Alternate");
  placement.append(element("small", "Forum placement"));
  const workload = element("td");
  workload.append(element("strong", entry.method === "stock" ? "VOGONS stock" : "VOGONS overclocked"),
    element("small", "1024×768 / Ultra Quality"));
  const fps = element("td", format(rowFps(entry), 1), "numeric");
  fps.append(element("small", "Timedemo FPS"));
  const source = element("td"), link = element("a", "Forum results");
  link.href = VOGONS_SOURCE; source.append(link);
  row.append(placement, hardwareCell(entry), workload, fps, source);
  return row;
}

const board = document.querySelector("#leaderboard");
if (board) {
  const view = board.dataset.view;
  const renderer = board.dataset.renderer;
  const mixed = Boolean(board.dataset.archive);
  const pathTracing = renderer === "path-tracing";
  const local = view === "all" && !renderer && new URLSearchParams(location.search).get("local") === "1";
  const status = board.querySelector("#leaderboard-status"), results = board.querySelector("#leaderboard-results");
  const groupSelect = board.querySelector("#leaderboard-group"), model = board.querySelector("#leaderboard-model");
  const preset = board.querySelector("#leaderboard-preset");
  const backend = board.querySelector("#leaderboard-backend");
  const best = board.querySelector("#leaderboard-best"), bestOption = board.querySelector("#leaderboard-best-option");
  const platform = board.querySelector("#leaderboard-platform"), search = board.querySelector("#leaderboard-search");
  const method = board.querySelector("#leaderboard-method");
  const sort = board.querySelector("#leaderboard-sort"), previous = board.querySelector("#leaderboard-prev");
  const next = board.querySelector("#leaderboard-next");
  let entries = [], groups = [], standings = new Map(), page = 1, sourceWarning = "";
  const pageSize = 25;
  const matchesFilters = entry => (!model?.value || rowModel(entry) === model.value) &&
    (!preset?.value || (!entry.archive && presetOf(entry.report) === preset.value)) &&
    (!backend?.value || entry.report?.backend === backend.value);
  const matchesMethod = entry => !method?.value || rowMethod(entry) === method.value;
  function groupOptions() {
    const selected = groupSelect.value;
    const all = element("option", local ? "Local preview (not published)" : "All workloads"); all.value = "";
    groupSelect.replaceChildren(all);
    for (const group of groups.filter(group => matchesFilters(group.runs[0]) && matchesMethod(group.runs[0]))) {
      const option = element("option", `Workload ${group.number}: ${description(group.runs[0].report)} (${group.runs.length})`);
      option.value = String(group.number); groupSelect.append(option);
    }
    if ([...groupSelect.options].some(option => option.value === selected)) groupSelect.value = selected;
    groupSelect.disabled = groupSelect.options.length === 1;
  }
  function render() {
    results.replaceChildren();
    const group = groups.find(group => group.number === Number(groupSelect.value));
    if (best) {
      best.disabled = !group || group.runs.length < 2;
      bestOption.hidden = best.disabled;
      if (best.disabled) best.checked = false;
    }
    const hierarchy = best?.checked ? workloadRankings(group.runs, true) : null;
    const ranked = hierarchy?.standings ?? standings;
    const comparison = hierarchy?.groups[0] ?? group;
    const candidates = comparison ? comparison.runs : entries.filter(matchesFilters);
    const query = search.value.trim().toLowerCase();
    const filtered = candidates.filter(entry => matchesMethod(entry) &&
      (!platform?.value || entry.report?.platform === platform.value) &&
      `${rowHardware(entry).gpu} ${rowHardware(entry).cpu} ${entry.author}`.toLowerCase().includes(query));
    filtered.sort((a, b) => {
      if (sort.value === "hardware") return rowHardware(a).gpu.localeCompare(rowHardware(b).gpu, "en", { numeric: true });
      if (a.archive || b.archive) {
        if (sort.value === "date") return Number(Boolean(a.archive)) - Number(Boolean(b.archive));
        return rowFps(b) - rowFps(a);
      }
      if (sort.value === "date") return (b.report.recorded_unix_s || 0) - (a.report.recorded_unix_s || 0) || b.id.localeCompare(a.id, "en", { numeric: true });
      if (sort.value === "gpu") return gpuTime(a.report) - gpuTime(b.report) || a.id.localeCompare(b.id);
      if (sort.value === "workload") {
        return (standings.get(a.id)?.group.number ?? Infinity) - (standings.get(b.id)?.group.number ?? Infinity) ||
          capturedFps(b.report) - capturedFps(a.report) || a.id.localeCompare(b.id);
      }
      return capturedFps(b.report) - capturedFps(a.report) || a.id.localeCompare(b.id);
    });
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize)); page = Math.min(page, pages);
    previous.disabled = page === 1; next.disabled = page === pages;
    previous.parentElement.hidden = pages === 1;
    board.querySelector("#leaderboard-page").textContent = `Page ${page} / ${pages}`;
    const scope = hierarchy || view === "hierarchy" ? "GPU bests" : view === "ranked" ? "eligible runs" :
      pathTracing ? "path tracing runs" : renderer === "OpenGL" ? "OpenGL runs" : mixed ? "runs" : "reviewed runs";
    status.textContent = local ? "Local preview only. Nothing uploaded, reviewed or ranked." :
      `${filtered.length} of ${comparison?.runs.length ?? entries.length} ${scope}. ${sourceWarning}`.trim();
    if (!filtered.length) {
      results.append(element("p", entries.length ? "No runs match these filters." :
        view === "all" ? "No results yet. Be the first to submit a report." : "No eligible runs yet. See All Runs for reviewed development captures."));
      return;
    }
    const table = element("table"), caption = element("caption", local ? "Your local benchmark / unpublished preview" :
      group ? `Workload ${group.number}: ${description(group.runs[0].report)}` :
        "All workloads / no combined ranking");
    table.append(caption);
    const head = element("thead"), header = element("tr");
    const columns = mixed && !local ? ["Placement", "GPU / system", "Benchmark", "Reported FPS", "Source"] :
      [hierarchy || view === "hierarchy" ? "GPU rank" : "Workload rank", "GPU / system", "Workload", "Captured FPS", "Report"];
    for (const title of columns) {
      const th = element("th", title); th.scope = "col"; header.append(th);
    }
    head.append(header); table.append(head);
    const body = element("tbody");
    for (const entry of filtered.slice((page - 1) * pageSize, page * pageSize)) {
      if (entry.archive) { body.append(vogonsRow(entry)); continue; }
      const r = entry.report, row = element("tr");
      const standing = ranked.get(entry.id);
      const rank = element("td", workloadPlacement(standing) ?? "Unranked");
      if (!standing) rank.append(element("small", local ? "Local preview" : "Development / incomplete"));
      const workload = element("td");
      workload.append(element("strong", mixed && r.model === "OpenGL" ? "D3PTMark OpenGL" : `${MODEL_NAMES[r.model]} / ${BACKEND_NAMES[r.backend]}`),
        element("small", `${r.width}x${r.height}${r.model === "OpenGL" ? "" : ` / ${r.spp} spp`}`),
        element("small", `${pacingName(r)} / ${r.save_images ? "images saved" : "no image writes"}`));
      if (r.model !== "OpenGL" && presetOf(r) !== "other") workload.append(element("small", presetName(r)));
      if (standing && !group) workload.append(element("small", `Workload ${standing.group.number}`));
      const fps = element("td", format(capturedFps(r)), "numeric");
      if (mixed && !local) fps.append(element("small", "Captured FPS"));
      if (standing && comparison?.runs.length > 1) {
        const bar = element("span", undefined, "score-bar"); bar.style.width = `${100 * capturedFps(r) / comparison.topFps}%`; fps.append(bar);
      }
      if (r.gpu_ms !== null) fps.append(element("small", `${format(gpuTime(r))} GPU ms/frame`));
      const detail = element("td"), link = element("a", "View report");
      link.href = local ? `${board.dataset.reportUrl}?local=1` : `${board.dataset.reportUrl}?id=${encodeURIComponent(entry.id)}`; detail.append(link);
      row.append(rank, hardwareCell(entry, local), workload, fps, detail);
      body.append(row);
    }
    table.append(body);
    const wrap = element("div", undefined, "table-wrap"); wrap.tabIndex = 0; wrap.setAttribute("aria-label", "Benchmark results, scroll horizontally for details");
    wrap.append(table); results.append(wrap);
    if (group) results.append(configuration(group.runs[0].report));
  }
  for (const control of [platform, search, sort, best]) control?.addEventListener(control === search ? "input" : "change", () => { page = 1; render(); });
  groupSelect.addEventListener("change", () => { if (best) best.checked = false; page = 1; render(); });
  for (const control of [model, preset, method, backend]) control?.addEventListener("change", () => { page = 1; groupOptions(); render(); });
  previous.addEventListener("click", () => { page--; render(); });
  next.addEventListener("click", () => { page++; render(); });
  async function loadBoard() {
    const captures = loadEntries(board.dataset.source, local);
    if (local || !mixed) return [await captures, []];
    const archive = fetchBoardJson(board.dataset.archive, "Archive").then(vogonsEntries);
    const [native, historical] = await Promise.allSettled([captures, archive]);
    const errors = [];
    if (native.status === "rejected") errors.push(`D3PTMark captures unavailable: ${native.reason.message}`);
    if (historical.status === "rejected") errors.push(`VOGONS archive unavailable: ${historical.reason.message}`);
    if (errors.length === 2) throw new Error(errors.join(" "));
    sourceWarning = errors.join(" ");
    return [native.value ?? [], historical.value ?? []];
  }
  status.textContent = "Loading reviewed results...";
  loadBoard().then(([data, archive]) => {
    if (!local) ({ groups, standings } = workloadRankings(data, view === "hierarchy"));
    if (renderer) data = data.filter(entry => pathTracing ? entry.report.model !== "OpenGL" : entry.report.model === renderer);
    if (!local) ({ groups, standings } = workloadRankings(data, view === "hierarchy"));
    const nativeEntries = view === "all" ? data : groups.flatMap(group => group.runs);
    entries = [...nativeEntries, ...archive];
    if (preset) {
      const presets = new Set(nativeEntries.map(entry => presetOf(entry.report)));
      for (const value of [...PRESETS, "other"].filter(value => presets.has(value))) {
        const option = element("option", value === "other" ? "Other / not reported" : value);
        option.value = value; preset.append(option);
      }
    }
    groupOptions();
    if (platform) {
      for (const value of [...new Set(nativeEntries.map(entry => entry.report.platform))].sort()) {
        const option = element("option", value); option.value = value; platform.append(option);
      }
    }
    for (const control of [model, preset, platform, backend, method, search, sort]) {
      if (control) control.disabled = local || entries.length === 0;
    }
    render();
  }).catch(error => {
    status.textContent = `${local ? "Could not open local preview" : "Could not load reviewed results"}: ${error.message}`;
    groupSelect.replaceChildren(element("option", "Leaderboard unavailable"));
  });
}

const detail = document.querySelector("#benchmark-report");
if (detail) {
  const status = detail.querySelector("#detail-status"), content = detail.querySelector("#detail-content");
  async function load() {
    try {
      const params = new URLSearchParams(location.search);
      let entry = null, report, workloadRank = null, local = params.get("local") === "1";
      if (local) {
        report = localReport();
      } else {
        const id = params.get("id");
        if (!id) throw new Error("Choose View report on the leaderboard, or preview a checked local submission.");
        const published = await loadEntries(detail.dataset.source);
        entry = published.find(item => item.id === id);
        if (!entry) throw new Error("Report not found. It may not be approved or may have been removed.");
        report = entry.report;
        const standing = workloadRankings(published).standings.get(id);
        workloadRank = workloadPlacement(standing);
        if (standing?.group.runs.length > 1) workloadRank += " in this exact workload";
        if (entry.details) {
          const response = await fetch(new URL(entry.details, new URL(detail.dataset.source, location.href)));
          if (!response.ok) throw new Error(`Report data request failed (${response.status}).`);
          report = validateSubmission(await response.json());
          const { history, ...indexReport } = report;
          if (JSON.stringify(indexReport) !== JSON.stringify(entry.report)) throw new Error("Report details disagree with the leaderboard index.");
        }
      }
      const r = report, hardware = r.hardware || {};
      status.textContent = local ? "Local preview. Nothing uploaded; this URL is not a public report." : `Community-reviewed submission by @${entry.author}. Not independently verified.`;
      if (workloadRank) content.append(element("p", workloadRank, "eyebrow"));
      content.append(element("h2", r.gpu), element("p", description(r), "caption"));
      const metrics = element("div", undefined, "metric-cards");
      for (const [label, value] of [
        ["Captured FPS", format(capturedFps(r))], ["GPU ms / frame", r.gpu_ms === null ? "unavailable" : format(gpuTime(r))],
        ["Capture time", `${format(r.wall_ms / 1000, 1)} s`],
        ["P95 frame time", r.history ? `${format(r.history.stats.p95_ms)} ms` : "not reported"]
      ]) { const card = element("section"); card.append(element("span", label), element("strong", value)); metrics.append(card); }
      content.append(metrics, element("p", `${fpsNote(r)} PT GPU time measures instrumented GPU stages; GL GPU timing is unavailable.`, "caption"));
      const actions = element("div", undefined, "actions"), download = element("button", "Download summary");
      download.type = "button"; download.addEventListener("click", () => downloadText("benchmark-submission.json", JSON.stringify(r, null, 2) + "\n", "application/json"));
      actions.append(download);
      if (entry) {
        const source = element("a", "Source issue & full report ZIP", "button secondary"); source.href = entry.issue; actions.append(source);
        const permalink = element("button", "Copy report link", "secondary");
        permalink.addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(location.href); status.textContent = "Report link copied."; }
          catch { status.textContent = "Clipboard unavailable. Copy this page's address from your browser."; }
        });
        actions.append(permalink);
      }
      const back = element("a", local ? "Preview leaderboard row" : "Leaderboard", "button secondary");
      back.href = detail.dataset.leaderboardUrl + (local ? "?local=1" : ""); actions.append(back);
      content.append(actions);
      if (!isRankable(r)) content.append(element("p", "Feedback only: dirty/unknown sources or incomplete settings. This run is not ranked.", "notice"));
      content.append(summary({
        Renderer: MODEL_NAMES[r.model], Preset: presetOf(r) === "other" ? "not reported" : presetOf(r), Backend: BACKEND_NAMES[r.backend], Profile: reportProfile(r),
        Pacing: pacingName(r), "Images saved": r.save_images ? "yes" : "no", Revision: r.revision, Demo: r.source,
        "Demo fingerprint": r.fingerprint, Frames: r.frames, Resolution: `${r.width}x${r.height}`,
        "SPP / batch / dispatches": `${r.spp} / ${r.batch} / ${r.dispatches_per_frame}`,
        CPU: r.cpu, "Logical CPU cores": hardware.logical_cores ?? "not reported",
        "System RAM": hardware.ram_mb === undefined ? "not reported" : `${format(hardware.ram_mb / 1024, 2)} GiB`,
        "GPU memory": hardware.vram_bytes === undefined ? "not reported" : `${format(hardware.vram_bytes / 1073741824, 2)} GiB`,
        Platform: r.platform, "GPU driver": r.driver,
        "CUDA driver API": hardware.cuda_driver ?? "not reported", "CUDA runtime": hardware.cuda_runtime ?? "not reported",
        "Recorded (UTC)": date(r)
      }));
      if (r.history) content.append(summary({
        "Minimum frame ms": format(r.history.stats.min_ms), "Mean frame ms": format(r.wall_ms / r.frames),
        "Median frame ms": format(r.history.stats.median_ms), "P95 frame ms (nearest rank)": format(r.history.stats.p95_ms),
        "Maximum frame ms": format(r.history.stats.max_ms)
      }));
      const preview = safePreviewUrl(entry?.preview);
      if (preview) {
        const image = element("img", undefined, "report-preview"); image.src = preview; image.alt = `Submitted ${MODEL_NAMES[r.model]} benchmark preview`;
        image.loading = "lazy"; image.referrerPolicy = "no-referrer"; content.append(image);
      }
      content.append(reportCharts(r), configuration(r)); content.hidden = false;
      document.title = `${r.gpu} / ${MODEL_NAMES[r.model]} benchmark / Doom 3 PT`;
    } catch (error) {
      content.replaceChildren(); content.hidden = true;
      status.textContent = `Could not open report: ${error.message}`;
      const back = element("a", "Back to leaderboard"); back.href = detail.dataset.leaderboardUrl; status.append(" ", back);
    }
  }
  load();
}
