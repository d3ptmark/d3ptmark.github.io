---
title: Get Doom 3 path traced
eyebrow: Field manual / Setup
permalink: /install/
---
<div class="actions"><a class="button" href="https://github.com/{{ site.source_repository }}/releases">Downloads & releases</a></div>

## 1. Bring the original game

Install **Doom 3 1.3.1** (not BFG Edition) and
[set up `base/pak*.pk4`](https://dhewm3.org/#how-to-install).

## 2. Build

Install CMake, a C/C++ compiler and the SDL2/OpenAL Soft development packages.

<h3 id="backends">Backends</h3>

- **CUDA:** NVIDIA CUDA Toolkit and a Turing-or-newer GPU. Older drivers don't remove this limit.
- **OpenCL 1.2:** Headers (`CL/cl.h`) to build; a compatible AMD, Intel or NVIDIA driver to run. The engine can fall back to OpenCL if built with it. Select it directly with `r_ptBackend opencl`.

[Full requirements](https://github.com/{{ site.source_repository }}/blob/{{ site.source_branch }}/README.md#requirements).

```sh
git clone --branch {{ site.source_branch }} https://github.com/{{ site.source_repository }}.git
cd d3ptmark
./build.sh          # Windows: build.bat -DDHEWM3LIBS=C:\path\to\dhewm3-libs\x86_64-w64-mingw32
```

Both binaries are in `build/` (Windows: `build\RelWithDebInfo\`): `d3ptmark-pt`
(physical) and `d3ptmark-le` (Doom 3-style). Both include stock OpenGL.

## 3. Run

Keep game libraries next to the binaries. Set `fs_basepath` to the parent of `base/`.

```sh
./build/d3ptmark-pt +set fs_basepath /path/to/doom3
```

In the game console:

```text
r_ptBackend auto
r_ptPreset gameplay_med
bind F11 "r_ptUI"
map game/enpro
```

`auto` prefers CUDA; `r_ptInfo` shows the active backend. `r_ptDraw 0` restores
OpenGL. OpenCL compiles and caches kernels on first use.

[Next: run a benchmark]({{ '/benchmark/' | relative_url }}).
