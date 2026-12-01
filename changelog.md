---
title: Changelog
eyebrow: Development / Field notes
permalink: /changelog/
---
[Releases](https://github.com/{{ site.source_repository }}/releases)
&middot; [All commits](https://github.com/{{ site.source_repository }}/commits/{{ site.source_branch }})

## 27 November 2026 / current development

- OpenCL support for AMD, Intel and NVIDIA. Separate legacy and physical binaries.
- Reports record `uncapped` and `save_image`; the leaderboard keeps these workloads separate.
- Headless mode and preset-matrix scripts for Linux and Windows.
- CPU telemetry, plus AMD/Intel GPU sensors on Linux and GPU sensors on Windows.
- Standard v1: 1280x1024, uncapped, no image writes. Earlier submissions need a rerun.

## 24 November 2026

Source snapshot [`191e491`](https://github.com/{{ site.source_repository }}/commit/191e491c88dd68afcc491c305a5f91cfe2a8c31d), not a binary release.

- OpenGL captures and reports; fixed readback aborts across all 2,148 stock demo frames.
- Unified `r_ptUI`, gameplay/cinematic presets and Mars sky defaults.
- Improved grazing-angle sampling; fixed emissive materials, flashlight masks and denoising.

## Earlier milestones

Physical lighting and camera controls, material tuning, volumetrics, denoising,
and PT capture tools.
