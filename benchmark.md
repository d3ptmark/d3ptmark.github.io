---
title: Run a benchmark
eyebrow: Test chamber / Run
permalink: /benchmark/
---
<h2 id="1-run">Configure your run</h2>

Save the config to `base/`, close other GPU workloads, then run the generated
command with your executable and game-data paths.

**Pre-Turing NVIDIA?** Select OpenCL. CUDA requires Turing or newer regardless of
driver version. [Fallback requirements]({{ '/install/#backends' | relative_url }}).

<section id="benchmark-builder" data-install-url="{{ '/install/' | relative_url }}">
  <div class="renderer-tabs" role="tablist" aria-label="Path tracer build">
    <button id="tab-physical" type="button" role="tab" data-model="physical" aria-controls="benchmark-options" aria-selected="true">Physical PT / d3ptmark-pt</button>
    <button id="tab-legacy" type="button" role="tab" data-model="legacy" aria-controls="benchmark-options" aria-selected="false" tabindex="-1">Legacy PT / d3ptmark-le</button>
  </div>
  <div id="benchmark-options" role="tabpanel" aria-labelledby="tab-physical">
    <p id="required-build"></p>
    <p><a id="build-link" href="{{ '/install/' | relative_url }}">Build / download instructions</a></p>
    <div class="profile-heading"><strong id="profile-name">Site standard</strong>
      <button id="reset-profile" type="button" class="secondary">Reset to standard v1</button></div>
    <div class="form-grid">
      <label>Backend <select data-setting="backend">
        <option value="cuda" selected>CUDA (NVIDIA, Turing or newer)</option><option value="opencl">OpenCL (AMD, Intel, NVIDIA)</option>
      </select></label>
      <label>Demo <input data-setting="demo" value="demo1" maxlength="100"></label>
      <label>Samples per pixel <input data-setting="spp" type="number" min="1" max="100000" step="1" value="8"></label>
      <label>Viewport width <input data-setting="width" type="number" min="320" max="7680" step="1" value="1280"></label>
      <label>Viewport height <input data-setting="height" type="number" min="240" max="4320" step="1" value="1024"></label>
      <label>Quality <select data-setting="preset">
        <option value="gameplay_low">Gameplay / low</option><option value="gameplay_med">Gameplay / medium</option>
        <option value="gameplay_high">Gameplay / high</option><option value="gameplay_ultra">Gameplay / ultra</option>
        <option value="cinematic_low" selected>Cinematic / low</option><option value="cinematic_med">Cinematic / medium</option>
        <option value="cinematic_high">Cinematic / high</option><option value="cinematic_ultra">Cinematic / ultra</option>
        <option value="custom">Custom budgets</option>
      </select></label>
      <label class="check"><input data-setting="denoise" type="checkbox" checked>Denoising</label>
      <label class="check"><input data-setting="uncapped" type="checkbox" checked>Uncapped (no 30 Hz cap, vsync off)</label>
      <label class="check"><input data-setting="saveImages" type="checkbox">Save every frame (slower)</label>
    </div>
    <details>
      <summary>Advanced rendering settings</summary>
      <div class="form-grid">
        <label>Render scale <input data-setting="scale" type="number" min="0.1" max="1" step="0.01" value="1"></label>
        <label>Samples per dispatch <input data-setting="batch" type="number" min="1" max="64" step="1" value="4"></label>
        <label>Maximum bounces <input data-setting="depth" type="number" min="1" max="16" step="1" value="3"></label>
        <label>Light samples <input data-setting="lights" type="number" min="1" max="8" step="1" value="2"></label>
        <label class="check"><input data-setting="fog" type="checkbox">Volumetric fog (expensive)</label>
      </div>
      <div data-model-only="physical" class="form-grid">
        <label>Exposure compensation (EV) <input data-setting="exposure" type="number" min="-10" max="10" step="0.1" value="0"></label>
        <label>Focal length (mm) <input data-setting="focalLength" type="number" min="10" max="200" step="0.1" value="35"></label>
        <label>Focus distance (m) <input data-setting="focusDistance" type="number" min="0.25" max="1000" step="0.05" value="3"></label>
        <label class="check"><input data-setting="dof" type="checkbox">Depth of field (expensive)</label>
      </div>
      <label data-model-only="legacy" hidden>Exposure multiplier <input data-setting="legacyExposure" type="number" min="0.01" max="100" step="0.01" value="1"></label>
    </details>
    <p id="builder-summary" class="caption"></p>
    <p id="budget-warning" class="caption"></p>
    <div class="form-grid">
      <label>Launch command for <select id="command-platform"><option value="linux">Linux shell</option><option value="windows">Windows PowerShell</option></select></label>
      <label>Engine executable <input id="engine-path" maxlength="500" spellcheck="false"></label>
    </div>
    <label>Game data directory (optional, contains base/) <input id="game-data-path" maxlength="500" placeholder="/path/to/doom3" spellcheck="false"></label>
    <label class="check"><input id="headless" type="checkbox" checked>Headless: no window, quits when the run ends</label>
    <label>Generated config <textarea id="generated-config" readonly rows="8" spellcheck="false"></textarea></label>
    <p><button id="download-config" type="button" data-output-action>Download .cfg</button>
      <button id="copy-config" type="button" class="secondary" data-output-action>Copy config</button></p>
    <label>Launch command (sets resolution at startup) <textarea id="launch-command" readonly rows="4" spellcheck="false"></textarea></label>
    <button id="copy-command" type="button" class="secondary" data-output-action>Copy command</button>
    <p id="builder-error" class="error" role="alert"></p>
    <p id="builder-status" role="status" aria-live="polite"></p>
  </div>
</section>

Use **Reset to standard v1** and stock assets for comparable runs. Captured FPS
measures fully converged demo frames, not gameplay. Capped runs use 30 Hz pacing.

<details markdown="1">
<summary>Console commands, scripts and image captures</summary>

`r_ptBenchmark <demo> <spp> [uncapped] [save_image 0|1]` and
`r_glBenchmark <demo> [uncapped] [save_image 0|1]` take the options in any order;
`save_image` defaults to 1. With **headless** (`--headless`) the engine needs no window or
display (Linux: offscreen EGL; Windows: a hidden window) and quits after the run with exit
code 0 (completed), 1 (aborted) or 2 (did not start).

For an OpenGL reference, run the same demo with OpenGL:
```text
r_glBenchmark demo1 uncapped save_image 0
```

### Scripted runs

`benchmark.sh` (Linux) and `benchmark.bat` (Windows) in the engine repository run both
binaries headless: an OpenGL baseline, then each preset on every available backend, at
1280x1024. Each run gets its own folder with the console log, report, telemetry and frames:

```sh
./benchmark.sh demo1
```

### Image pairs

With `save_image 1`, pair images by frame number, not run number:

```text
screenshots/ptbench/demo1/8spp_run_NNNNN/frame_000001_8spp.png
screenshots/glbench/demo1/run_NNNNN/frame_000001.png
```

Match the resolution, use `r_ptRenderScale 1`, the same camera FOV, and disable physical
depth of field for pinhole framing.
Use `r_ptAbort` or `r_glAbort` to stop without losing images. Don't append `quit`;
headless runs exit automatically.

</details>

<span id="2-keep-the-report"></span>
<h2 id="3-submit">Next: submit your report</h2>

[Go to Submit]({{ '/submit/' | relative_url }}){: .button}
