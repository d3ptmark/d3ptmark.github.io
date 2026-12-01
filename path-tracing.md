---
title: Leaderboard / Path Tracing
eyebrow: Community / Results
permalink: /leaderboard/path-tracing/
wide: true
board_view: all
board_renderer: path-tracing
---
{% include leaderboard.html %}

## Run a standard workload

Stock `demo1`, 1280×1024, 8 spp, cinematic low, uncapped, no image writes. Use the same engine revision and stock assets for a direct comparison.

- **Physical PT:** [Run CUDA]({{ '/benchmark/?model=physical&backend=cuda#benchmark-builder' | relative_url }}) · [Run OpenCL]({{ '/benchmark/?model=physical&backend=opencl#benchmark-builder' | relative_url }})
- **Legacy PT:** [Run CUDA]({{ '/benchmark/?model=legacy&backend=cuda#benchmark-builder' | relative_url }}) · [Run OpenCL]({{ '/benchmark/?model=legacy&backend=opencl#benchmark-builder' | relative_url }})
