---
title: Submit a benchmark
eyebrow: Community / Submit
permalink: /submit/
---
## 1. Gather the report

Open the game's save folder. Default locations:

- **Linux:** `~/.local/share/dhewm3/base`
- **Windows:** `C:\Users\<YourUserName>\Documents\My Games\dhewm3\base`

From that `base` folder, look for your run in:

```text
screenshots/ptreports/benchmark/run_NNNNN/
screenshots/glreports/benchmark/run_NNNNN/
```

ZIP `metadata.json`, `frames.csv`, `settings.csv` and optional `telemetry.csv`.
Pick one preview image. **Remove private paths, arguments, game data and keys from the ZIP.**

## 2. Check and share

Checks stay in your browser. You post the summary and attachments to GitHub yourself.

<form id="report-form" data-repository="{{ site.community_repository | escape }}">
  <div class="form-grid">
    <label>metadata.json <input id="metadata-file" type="file" accept=".json,application/json" required></label>
    <label>frames.csv <input id="frames-file" type="file" accept=".csv,text/csv" required></label>
    <label>telemetry.csv (optional, adds GPU charts) <input id="telemetry-file" type="file" accept=".csv,text/csv"></label>
    <label>Preview image (stays local) <input id="preview-file" type="file" accept="image/png,image/jpeg,image/webp"></label>
    <label>Driver version (optional) <input id="driver-version" type="text" maxlength="80" placeholder="GPU driver version"></label>
  </div>
  <p class="caption">Limits: metadata 2 MB, each CSV 32 MB, image 5 MB. Charts use averaged telemetry.</p>
  <button type="submit">Check report</button>
  <p id="report-status" role="status" aria-live="polite"></p>
  <img id="local-preview" class="local-preview" alt="Your selected benchmark preview" hidden>
  <section id="submission-result" hidden>
    <h3>Review and share</h3>
    <dl id="report-summary" class="summary"></dl>
    <p id="ranking-warning" class="notice"></p>
    <label>Copy this into your GitHub issue <textarea id="submission-markdown" readonly rows="14" spellcheck="false"></textarea></label>
    <p><button id="copy-submission" type="button" class="secondary">Copy Markdown</button>
    <button id="download-submission" type="button" class="secondary">Download summary</button>
    <a id="preview-report" href="{{ '/report/' | relative_url }}" class="button secondary">Preview report & graphs</a></p>
    <label class="check"><input id="publish-consent" type="checkbox"> I reviewed the summary and understand that GitHub posts and attachments are public.</label>
    <p><button id="open-submission" type="button" disabled>Open GitHub issue</button></p>
    <p>Paste the summary into the issue and attach your reviewed ZIP and preview. Approved reports appear in <a href="{{ '/leaderboard/' | relative_url }}">All Runs</a>.</p>
  </section>
</form>

<noscript><p class="notice">Enable JavaScript to check files here, or
<a href="https://github.com/{{ site.community_repository }}/issues/new?title=Benchmark%20submission">open a submission issue</a>
and attach a reviewed report and preview.</p></noscript>

Reports use the active backend: a CUDA fallback appears as OpenCL. If the report
lacks pacing or image-output fields, rerun with a current build.

[Run a benchmark]({{ '/benchmark/' | relative_url }})
&middot; [Report an engine bug](https://github.com/{{ site.source_repository }}/issues)
