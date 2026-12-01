---
title: The renderer
eyebrow: Render lab / Technology
permalink: /features/
---
Choose a binary below. Both support CUDA, OpenCL and stock OpenGL (`r_ptDraw 0`).

<div class="table-wrap" role="region" aria-label="Path tracer model comparison" tabindex="0" markdown="1">

| | Doom 3-style PT (`d3ptmark-le`) | Physical PT (`d3ptmark-pt`) |
|---|---|---|
| Lighting | Original light falloff and artistic controls | Inverse-square falloff and lumen/lux controls |
| Materials | Converted Doom 3 materials | Energy-aware GGX shading and IOR controls |
| Camera | Game-view framing | Photographic exposure, lens settings and depth of field |
| Fog | Legacy volumetrics | Physical single scattering |
| Sky | Mars gradient backdrop | Mars environment lighting |

</div>

## Features

- Progressive sampling, denoising, reflections and emissive lighting.
- Gameplay and cinematic presets (`low` to `ultra`, or `custom`).
- `r_ptUI` for tuning; the physical renderer adds a material inspector.

Experimental: some effects still use OpenGL. Shutter settings affect exposure, not motion blur.

[GPU requirements and OpenCL fallback]({{ '/install/#backends' | relative_url }})
&middot; [Engine documentation](https://github.com/{{ site.source_repository }}/blob/{{ site.source_branch }}/README.md)
